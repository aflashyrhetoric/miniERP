import { router, usePage } from '@inertiajs/react';
import type { SortingState } from '@tanstack/react-table';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    defaultPatientPageSize,
    patientPageSizes,
    patientSortColumns,
    patientStatuses,
} from '@/pages/patients/patient';
import type {
    PatientResponse,
    PatientStatus,
    PatientSortColumn,
} from '@/pages/patients/patient';
import { index } from '@/routes/api/patients';
import type { PaginatedResponse, PaginationMeta } from '@/types';

export type SortDirection = 'asc' | 'desc';

export type PatientListQuery = {
    page: number;
    perPage: number;
    /** The submitted search; empty for none. */
    search: string;
    /** Patients with any of these statuses; empty for all. */
    statuses: PatientStatus[];
    /** Null keeps the server's default order: last name, then first name. */
    sort: PatientSortColumn | null;
    direction: SortDirection;
};

export type PatientListFilters = Pick<PatientListQuery, 'search' | 'statuses'>;

const defaultQuery: PatientListQuery = {
    page: 1,
    perPage: defaultPatientPageSize,
    search: '',
    statuses: [],
    sort: null,
    direction: 'asc',
};

/** The API's limit on the search term. */
const maxSearchLength = 255;

/**
 * Whether a query key is part of the `status` list. Wayfinder writes
 * `status[]`, but Inertia's `<Link>` rewrites it as `status[0]`, `status[1]`
 * and so on; Laravel reads both as the same list, so both count here.
 */
function isStatusKey(key: string): boolean {
    return /^status\[\d*\]$/.test(key);
}

/**
 * The valid statuses in a URL's `status` list, in either form.
 */
export function readStatusesFromSearchParams(
    params: URLSearchParams,
): PatientStatus[] {
    return normalizeStatuses(
        [...params.entries()]
            .filter(([key]) => isStatusKey(key))
            .map(([, value]) => value),
    );
}

/**
 * The statuses in their usual order, without duplicates or unknown values.
 */
function normalizeStatuses(statuses: readonly string[]): PatientStatus[] {
    return patientStatuses.filter((status) => statuses.includes(status));
}

function isSortColumn(value: string | null): value is PatientSortColumn {
    return (patientSortColumns as readonly (string | null)[]).includes(value);
}

/**
 * Reads `?page=`, `?per_page=`, `?search=`, `?status[]=`, `?sort=` and
 * `?direction=` from the page's URL, falling back to the defaults for
 * anything missing or invalid, so a hand-edited URL can't send the API a
 * value it would reject.
 */
function readQueryFromUrl(pageUrl: string): PatientListQuery {
    const params = new URL(pageUrl, 'http://localhost').searchParams;
    const page = Number(params.get('page'));
    const perPage = Number(params.get('per_page'));
    const sort = params.get('sort');

    return {
        page: Number.isInteger(page) && page >= 1 ? page : defaultQuery.page,
        perPage: (patientPageSizes as readonly number[]).includes(perPage)
            ? perPage
            : defaultQuery.perPage,
        search: (params.get('search') ?? '').trim().slice(0, maxSearchLength),
        statuses: readStatusesFromSearchParams(params),
        sort: isSortColumn(sort) ? sort : defaultQuery.sort,
        direction: params.get('direction') === 'desc' ? 'desc' : 'asc',
    };
}

/**
 * Mirrors the query into the URL so the page can be bookmarked or reloaded,
 * leaving out defaults to keep it short. `router.replace` changes the URL in
 * the browser only, with no request to the server, and keeps Inertia's own
 * record of the URL in step, which the sidebar uses to highlight the
 * current filter. The history entry is replaced, not added.
 */
function writeQueryToUrl(query: PatientListQuery): void {
    const url = new URL(window.location.href);
    const params = toApiParams(query);

    const ownKeys = [...url.searchParams.keys()].filter(
        (key) =>
            isStatusKey(key) ||
            ['page', 'per_page', 'search', 'sort', 'direction'].includes(key),
    );

    for (const key of ownKeys) {
        url.searchParams.delete(key);
    }

    // Lists use Wayfinder's `key[]=` form, which Laravel reads as an array.
    for (const [key, value] of Object.entries(params)) {
        if (Array.isArray(value)) {
            value.forEach((item) => url.searchParams.append(`${key}[]`, item));
        } else if (value !== undefined) {
            url.searchParams.set(key, String(value));
        }
    }

    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    if (nextUrl !== currentUrl) {
        router.replace({
            url: nextUrl,
            preserveState: true,
            preserveScroll: true,
        });
    }
}

/**
 * The query as API parameters, leaving out defaults so URLs stay short.
 * `direction` is only sent alongside a `sort`.
 */
function toApiParams(query: PatientListQuery): {
    page?: number;
    per_page?: number;
    search?: string;
    status?: PatientStatus[];
    sort?: PatientSortColumn;
    direction?: SortDirection;
} {
    return {
        page: query.page === defaultQuery.page ? undefined : query.page,
        per_page:
            query.perPage === defaultQuery.perPage ? undefined : query.perPage,
        search: query.search === '' ? undefined : query.search,
        status: query.statuses.length === 0 ? undefined : query.statuses,
        sort: query.sort ?? undefined,
        direction:
            query.sort !== null && query.direction === 'desc'
                ? 'desc'
                : undefined,
    };
}

/**
 * Loads one page of patients from `api.patients.index`, keeping the page and
 * page size in the URL.
 */
export function usePatientList() {
    // Inertia's page URL, not window.location: on a visit the page renders
    // before the address bar updates.
    const { url: pageUrl } = usePage();
    const [query, setQuery] = useState<PatientListQuery>(() =>
        readQueryFromUrl(pageUrl),
    );
    const [patients, setPatients] = useState<PatientResponse[]>([]);
    const [meta, setMeta] = useState<PaginationMeta | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadCount, setReloadCount] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        async function fetchPage(): Promise<void> {
            setIsLoading(true);
            setError(null);

            try {
                const response = await fetch(
                    index.url({ query: toApiParams(query) }),
                    {
                        headers: { Accept: 'application/json' },
                        signal: controller.signal,
                    },
                );

                if (!response.ok) {
                    setError('Patients could not be loaded. Please try again.');

                    return;
                }

                const body: PaginatedResponse<PatientResponse> =
                    await response.json();

                // Past the end, e.g. a bookmarked page that no longer
                // exists: go to the last page that does.
                if (
                    body.data.length === 0 &&
                    body.meta.last_page >= 1 &&
                    query.page > body.meta.last_page
                ) {
                    setQuery((current) => ({
                        ...current,
                        page: body.meta.last_page,
                    }));

                    return;
                }

                setPatients(body.data);
                setMeta(body.meta);
            } catch (caught) {
                if (controller.signal.aborted) {
                    return;
                }

                setError(
                    caught instanceof Error
                        ? 'Could not reach the server. Check your connection and try again.'
                        : 'Patients could not be loaded. Please try again.',
                );
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        }

        writeQueryToUrl(query);
        void fetchPage();

        // A newer request replaces this one, so a slow older page can't
        // overwrite it.
        return () => controller.abort();
    }, [query, reloadCount]);

    const setPage = useCallback((page: number) => {
        setQuery((current) => ({ ...current, page }));
    }, []);

    /** A new page size starts again from page 1. */
    const setPerPage = useCallback((perPage: number) => {
        setQuery((current) => ({ ...current, page: 1, perPage }));
    }, []);

    /**
     * Applies a name search and status filter together, from page 1.
     * Submitting the same filters again reloads, so the button always does
     * something visible.
     */
    const setFilters = useCallback((filters: PatientListFilters) => {
        setQuery((current) => ({
            ...current,
            page: 1,
            search: filters.search.trim().slice(0, maxSearchLength),
            statuses: normalizeStatuses(filters.statuses),
        }));
    }, []);

    /**
     * Takes the table's sort; the first sorted column becomes the server's
     * sort, from page 1. No sorted column restores the default order.
     */
    const setSorting = useCallback((sorting: SortingState) => {
        const [first] = sorting;

        setQuery((current) => ({
            ...current,
            page: 1,
            sort: first && isSortColumn(first.id) ? first.id : null,
            direction: first?.desc ? 'desc' : 'asc',
        }));
    }, []);

    /** The server's sort in the table's format. */
    const sorting = useMemo<SortingState>(
        () =>
            query.sort === null
                ? []
                : [{ id: query.sort, desc: query.direction === 'desc' }],
        [query.sort, query.direction],
    );

    /** Fetches the current page again, e.g. after a patient is added. */
    const reload = useCallback(() => {
        setReloadCount((count) => count + 1);
    }, []);

    return {
        patients,
        meta,
        query,
        isLoading,
        error,
        setPage,
        setPerPage,
        sorting,
        setFilters,
        setSorting,
        reload,
    };
}
