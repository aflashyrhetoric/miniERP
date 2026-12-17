import { Head } from '@inertiajs/react';
import { PlaceholderPattern } from '@/components/ui/placeholder-pattern';
import { dashboard } from '@/routes';
import {useEffect, useState} from "react";
import {index} from "@/routes/api/patients";
import type { PatientResponse } from '@/pages/patients/patient';
import PatientTable from "@/pages/patients/patient-table";
import AddPatientDialog from '@/pages/patients/add-patient-dialog';
import {Button} from "@/components/ui/button";
import PatientManagementSection from "@/pages/patients/patient-management-section";

export default function Dashboard() {

    const [patients, setPatients] = useState<PatientResponse[]>([]);

    useEffect(() => {
        const fetchPatients = async (): Promise<void> => {
            const response = await fetch(index.url());
            const { data }: { data: PatientResponse[] } = await response.json();
            setPatients(data);
        };
        fetchPatients();
    }, []);


    return (
        <>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-4 overflow-x-auto rounded-xl p-4">
                <div className="grid auto-rows-min gap-4 md:grid-cols-2">
                    <div className="relative col-span-2">
                        <PatientManagementSection
                            patients={patients}
                            onPatientCreated={(patient) =>
                                setPatients((current) => [patient, ...current])
                            }
                        />
                    </div>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
