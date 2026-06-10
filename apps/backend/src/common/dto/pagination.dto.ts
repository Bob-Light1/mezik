import { PaginationSchema, PaginationInput } from '@mezik/validation';
import { PaginationMeta, PaginatedResponse } from '@mezik/types';

// Schema and transport types are shared via the @mezik/* packages; re-exported
// here so existing intra-backend imports keep working unchanged.
export { PaginationSchema };
export type { PaginationMeta, PaginatedResponse };

export interface PaginationDto extends PaginationInput {}

export function buildPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  return {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}
