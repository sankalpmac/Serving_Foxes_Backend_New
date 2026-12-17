import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import type { AppRole } from '../../database/db.types.js';
import { DatabaseService } from '../../database/database.service.js';

export interface LoginCredentials {
  id: string;
  email: string;
  passwordHash: string | null;
  bannedUntil: Date | null;
  deletedAt: Date | null;
}

export interface AccountRow {
  id: string;
  email: string;
  fullName: string | null;
  status: string;
  bannedUntil: Date | null;
  deletedAt: Date | null;
  roles: AppRole[];
}

/**
 * Login data lives in auth.users (outside your app tables), so these queries run as the system
 * (service_role). Nothing here is exposed to users directly.
 */
@Injectable()
export class AuthRepository {
  constructor(private readonly database: DatabaseService) {}

  findCredentialsByEmail(email: string): Promise<LoginCredentials | undefined> {
    return this.database.asService(async (tx) => {
      const result = await sql<LoginCredentials>`
        select u.id, u.email, u.encrypted_password as "passwordHash",
               u.banned_until as "bannedUntil", u.deleted_at as "deletedAt"
        from auth.users u
        where lower(u.email) = ${email} and u.is_sso_user = false
        limit 1`.execute(tx);
      return result.rows[0];
    });
  }

  findCredentialsById(userId: string): Promise<LoginCredentials | undefined> {
    return this.database.asService(async (tx) => {
      const result = await sql<LoginCredentials>`
        select u.id, u.email, u.encrypted_password as "passwordHash",
               u.banned_until as "bannedUntil", u.deleted_at as "deletedAt"
        from auth.users u
        where u.id = ${userId}
        limit 1`.execute(tx);
      return result.rows[0];
    });
  }

  findAccount(userId: string): Promise<AccountRow | undefined> {
    return this.database.asService(async (tx) => {
      const result = await sql<AccountRow>`
        select p.id, p.email, p.full_name as "fullName", p.status,
               u.banned_until as "bannedUntil", u.deleted_at as "deletedAt",
               coalesce(array_agg(r.role::text) filter (where r.role is not null), '{}') as roles
        from public.profiles p
        join auth.users u on u.id = p.id
        left join public.user_roles r on r.user_id = p.id
        where p.id = ${userId}
        group by p.id, u.id`.execute(tx);
      return result.rows[0];
    });
  }

  async recordSignIn(userId: string): Promise<void> {
    await this.database.asService((tx) =>
      sql`update auth.users set last_sign_in_at = now(), updated_at = now() where id = ${userId}`.execute(
        tx,
      ),
    );
  }

  async updatePasswordHash(
    userId: string,
    passwordHash: string,
  ): Promise<void> {
    await this.database.asService((tx) =>
      sql`update auth.users set encrypted_password = ${passwordHash}, updated_at = now() where id = ${userId}`.execute(
        tx,
      ),
    );
  }
}
