import { useMemo } from 'react';
import { DataTable } from '@/components/data-table';
import type { ServerSorting } from '@/components/data-table';
import type { ServerPagination } from '@/components/data-table-pagination';
import type { PatientResponse } from '@/pages/patients/patient';
import { getPatientColumns } from '@/pages/patients/patient-columns';
import PatientFilterForm from '@/pages/patients/patient-filter-form';
import { patientStatusLabels } from '@/pages/patients/patient-status-field';
import type { PatientListFilters } from '@/pages/patients/use-patient-list';

type Props = {
    /** One page of patients from the server. */
    patients: PatientResponse[];
    pagination?: ServerPagination;
    sorting?: ServerSorting;
    /** The filters the server applied. */
    activeFilters: PatientListFilters;
    onFilter: (filters: PatientListFilters) => void;
    isLoading?: boolean;
    onEdit: (patient: PatientResponse) => void;
    className?: string;
};

export default function PatientTable({
    patients,
    pagination,
    sorting,
    activeFilters,
    onFilter,
    isLoading = false,
    onEdit,
    className,
}: Props) {
    const columns = useMemo(() => getPatientColumns(onEdit), [onEdit]);

    return (
        <DataTable
            columns={columns}
            data={patients}
            serverPagination={pagination}
            serverSorting={sorting}
            toolbar={
                <PatientFilterForm
                    activeFilters={activeFilters}
                    onFilter={onFilter}
                    disabled={isLoading}
                />
            }
            emptyMessage={describeNoResults(activeFilters)}
            itemLabel="patients"
            isLoading={isLoading}
            className={className}
        />
    );
}

/**
 * The empty-table message, naming the filters that found nothing.
 */
function describeNoResults({ search, statuses }: PatientListFilters): string {
    const statusNames = statuses
        .map((status) => patientStatusLabels[status].toLowerCase())
        .join(' or ');

    if (search !== '' && statuses.length > 0) {
        return `No ${statusNames} patients match “${search}”.`;
    }

    if (search !== '') {
        return `No patients match “${search}”.`;
    }

    if (statuses.length > 0) {
        return `No ${statusNames} patients.`;
    }

    return 'No patients yet.';
}
