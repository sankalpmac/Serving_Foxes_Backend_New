import { SetMetadata } from '@nestjs/common';

export const RAW_RESPONSE_KEY = 'raw_response';

/** Skips the standard wrapper (for file downloads, webhooks that need an exact reply). */
export const RawResponse = () => SetMetadata(RAW_RESPONSE_KEY, true);
