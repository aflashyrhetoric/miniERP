import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from 'lucide-react';
import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

/**
 * Pagination driven by the server: the table shows one page of rows, and
 * these values come from the API's pagination meta.
 */
export type ServerPagination = {
    /** 1-based current page. */
    page: number;
    pageCount: number;
    perPage: number;
    total: number;
    /** 1-based position of the first row shown; null when there are none. */
    from: number | null;
    to: number | null;
    pageSizeOptions: readonly number[];
    onPageChange: (page: number) => void;
    onPerPageChange: (perPage: number) => void;
};

type Props = {
    pagination: ServerPagination;
    /** Locks the controls while a page is loading. */
    disabled?: boolean;
    /** What the rows are, for the summary, e.g. "patients". */
    itemLabel?: string;
};

export function DataTablePagination({
    pagination,
    disabled = false,
    itemLabel = 'results',
}: Props) {
    const perPageId = useId();
    const {
        page,
        pageCount,
        perPage,
        total,
        from,
        to,
        pageSizeOptions,
        onPageChange,
        onPerPageChange,
    } = pagination;

    const lastPage = Math.max(pageCount, 1);
    const isFirstPage = page <= 1;
    const isLastPage = page >= lastPage;

    return (
        <nav
            aria-label="Pagination"
            className="flex flex-wrap items-center justify-between gap-4 py-4"
        >
            <p className="text-sm text-muted-foreground" aria-live="polite">
                {total === 0 || from === null || to === null
                    ? `No ${itemLabel}`
                    : `Showing ${from}–${to} of ${total} ${itemLabel}`}
            </p>

            <div className="flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-2">
                    <Label htmlFor={perPageId} className="font-normal">
                        Rows per page
                    </Label>
                    <Select
                        value={String(perPage)}
                        disabled={disabled}
                        onValueChange={(value) =>
                            onPerPageChange(Number(value))
                        }
                    >
                        <SelectTrigger id={perPageId} className="w-20">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {pageSizeOptions.map((option) => (
                                <SelectItem key={option} value={String(option)}>
                                    {option}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <span className="text-sm">
                    Page {Math.min(page, lastPage)} of {lastPage}
                </span>

                <div className="flex items-center gap-1">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        disabled={disabled || isFirstPage}
                        onClick={() => onPageChange(1)}
                    >
                        <span className="sr-only">First page</span>
                        <ChevronsLeft />
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        disabled={disabled || isFirstPage}
                        onClick={() => onPageChange(page - 1)}
                    >
                        <span className="sr-only">Previous page</span>
                        <ChevronLeft />
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        disabled={disabled || isLastPage}
                        onClick={() => onPageChange(page + 1)}
                    >
                        <span className="sr-only">Next page</span>
                        <ChevronRight />
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        disabled={disabled || isLastPage}
                        onClick={() => onPageChange(lastPage)}
                    >
                        <span className="sr-only">Last page</span>
                        <ChevronsRight />
                    </Button>
                </div>
            </div>
        </nav>
    );
}
