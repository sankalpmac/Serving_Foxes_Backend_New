import type { PaginationMeta } from './api-response.types.js';

/** Return this from a service for list endpoints; the response interceptor adds meta.pagination. */
export class Paginated<T> {
  readonly meta: PaginationMeta;

  constructor(
    readonly items: T[],
    total: number,
    page: number,
    pageSize: number,
  ) {
    this.meta = {
      page,
      pageSize,
      total,
      totalPages: pageSize > 0 ? Math.ceil(total / pageSize) : 0,
    };
  }
}
