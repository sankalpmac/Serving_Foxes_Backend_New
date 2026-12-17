import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'is_public';

/** No login needed for this route (login itself, health checks, webhooks). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
