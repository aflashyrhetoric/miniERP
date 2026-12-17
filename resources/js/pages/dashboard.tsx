import { Head } from '@inertiajs/react';
import { PlaceholderPattern } from '@/components/ui/placeholder-pattern';
import { dashboard } from '@/routes';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { patientPageSizes } from '@/pages/patients/patient';
import { usePatientList } from '@/pages/patients/use-patient-list';
import PatientTable from "@/pages/patients/patient-table";
import AddPatientDialog from '@/pages/patients/add-patient-dialog';
import {Button} from "@/components/ui/button";
import PatientManagementSection from "@/pages/patients/patient-management-section";

export default function Dashboard() {

    const patientList = usePatientList();


    return (
        <>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-4 overflow-x-auto rounded-xl p-4">
                <div className="grid auto-rows-min gap-4 md:grid-cols-2">
                    <div className="relative col-span-2">
                        {patientList.error && (
                            <Alert variant="destructive" className="mb-4">
                                <AlertDescription>
                                    {patientList.error}
                                </AlertDescription>
                            </Alert>
                        )}
                        <PatientManagementSection
                            patients={patientList.patients}
                            isLoading={patientList.isLoading}
                            pagination={
                                patientList.meta
                                    ? {
                                          page: patientList.meta.current_page,
                                          pageCount: patientList.meta.last_page,
                                          perPage: patientList.meta.per_page,
                                          total: patientList.meta.total,
                                          from: patientList.meta.from,
                                          to: patientList.meta.to,
                                          pageSizeOptions: patientPageSizes,
                                          onPageChange: patientList.setPage,
                                          onPerPageChange: patientList.setPerPage,
                                      }
                                    : undefined
                            }
                            sorting={{
                                sorting: patientList.sorting,
                                onSortingChange: patientList.setSorting,
                            }}
                            activeFilters={patientList.query}
                            onFilter={patientList.setFilters}
                            onPatientCreated={patientList.reload}
                            onPatientDeleted={patientList.reload}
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
