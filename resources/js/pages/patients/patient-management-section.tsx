import React, {useState} from "react";
import {Button} from "@/components/ui/button";
import AddPatientDialog from "@/pages/patients/add-patient-dialog";
import PatientTable from "@/pages/patients/patient-table";
import {PatientResponse} from "@/pages/patients/patient";

type Props = {
    patients: PatientResponse[];
    onPatientCreated: (patient: PatientResponse) => void;
    className?: string;
}

export default function PatientManagementSection({patients, onPatientCreated, className = ""}: Props) {
    const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);

    function addPatient(): void {
        setIsAddPatientOpen(true);
    }

    function updatePatient(patient: PatientResponse): void {
        console.log('Update patient:', patient);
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
            <PatientTable patients={patients} onEdit={updatePatient} />
        </>
    );
};
