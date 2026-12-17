import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Kysely, PostgresDialect, sql, type Transaction } from 'kysely';
import pg from 'pg';
import type { DB } from './db.types.js';

export type Tx = Transaction<DB>;

/**
 * Owns the connection pool (login: sf_api, which has no rights of its own).
 * Every query runs inside a transaction that first says WHO is asking,
 * so the database's security rules (RLS) apply exactly as before.
 */
@Injectable()
export class DatabaseService implements OnModuleDestroy {
  readonly db: Kysely<DB>;

  constructor(config: ConfigService) {
    const connectionString = config.getOrThrow<string>('DATABASE_URL');
    this.db = new Kysely<DB>({
      dialect: new PostgresDialect({
        pool: new pg.Pool({ connectionString, max: 10 }),
      }),
    });
  }

  /** Run as a signed-in user: auth.uid() = userId, role = authenticated. */
  asUser<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.db.transaction().execute(async (tx) => {
      await sql`set local role authenticated`.execute(tx);
      await sql`select set_config('request.jwt.claims', ${JSON.stringify({ sub: userId, role: 'authenticated' })}, true)`.execute(
        tx,
      );
      return fn(tx);
    });
  }

  /** Run as nobody signed in (role = anon). */
  asAnon<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.db.transaction().execute(async (tx) => {
      await sql`set local role anon`.execute(tx);
      await sql`select set_config('request.jwt.claims', ${JSON.stringify({ role: 'anon' })}, true)`.execute(
        tx,
      );
      return fn(tx);
    });
  }

  /** Run as the system (background jobs, webhooks): role = service_role, bypasses RLS. Use with care. */
  asService<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.db.transaction().execute(async (tx) => {
      await sql`set local role service_role`.execute(tx);
      await sql`select set_config('request.jwt.claims', ${JSON.stringify({ role: 'service_role' })}, true)`.execute(
        tx,
      );
      return fn(tx);
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.db.destroy();
  }
}
