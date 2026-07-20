export interface PaginatedResponse<T = unknown> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}
