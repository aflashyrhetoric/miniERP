import { describedBy } from '@/components/text-field';
import {
    Field,
    FieldDescription,
    FieldError,
    FieldLabel,
    FieldLegend,
    FieldSet,
} from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { patientStatuses } from '@/pages/patients/patient';
import type { PatientStatus } from '@/pages/patients/patient';

export const patientStatusLabels: Record<PatientStatus, string> = {
    inquiry: 'Inquiry',
    onboarding: 'Onboarding',
    active: 'Active',
    churned: 'Churned',
};

function isPatientStatus(value: string): value is PatientStatus {
    return (patientStatuses as readonly string[]).includes(value);
}

type Props = {
    /** Prefix for the element ids, unique within the page. */
    id: string;
    value: PatientStatus;
    onChange: (status: PatientStatus) => void;
    description?: string;
    error?: string;
};

/**
 * The patient status radio group, announced as one group named "Status".
 */
export default function PatientStatusField({
    id,
    value,
    onChange,
    description,
    error,
}: Props) {
    const descriptionId = description ? `${id}-description` : undefined;
    const errorId = error ? `${id}-error` : undefined;

    return (
        <FieldSet data-invalid={!!error}>
            <FieldLegend variant="label">Status</FieldLegend>
            {description && (
                <FieldDescription id={descriptionId}>
                    {description}
                </FieldDescription>
            )}
            <RadioGroup
                name={`${id}-status`}
                value={value}
                onValueChange={(nextValue) => {
                    if (isPatientStatus(nextValue)) {
                        onChange(nextValue);
                    }
                }}
                aria-invalid={!!error}
                aria-describedby={describedBy(descriptionId, errorId)}
            >
                {patientStatuses.map((status) => (
                    <Field key={status} orientation="horizontal">
                        <RadioGroupItem id={`${id}-${status}`} value={status} />
                        <FieldLabel
                            htmlFor={`${id}-${status}`}
                            className="font-normal"
                        >
                            {patientStatusLabels[status]}
                        </FieldLabel>
                    </Field>
                ))}
            </RadioGroup>
            {error && <FieldError id={errorId}>{error}</FieldError>}
        </FieldSet>
    );
}
