import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { TextField } from '@/components/text-field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyTitle,
} from '@/components/ui/empty';
import { FieldGroup, FieldLegend, FieldSet } from '@/components/ui/field';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { firstValidationErrors, sendJsonRequest } from '@/lib/json-request';
import type { ValidationErrorResponse } from '@/lib/json-request';
import { cn } from '@/lib/utils';
import type {
    PatientFormValues,
    PatientOverviewFormValues,
    PatientResponse,
} from '@/pages/patients/patient';
import type { PatientAddressFormValues } from '@/pages/patients/patient-address';
import PatientStatusField, {
    patientStatusLabels,
} from '@/pages/patients/patient-status-field';
import { update } from '@/routes/api/patients';

/**
 * Field errors keyed the way Laravel returns them, e.g. `first_name` or
 * `addresses.0.city`, holding the first message for each field.
 */
type FieldErrors = Partial<Record<string, string>>;

/**
 * Messages for failures that aren't about a particular field.
 */
const requestFailureMessages: Record<number, string> = {
    401: 'Your session has ended. Sign in again, then save your changes.',
    403: "You don't have permission to edit this patient.",
    404: 'This patient no longer exists.',
    419: 'Your session has expired. Copy any changes you need, then refresh the page.',
};

const unexpectedFailureMessage =
    'Your changes could not be saved. Please try again.';

const networkFailureMessage =
    'Could not reach the server. Check your connection and try again.';

const unlinkedAddressMessage =
    'One of these addresses is no longer linked to this patient. Refresh the page to see the current addresses.';

type Props = {
    /** `null` while the patient is loading. */
    patient: PatientResponse | null;
    /** Called with the patient as saved, including addresses. */
    onSaved?: (patient: PatientResponse) => void;
    className?: string;
};

export default function PatientOverview({
    patient,
    onSaved,
    className,
}: Props) {
    if (!patient) {
        return <PatientOverviewSkeleton className={className} />;
    }

    // Keyed so the form starts fresh whenever a different patient is shown.
    return (
        <PatientOverviewForm
            key={patient.id}
            patient={patient}
            onSaved={onSaved}
            className={className}
        />
    );
}

/**
 * Turns the API response into editable form values. Dates of birth arrive as
 * timestamps; date inputs need just the `YYYY-MM-DD` part.
 */
function toFormValues(patient: PatientResponse): PatientOverviewFormValues {
    return {
        first_name: patient.first_name,
        middle_name: patient.middle_name,
        last_name: patient.last_name,
        date_of_birth: patient.date_of_birth.slice(0, 10),
        status: patient.status,
        addresses: (patient.addresses ?? []).map((address) => ({
            id: address.id,
            type: address.type,
            line1: address.line1,
            line2: address.line2,
            city: address.city,
            state: address.state,
            postal_code: address.postal_code,
            country: address.country,
        })),
    };
}

type FormProps = {
    patient: PatientResponse;
    onSaved?: (patient: PatientResponse) => void;
    className?: string;
};

function PatientOverviewForm({ patient, onSaved, className }: FormProps) {
    // The heading and badge show the last saved state, not unsaved edits.
    const [savedPatient, setSavedPatient] = useState(patient);
    const [initialValues, setInitialValues] = useState(() =>
        toFormValues(patient),
    );
    const [values, setValues] = useState(initialValues);
    const [errors, setErrors] = useState<FieldErrors>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const formRef = useRef<HTMLFormElement>(null);

    useEffect(() => {
        if (Object.keys(errors).length === 0) {
            return;
        }

        formRef.current
            ?.querySelector<HTMLElement>('input[aria-invalid="true"]')
            ?.focus();
    }, [errors]);

    const isDirty = JSON.stringify(values) !== JSON.stringify(initialValues);
    const today = new Date().toISOString().slice(0, 10);
    const fullName = [
        savedPatient.first_name,
        savedPatient.middle_name,
        savedPatient.last_name,
    ]
        .filter(Boolean)
        .join(' ');

    function clearError(key: string): void {
        setErrors((current) => {
            if (!(key in current)) {
                return current;
            }

            const remaining = { ...current };
            delete remaining[key];

            return remaining;
        });
    }

    function updatePatientField<TKey extends keyof PatientFormValues>(
        key: TKey,
        value: PatientFormValues[TKey],
    ): void {
        setValues((current) => ({ ...current, [key]: value }));
        clearError(key);
    }

    function updateAddressField<TKey extends keyof PatientAddressFormValues>(
        index: number,
        key: TKey,
        value: PatientAddressFormValues[TKey],
    ): void {
        setValues((current) => ({
            ...current,
            addresses: current.addresses.map((address, addressIndex) =>
                addressIndex === index ? { ...address, [key]: value } : address,
            ),
        }));
        clearError(`addresses.${index}.${key}`);
    }

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ): Promise<void> {
        event.preventDefault();

        setIsSaving(true);
        setErrors({});
        setFormError(null);

        try {
            const response = await sendJsonRequest(
                'PUT',
                update.url(savedPatient.id),
                values,
            );

            if (response.status === 422) {
                const body: ValidationErrorResponse = await response.json();
                const fieldErrors = firstValidationErrors(body);

                setErrors(fieldErrors);

                if (
                    Object.keys(fieldErrors).some((key) =>
                        /^addresses\.\d+\.id$/.test(key),
                    )
                ) {
                    setFormError(unlinkedAddressMessage);
                }

                return;
            }

            if (!response.ok) {
                setFormError(
                    requestFailureMessages[response.status] ??
                        unexpectedFailureMessage,
                );

                return;
            }

            const { data }: { data: PatientResponse } = await response.json();
            const savedValues = toFormValues(data);

            setSavedPatient(data);
            setInitialValues(savedValues);
            setValues(savedValues);
            toast.success('Changes saved');
            onSaved?.(data);
        } catch {
            setFormError(networkFailureMessage);
        } finally {
            setIsSaving(false);
        }
    }

    function discardChanges(): void {
        setValues(initialValues);
        setErrors({});
        setFormError(null);
    }

    return (
        <form
            ref={formRef}
            onSubmit={handleSubmit}
            aria-labelledby="patient-overview-heading"
            aria-busy={isSaving}
            className={cn('flex flex-col gap-6', className)}
        >
            <div className="flex flex-wrap items-center gap-3">
                <h1
                    id="patient-overview-heading"
                    className="text-2xl font-semibold"
                >
                    {fullName}
                </h1>
                <Badge variant="secondary">
                    {patientStatusLabels[savedPatient.status]}
                </Badge>
            </div>

            {formError && (
                <Alert variant="destructive">
                    <AlertDescription>{formError}</AlertDescription>
                </Alert>
            )}

            <Card aria-labelledby="patient-details-heading" role="region">
                <CardHeader>
                    <CardTitle>
                        <h2 id="patient-details-heading">Patient details</h2>
                    </CardTitle>
                    <CardDescription>
                        Fields marked with an asterisk are required.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <FieldSet disabled={isSaving}>
                        <FieldGroup>
                            <div className="grid gap-4 sm:grid-cols-3">
                                <TextField
                                    id="patient-first-name"
                                    label="First name"
                                    required
                                    value={values.first_name}
                                    error={errors.first_name}
                                    onChange={(value) =>
                                        updatePatientField('first_name', value)
                                    }
                                />
                                <TextField
                                    id="patient-middle-name"
                                    label="Middle name"
                                    description="Optional."
                                    value={values.middle_name ?? ''}
                                    error={errors.middle_name}
                                    onChange={(value) =>
                                        updatePatientField(
                                            'middle_name',
                                            value || null,
                                        )
                                    }
                                />
                                <TextField
                                    id="patient-last-name"
                                    label="Last name"
                                    required
                                    value={values.last_name}
                                    error={errors.last_name}
                                    onChange={(value) =>
                                        updatePatientField('last_name', value)
                                    }
                                />
                            </div>
                            <div className="sm:max-w-xs">
                                <TextField
                                    id="patient-date-of-birth"
                                    label="Date of birth"
                                    type="date"
                                    max={today}
                                    required
                                    value={values.date_of_birth}
                                    error={errors.date_of_birth}
                                    onChange={(value) =>
                                        updatePatientField(
                                            'date_of_birth',
                                            value,
                                        )
                                    }
                                />
                            </div>
                            <PatientStatusField
                                id="patient-status"
                                value={values.status}
                                error={errors.status}
                                onChange={(status) =>
                                    updatePatientField('status', status)
                                }
                            />
                        </FieldGroup>
                    </FieldSet>
                </CardContent>
            </Card>

            <Card aria-labelledby="patient-addresses-heading" role="region">
                <CardHeader>
                    <CardTitle>
                        <h2 id="patient-addresses-heading">Addresses</h2>
                    </CardTitle>
                    <CardDescription>
                        Addresses can be shared with other patients, such as
                        others in the same household. Changes here apply to
                        everyone at that address.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {values.addresses.length === 0 ? (
                        <Empty className="border border-dashed">
                            <EmptyHeader>
                                <EmptyTitle>No addresses</EmptyTitle>
                                <EmptyDescription>
                                    This patient doesn't have an address on file
                                    yet.
                                </EmptyDescription>
                            </EmptyHeader>
                        </Empty>
                    ) : (
                        <div className="flex flex-col gap-8">
                            {values.addresses.map((address, index) => (
                                <AddressFields
                                    key={address.id}
                                    address={address}
                                    position={index + 1}
                                    disabled={isSaving}
                                    errorFor={(key) =>
                                        errors[`addresses.${index}.${key}`]
                                    }
                                    onChange={(key, value) =>
                                        updateAddressField(index, key, value)
                                    }
                                />
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <div className="flex justify-end gap-2">
                <Button
                    type="button"
                    variant="outline"
                    disabled={!isDirty || isSaving}
                    onClick={discardChanges}
                >
                    Discard changes
                </Button>
                <Button type="submit" disabled={!isDirty || isSaving}>
                    {isSaving && <Spinner data-icon="inline-start" />}
                    {isSaving ? 'Saving…' : 'Save changes'}
                </Button>
            </div>
        </form>
    );
}

type AddressFieldsProps = {
    address: PatientAddressFormValues & { id: number };
    /** 1-based position, used in the group name ("Address 1"). */
    position: number;
    disabled: boolean;
    errorFor: (key: keyof PatientAddressFormValues) => string | undefined;
    onChange: <TKey extends keyof PatientAddressFormValues>(
        key: TKey,
        value: PatientAddressFormValues[TKey],
    ) => void;
};

/**
 * One address as its own named group, so screen readers announce which
 * address a field belongs to when there are several.
 */
function AddressFields({
    address,
    position,
    disabled,
    errorFor,
    onChange,
}: AddressFieldsProps) {
    const idPrefix = `address-${address.id}`;
    const legend = address.type
        ? `Address ${position} (${address.type})`
        : `Address ${position}`;

    return (
        <FieldSet disabled={disabled}>
            <FieldLegend>{legend}</FieldLegend>
            <FieldGroup>
                <TextField
                    id={`${idPrefix}-type`}
                    label="Address type"
                    description="For example, home or mailing."
                    required
                    value={address.type}
                    error={errorFor('type')}
                    onChange={(value) => onChange('type', value)}
                />
                <TextField
                    id={`${idPrefix}-line1`}
                    label="Address line 1"
                    required
                    value={address.line1}
                    error={errorFor('line1')}
                    onChange={(value) => onChange('line1', value)}
                />
                <TextField
                    id={`${idPrefix}-line2`}
                    label="Address line 2"
                    description="Optional. Apartment, suite, unit, etc."
                    value={address.line2 ?? ''}
                    error={errorFor('line2')}
                    onChange={(value) => onChange('line2', value || null)}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                    <TextField
                        id={`${idPrefix}-city`}
                        label="City"
                        required
                        value={address.city}
                        error={errorFor('city')}
                        onChange={(value) => onChange('city', value)}
                    />
                    <TextField
                        id={`${idPrefix}-state`}
                        label="State"
                        required
                        value={address.state}
                        error={errorFor('state')}
                        onChange={(value) => onChange('state', value)}
                    />
                    <TextField
                        id={`${idPrefix}-postal-code`}
                        label="Postal code"
                        required
                        value={address.postal_code}
                        error={errorFor('postal_code')}
                        onChange={(value) => onChange('postal_code', value)}
                    />
                    <TextField
                        id={`${idPrefix}-country`}
                        label="Country"
                        required
                        value={address.country}
                        error={errorFor('country')}
                        onChange={(value) => onChange('country', value)}
                    />
                </div>
            </FieldGroup>
        </FieldSet>
    );
}

/**
 * Placeholder shown while the patient loads, shaped like the form so the page
 * doesn't jump when it arrives.
 */
function PatientOverviewSkeleton({ className }: { className?: string }) {
    return (
        <div
            role="status"
            aria-label="Loading patient"
            className={cn('flex flex-col gap-6', className)}
        >
            <Skeleton className="h-8 w-64" />
            {[0, 1].map((section) => (
                <div
                    key={section}
                    className="flex flex-col gap-4 rounded-xl border p-6"
                >
                    <Skeleton className="h-5 w-40" />
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Skeleton className="h-9" />
                        <Skeleton className="h-9" />
                        <Skeleton className="h-9" />
                    </div>
                    <Skeleton className="h-9 sm:max-w-xs" />
                </div>
            ))}
        </div>
    );
}
