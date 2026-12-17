import { useTable } from '@tanstack/react-table';
import type {
    Column,
    ColumnDef,
    ColumnFiltersState,
    ColumnVisibilityState,
    RowData,
    SortingState,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { features } from '@/components/data-table-features';
import { DataTablePagination } from '@/components/data-table-pagination';
import type { ServerPagination } from '@/components/data-table-pagination';
import type { DataTableFeatures } from '@/components/data-table-features';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

/**
 * Sorting done by the server: the table shows the server's order, and header
 * clicks report the new sort instead of reordering the rows on screen.
 */
export type ServerSorting = {
    sorting: SortingState;
    onSortingChange: (sorting: SortingState) => void;
};

type DataTableProps<TData extends RowData> = {
    columns: ColumnDef<DataTableFeatures, TData>[];
    data: TData[];
    filterColumn?: string;
    filterPlaceholder?: string;
    /**
     * When given, `data` is one page from the server and these controls page
     * through it. Otherwise the table pages through `data` itself.
     */
    serverPagination?: ServerPagination;
    serverSorting?: ServerSorting;
    /** Extra controls for the toolbar above the table, such as a search form. */
    toolbar?: ReactNode;
    /** Shown when there are no rows. */
    emptyMessage?: ReactNode;
    /** What the rows are, for the pagination summary, e.g. "patients". */
    itemLabel?: string;
    /** Dims the rows and locks the pagination while new rows load. */
    isLoading?: boolean;
    className?: string;
};

export function DataTable<TData extends RowData>({
    columns,
    data,
    filterColumn,
    filterPlaceholder = 'Filter...',
    serverPagination,
    serverSorting,
    toolbar,
    emptyMessage = 'No results.',
    itemLabel,
    isLoading = false,
    className,
}: DataTableProps<TData>) {
    const [localSorting, setLocalSorting] = useState<SortingState>([]);
    const sorting = serverSorting?.sorting ?? localSorting;
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [columnVisibility, setColumnVisibility] =
        useState<ColumnVisibilityState>({});

    const table = useTable({
        features,
        data,
        columns,
        onSortingChange: (updater) => {
            const next =
                typeof updater === 'function' ? updater(sorting) : updater;

            if (serverSorting) {
                serverSorting.onSortingChange(next);
            } else {
                setLocalSorting(next);
            }
        },
        manualSorting: serverSorting !== undefined,
        onColumnFiltersChange: setColumnFilters,
        onColumnVisibilityChange: setColumnVisibility,
        manualPagination: serverPagination !== undefined,
        rowCount: serverPagination?.total,
        state: {
            sorting,
            columnFilters,
            columnVisibility,
            ...(serverPagination && {
                pagination: {
                    pageIndex: serverPagination.page - 1,
                    pageSize: serverPagination.perPage,
                },
            }),
        },
    });

    const filterableColumn = filterColumn
        ? table.getColumn(filterColumn)
        : undefined;

    return (
        <div className={className}>
            <div className="flex flex-wrap items-start gap-2 py-4">
                {toolbar}
                {filterableColumn && (
                    <Input
                        placeholder={filterPlaceholder}
                        value={
                            (filterableColumn.getFilterValue() as string) ?? ''
                        }
                        onChange={(event) =>
                            filterableColumn.setFilterValue(event.target.value)
                        }
                        className="max-w-sm"
                    />
                )}
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="ml-auto">
                            Columns
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuGroup>
                            {table
                                .getAllColumns()
                                .filter((column) => column.getCanHide())
                                .map((column) => (
                                    <DropdownMenuCheckboxItem
                                        key={column.id}
                                        checked={column.getIsVisible()}
                                        onCheckedChange={(value) =>
                                            column.toggleVisibility(!!value)
                                        }
                                    >
                                        {getColumnLabel(column)}
                                    </DropdownMenuCheckboxItem>
                                ))}
                        </DropdownMenuGroup>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
            <div
                className={cn(
                    'overflow-hidden rounded-md border transition-opacity',
                    isLoading && 'opacity-60',
                )}
                aria-busy={isLoading}
            >
                <Table>
                    <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map((header) => (
                                    <TableHead
                                        key={header.id}
                                        aria-sort={getAriaSort(
                                            header.column.getIsSorted(),
                                        )}
                                    >
                                        {header.isPlaceholder ? null : (
                                            <table.FlexRender header={header} />
                                        )}
                                    </TableHead>
                                ))}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow key={row.id}>
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            <table.FlexRender cell={cell} />
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell
                                    colSpan={columns.length}
                                    className="h-24 text-center"
                                >
                                    {emptyMessage}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            {serverPagination ? (
                <DataTablePagination
                    pagination={serverPagination}
                    disabled={isLoading}
                    itemLabel={itemLabel}
                />
            ) : (
                <div className="flex items-center justify-end gap-2 py-4">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => table.previousPage()}
                        disabled={!table.getCanPreviousPage()}
                    >
                        Previous
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => table.nextPage()}
                        disabled={!table.getCanNextPage()}
                    >
                        Next
                    </Button>
                </div>
            )}
        </div>
    );
}

type DataTableColumnHeaderProps<TData extends RowData, TValue> = {
    column: Column<DataTableFeatures, TData, TValue>;
    title: string;
};

/**
 * A header button that cycles its column's sort between ascending and descending.
 */
export function DataTableColumnHeader<TData extends RowData, TValue>({
    column,
    title,
}: DataTableColumnHeaderProps<TData, TValue>) {
    if (!column.getCanSort()) {
        return <span>{title}</span>;
    }

    const sortDirection = column.getIsSorted();
    const SortIcon =
        sortDirection === 'asc'
            ? ArrowUp
            : sortDirection === 'desc'
              ? ArrowDown
              : ArrowUpDown;

    return (
        <Button
            variant="ghost"
            size="sm"
            className="-ml-3"
            onClick={() => column.toggleSorting(sortDirection === 'asc')}
        >
            {title}
            <SortIcon data-icon="inline-end" />
        </Button>
    );
}

/**
 * The header's sort for screen readers; unsorted columns get no attribute.
 */
function getAriaSort(
    sortDirection: false | 'asc' | 'desc',
): 'ascending' | 'descending' | undefined {
    if (sortDirection === 'asc') {
        return 'ascending';
    }

    if (sortDirection === 'desc') {
        return 'descending';
    }

    return undefined;
}

/**
 * Columns can set `meta.label` for a readable name in the visibility menu;
 * otherwise the column id is shown.
 */
function getColumnLabel<TData extends RowData>(
    column: Column<DataTableFeatures, TData, unknown>,
): string {
    const meta = column.columnDef.meta as { label?: string } | undefined;

    return meta?.label ?? column.id;
}
