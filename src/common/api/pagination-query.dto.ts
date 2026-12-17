import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

/** Reusable ?page=&pageSize= query. Extend it in module DTOs: class ListLeadsQuery extends PaginationQueryDto {} */
export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 25;

  get offset(): number {
    return (this.page - 1) * this.pageSize;
  }
}
