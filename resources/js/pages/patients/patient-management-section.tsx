import React, {useState} from "react";
import {Button} from "@/components/ui/button";
import AddPatientDialog from "@/pages/patients/add-patient-dialog";
import PatientTable from "@/pages/patients/patient-table";
import {PatientResponse} from "@/pages/patients/patient";
import type { ServerPagination } from '@/components/data-table-pagination';
import type { ServerSorting } from '@/components/data-table';
import type { PatientListFilters } from '@/pages/patients/use-patient-list';

type Props = {
    patients: PatientResponse[];
    pagination?: ServerPagination;
    sorting?: ServerSorting;
    activeFilters: PatientListFilters;
    onFilter: (filters: PatientListFilters) => void;
    isLoading?: boolean;
    onPatientCreated: (patient: PatientResponse) => void;
    onPatientDeleted: (patient: PatientResponse) => void;
    className?: string;
}

export default function PatientManagementSection({patients, pagination, sorting, activeFilters, onFilter, isLoading, onPatientCreated, onPatientDeleted, className = ""}: Props) {
    const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);

    function addPatient(): void {
        setIsAddPatientOpen(true);
    }

    function updatePatient(patient: PatientResponse): void {
        alert('Stubbed out for in-page editing', patient);
    }

    return (
        <>
            <Button
                onClick={addPatient}
                aria-haspopup="dialog"
                aria-expanded={isAddPatientOpen}
            >
                Add Patient
            </Button>
            <AddPatientDialog
                open={isAddPatientOpen}
                onOpenChange={setIsAddPatientOpen}
                onCreated={onPatientCreated}
            />
            <PatientTable
                patients={patients}
                pagination={pagination}
                sorting={sorting}
                activeFilters={activeFilters}
                onFilter={onFilter}
                isLoading={isLoading}
                onEdit={updatePatient}
                onPatientDeleted={onPatientDeleted}
            />
        </>
    );
};
