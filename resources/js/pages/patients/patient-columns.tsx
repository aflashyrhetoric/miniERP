import { Link } from '@inertiajs/react';
import { createColumnHelper } from '@tanstack/react-table';
import { format, parseISO } from 'date-fns';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { DataTableColumnHeader } from '@/components/data-table';
import type { DataTableFeatures } from '@/components/data-table-features';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { PatientResponse } from '@/pages/patients/patient';
import PatientStatusBadge from '@/pages/patients/patient-status-badge';
import { show as showPatientPage } from '@/routes/patients';

const columnHelper = createColumnHelper<DataTableFeatures, PatientResponse>();

/**
 * Formats a date-only value without a timezone shift: the API sends dates of
 * birth as UTC midnight, which would render as the previous day west of UTC.
 */
function formatDateOnly(value: string): string {
    return format(parseISO(value.slice(0, 10)), 'MMM d, yyyy');
}

function formatTimestamp(value: string): string {
    return format(parseISO(value), 'MMM d, yyyy h:mm a');
}

export function getPatientColumns(
    onEdit: (patient: PatientResponse) => void,
    onDelete: (patient: PatientResponse) => void,
) {
    return columnHelper.columns([
        columnHelper.accessor('id', {
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="ID" />
            ),
            meta: { label: 'ID' },
        }),
        columnHelper.accessor('first_name', {
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="First name" />
            ),
            meta: { label: 'First name' },
        }),
        columnHelper.accessor('middle_name', {
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Middle name" />
            ),
            cell: ({ getValue }) => getValue() ?? '—',
            meta: { label: 'Middle name' },
        }),
        columnHelper.accessor('last_name', {
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Last name" />
            ),
            meta: { label: 'Last name' },
        }),
        columnHelper.accessor('status', {
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Status" />
            ),
            cell: ({ getValue }) => <PatientStatusBadge status={getValue()} />,
            // The server doesn't sort by status; the status filter covers it.
            enableSorting: false,
            meta: { label: 'Status' },
        }),
        columnHelper.accessor('date_of_birth', {
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Date of birth" />
            ),
            cell: ({ getValue }) => formatDateOnly(getValue()),
            meta: { label: 'Date of birth' },
        }),
        columnHelper.accessor('created_at', {
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Created" />
            ),
            cell: ({ getValue }) => formatTimestamp(getValue()),
            meta: { label: 'Created' },
        }),
        columnHelper.accessor('updated_at', {
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Updated" />
            ),
            cell: ({ getValue }) => formatTimestamp(getValue()),
            meta: { label: 'Updated' },
        }),
        columnHelper.display({
            id: 'view',
            enableHiding: false,
            header: () => <span className="sr-only">View patient</span>,
            cell: ({ row }) => (
                <Button variant="outline" size="sm" asChild>
                    <Link href={showPatientPage(row.original.id)} prefetch>
                        View
                        <span className="sr-only">
                            {' '}
                            {row.original.first_name} {row.original.last_name}
                        </span>
                    </Link>
                </Button>
            ),
        }),
        columnHelper.display({
            id: 'actions',
            enableHiding: false,
            cell: ({ row }) => (
                <div className="flex justify-end">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-sm">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuGroup>
                                <DropdownMenuItem
                                    onSelect={() => onEdit(row.original)}
                                >
                                    <Pencil />
                                    Edit
                                </DropdownMenuItem>
                            </DropdownMenuGroup>
                            <DropdownMenuSeparator />
                            <DropdownMenuGroup>
                                <DropdownMenuItem
                                    variant="destructive"
                                    onSelect={() => onDelete(row.original)}
                                >
                                    <Trash2 />
                                    Delete
                                </DropdownMenuItem>
                            </DropdownMenuGroup>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            ),
        }),
    ]);
}
