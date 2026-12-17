import { Head } from '@inertiajs/react';
import { PlaceholderPattern } from '@/components/ui/placeholder-pattern';
import { dashboard } from '@/routes';
import {useEffect, useState} from "react";
import {index} from "@/routes/patients";
import type { PatientResponse } from '@/pages/patients/patient';
import PatientTable from "@/pages/patients/patient-table";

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
                        {/*<PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />*/}
                        {/*{*/}
                        {/*    <code>*/}
                        {/*        <pre>*/}
                        {/*            {JSON.stringify(patients, null, 2)}*/}
                        {/*        </pre>*/}
                        {/*    </code>*/}
                        {/*}*/}
                        <PatientTable patients={patients} onEdit={(patient) => console.log('Edit patient:', patient)} />
                    </div>
                    {/*<div className="relative aspect-video overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">*/}
                    {/*    <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />*/}
                    {/*</div>*/}
                    {/*<div className="relative aspect-video overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">*/}
                    {/*    <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />*/}
                    {/*</div>*/}
                </div>
                {/*<div className="relative min-h-[100vh] flex-1 overflow-hidden rounded-xl border border-sidebar-border/70 md:min-h-min dark:border-sidebar-border">*/}
                {/*    <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />*/}
                {/*</div>*/}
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
