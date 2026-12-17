import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { AllowPending } from '../../common/auth/allow-pending.decorator.js';
import type { AuthenticatedUser } from '../../common/auth/authenticated-user.js';
import { CurrentUser } from '../../common/auth/current-user.decorator.js';
import { Public } from '../../common/auth/public.decorator.js';
import { ResponseMessage } from '../../common/decorators/response-message.decorator.js';
import { AuthService } from './auth.service.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import type { AuthUserResponse, LoginResponse } from './types/auth.response.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** POST /api/v1/auth/login */
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Signed in')
  login(@Body() dto: LoginDto): Promise<LoginResponse> {
    return this.auth.login(dto);
  }

  /** GET /api/v1/auth/me: works for pending users too, so the app can show "waiting for approval". */
  @AllowPending()
  @Get('me')
  @ResponseMessage('Current user')
  me(@CurrentUser() user: AuthenticatedUser): AuthUserResponse {
    return user;
  }

  /** POST /api/v1/auth/change-password */
  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Password changed')
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
  ): Promise<null> {
    await this.auth.changePassword(user.id, dto);
    return null;
  }
}
