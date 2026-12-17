import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import type { AuthenticatedUser } from '../../common/auth/authenticated-user.js';
import { primaryRole } from '../../common/auth/roles.js';
import { AppException } from '../../common/exceptions/app.exception.js';
import { AuthRepository, type AccountRow } from './auth.repository.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { LoginResponse } from './types/auth.response.js';

export interface JwtPayload {
  sub: string;
  email: string;
}

const BCRYPT_COST = 10;

@Injectable()
export class AuthService {
  /** Compared against when the email doesn't exist, so a wrong email takes as long as a wrong password. */
  private readonly dummyHash = bcrypt.hashSync(
    'not-a-real-password',
    BCRYPT_COST,
  );
  private readonly expiresIn: string;

  constructor(
    private readonly repository: AuthRepository,
    private readonly jwt: JwtService,
    config: ConfigService,
  ) {
    this.expiresIn = config.getOrThrow<string>('JWT_EXPIRES_IN');
  }

  async login(dto: LoginDto): Promise<LoginResponse> {
    const credentials = await this.repository.findCredentialsByEmail(dto.email);
    const passwordOk = await bcrypt.compare(
      dto.password,
      credentials?.passwordHash ?? this.dummyHash,
    );
    if (
      !credentials ||
      !credentials.passwordHash ||
      !passwordOk ||
      credentials.deletedAt
    ) {
      throw AppException.unauthorized('Invalid email or password');
    }
    if (this.isBanned(credentials.bannedUntil)) {
      throw AppException.forbidden(
        'This account is blocked. Please contact an admin.',
      );
    }

    const account = await this.repository.findAccount(credentials.id);
    if (!account)
      throw AppException.forbidden(
        'Your account is not set up yet. Please contact an admin.',
      );

    await this.repository.recordSignIn(credentials.id);
    const payload: JwtPayload = { sub: account.id, email: account.email };
    const accessToken = await this.jwt.signAsync(payload);
    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.expiresIn,
      user: this.toUser(account),
    };
  }

  /** Used by the login guard on every request. Returns null if the account can no longer sign in. */
  async resolveRequestUser(userId: string): Promise<AuthenticatedUser | null> {
    const account = await this.repository.findAccount(userId);
    if (!account || account.deletedAt || this.isBanned(account.bannedUntil))
      return null;
    return this.toUser(account);
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const credentials = await this.repository.findCredentialsById(userId);
    if (
      !credentials?.passwordHash ||
      !(await bcrypt.compare(dto.currentPassword, credentials.passwordHash))
    ) {
      throw AppException.badRequest('Your current password is incorrect');
    }
    if (dto.currentPassword === dto.newPassword) {
      throw AppException.badRequest(
        'New password must be different from the current one',
      );
    }
    const passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_COST);
    await this.repository.updatePasswordHash(userId, passwordHash);
  }

  private toUser(account: AccountRow): AuthenticatedUser {
    return {
      id: account.id,
      email: account.email,
      fullName: account.fullName,
      status: account.status,
      role: primaryRole(account.roles),
      roles: account.roles,
    };
  }

  private isBanned(bannedUntil: Date | null): boolean {
    return bannedUntil !== null && new Date(bannedUntil).getTime() > Date.now();
  }
}
