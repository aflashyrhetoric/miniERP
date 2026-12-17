import { Head } from '@inertiajs/react';
import { PlaceholderPattern } from '@/components/ui/placeholder-pattern';
import { dashboard } from '@/routes';
import {useEffect, useState} from "react";
import {show} from "@/routes/api/patients";
import type { PatientWithAddressesResponse } from '@/pages/patients/patient';
import PatientTable from "@/pages/patients/patient-table";
import AddPatientDialog from '@/pages/patients/add-patient-dialog';
import {Button} from "@/components/ui/button";
import PatientManagementSection from "@/pages/patients/patient-management-section";
import PatientOverview from "@/pages/patients/patient-overview";

export default function PatientShow({patientId}: {patientId: number}) {

    console.log(patientId)

    const [patient, setPatient] = useState<PatientWithAddressesResponse | null>(null);
    useEffect(() => {
        const fetchPatient = async (): Promise<void> => {
            const response = await fetch(show.url({
                patient: patientId
            }), {
                headers: { Accept: 'application/json' },
            });

            if (!response.ok) {
                return;
            }

            const { data }: { data: PatientWithAddressesResponse } = await response.json();
            setPatient(data);
        };
        fetchPatient();
    }, [patientId]);


    return (
        <>
            <Head title="Patient" />
            <div className="flex h-full flex-1 flex-col gap-4 overflow-x-auto rounded-xl p-4">
                <div className="grid auto-rows-min gap-4 md:grid-cols-2">
                    <div className="relative col-span-2">
                        <PatientOverview patient={patient} />
                    </div>
                </div>
            </div>
        </>
    );
}

PatientShow.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
        {
            title: 'Patient',
            href: '#'
        },
    ],
};
