import type {
    PatientAddressFormValues,
    PatientAddressResponse,
} from '@/pages/patients/patient-address';

export type PatientResponse = {
    id: number;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    date_of_birth: string;
    status: PatientStatus;
    created_at: string;
    updated_at: string;
    /** Only present when the API loads the patient's addresses. */
    addresses?: PatientAddressResponse[];
}

/** A single patient from `api.patients.show`, which always loads addresses. */
export type PatientWithAddressesResponse = PatientResponse & {
    addresses: PatientAddressResponse[];
};

/** Page sizes `api.patients.index` accepts; keep in step with Patient::PER_PAGE_OPTIONS. */
export const patientPageSizes = [10, 25, 50, 100] as const;

export const defaultPatientPageSize = 25;

/** Columns `api.patients.index` can sort by; keep in step with Patient::SORTABLE_COLUMNS. */
export const patientSortColumns = [
    'id',
    'first_name',
    'middle_name',
    'last_name',
    'date_of_birth',
    'created_at',
    'updated_at',
] as const;

export type PatientSortColumn = (typeof patientSortColumns)[number];

export const patientStatuses = [
    'inquiry',
    'onboarding',
    'active',
    'churned',
] as const;

export type PatientStatus = (typeof patientStatuses)[number];

export type PatientFormValues = {
    first_name: string;
    middle_name: string | null;
    last_name: string;
    date_of_birth: string;
    status: PatientStatus;
}

export type PatientOverviewFormValues = PatientFormValues & {
    addresses: Array<PatientAddressFormValues & { id: number }>;
}

export type CreatePatientFormValues = PatientFormValues & {
    address: PatientAddressFormValues;
}

export type UpdatePatientPayload = {
    first_name?: string;
    middle_name?: string | null;
    last_name?: string;
    date_of_birth?: string;
}
