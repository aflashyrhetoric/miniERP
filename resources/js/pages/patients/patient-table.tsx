import { useMemo } from 'react';
import { DataTable } from '@/components/data-table';
import type { PatientResponse } from '@/pages/patients/patient';
import { getPatientColumns } from '@/pages/patients/patient-columns';

type Props = {
    patients: PatientResponse[];
    onEdit: (patient: PatientResponse) => void;
    className?: string;
};

export default function PatientTable({ patients, onEdit, className }: Props) {
    const columns = useMemo(() => getPatientColumns(onEdit), [onEdit]);

    return (
        <DataTable
            columns={columns}
            data={patients}
            filterColumn="last_name"
            filterPlaceholder="Filter by last name..."
            className={className}
        />
    );
}
