import { SetMetadata } from '@nestjs/common';

export const ALLOW_PENDING_KEY = 'allow_pending';

/** Signed-in users who are not yet approved may use this route (e.g. /auth/me). */
export const AllowPending = () => SetMetadata(ALLOW_PENDING_KEY, true);
