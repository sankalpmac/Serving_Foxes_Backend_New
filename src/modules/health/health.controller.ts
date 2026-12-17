import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { sql } from 'kysely';
import { ResponseMessage } from '../../common/decorators/response-message.decorator.js';
import { AppException } from '../../common/exceptions/app.exception.js';
import { DatabaseService } from '../../database/database.service.js';
import { Public } from '../../common/auth/public.decorator.js';

@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly database: DatabaseService) {}

  /** GET /api/v1/health: is the API up and can it reach the database? */
  @Get()
  @ResponseMessage('API and database are healthy')
  async check() {
    const row = await this.database.asAnon(async (tx) => {
      const result = await sql<{ version: string; role: string; now: Date }>`
        select current_setting('server_version') as version, current_user as role, now() as now`.execute(
        tx,
      );
      return result.rows[0];
    });
    return {
      database: {
        connected: true,
        version: row.version,
        role: row.role,
        time: row.now,
      },
    };
  }

  /** GET /api/v1/health/as-user/:userId (development only): proves "who is logged in" reaches the database. */
  @Get('as-user/:userId')
  @ResponseMessage('User context checked')
  async asUser(@Param('userId', new ParseUUIDPipe()) userId: string) {
    if (process.env.NODE_ENV === 'production')
      throw AppException.notFound('Route');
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
