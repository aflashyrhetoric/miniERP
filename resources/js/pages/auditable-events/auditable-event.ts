export type AuditableEventResponse = {
    id: number;
    type: string; // e.g "patient.created"
    patient_id: number;
    user_id: number;
    created_at: string;
    updated_at: string;
}
