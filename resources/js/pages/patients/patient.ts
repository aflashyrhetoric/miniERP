// This file should export PatientResponse, PatientFormValues (without timestamps, etc), and UpdatePatientPayload

export type PatientResponse = {
    id: number;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    date_of_birth: string;
    created_at: string;
    updated_at: string;
}

export type PatientFormValues = {
    first_name: string;
    middle_name: string | null;
    last_name: string;
    date_of_birth: string;
}

export type UpdatePatientPayload = {
    first_name?: string;
    middle_name?: string | null;
    last_name?: string;
    date_of_birth?: string;
}
