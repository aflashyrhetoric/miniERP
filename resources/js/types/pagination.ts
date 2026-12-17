/**
 * The shape Laravel gives a paginated API resource collection:
 * `PatientResource::collection($query->paginate())`.
 */
export type PaginatedResponse<TItem> = {
    data: TItem[];
    links: {
        first: string | null;
        last: string | null;
        prev: string | null;
        next: string | null;
    };
    meta: PaginationMeta;
};

export type PaginationMeta = {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    /** 1-based position of the first item on this page; null when empty. */
    from: number | null;
    /** 1-based position of the last item on this page; null when empty. */
    to: number | null;
    path: string;
};
