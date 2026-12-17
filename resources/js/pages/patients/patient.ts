import type { PatientAddressFormValues } from '@/pages/patients/patient-address';

export type PatientResponse = {
    id: number;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    date_of_birth: string;
    created_at: string;
    updated_at: string;
}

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

export type CreatePatientFormValues = PatientFormValues & {
    address: PatientAddressFormValues;
}

export type UpdatePatientPayload = {
    first_name?: string;
    middle_name?: string | null;
    last_name?: string;
    date_of_birth?: string;
}
