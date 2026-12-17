import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { sql } from 'kysely';
import { DatabaseService } from '../database/database.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly database: DatabaseService) {}

  /** GET /health: is the API up and can it reach the database? */
  @Get()
  async check() {
    const row = await this.database.asAnon(async (tx) => {
      const result = await sql<{ version: string; role: string; now: Date }>`
        select current_setting('server_version') as version, current_user as role, now() as now`.execute(
        tx,
      );
      return result.rows[0];
    });
    return {
      status: 'ok',
      database: {
        connected: true,
        version: row.version,
        role: row.role,
        time: row.now,
      },
    };
  }

  /**
   * GET /health/as-user/:userId (development only).
   * Proves "who is logged in" reaches the database: returns auth.uid() and how many leads that user may see.
   */
  @Get('as-user/:userId')
  async asUser(@Param('userId', new ParseUUIDPipe()) userId: string) {
    if (process.env.NODE_ENV === 'production') throw new NotFoundException();
    return this.database.asUser(userId, async (tx) => {
      const who = await sql<{
        uid: string | null;
        role: string;
      }>`select auth.uid() as uid, current_user as role`.execute(tx);
      const leads = await tx
        .selectFrom('leads')
        .select((eb) => eb.fn.countAll<string>().as('count'))
        .executeTakeFirstOrThrow();
      return {
        uid: who.rows[0].uid,
        role: who.rows[0].role,
        leadsVisible: Number(leads.count),
      };
    });
  }
}
