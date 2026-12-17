import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { TextField } from '@/components/text-field';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { FieldGroup, FieldSet } from '@/components/ui/field';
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
import AddAddressDialog from '@/pages/patients/add-address-dialog';
import AddressFields from '@/pages/patients/address-fields';
import DeletePatientDialog from '@/pages/patients/delete-patient-dialog';
import RemoveAddressDialog from '@/pages/patients/remove-address-dialog';
import type {
    PatientAddressFormValues,
    PatientAddressResponse,
} from '@/pages/patients/patient-address';
import PatientStatusBadge from '@/pages/patients/patient-status-badge';
import PatientStatusField from '@/pages/patients/patient-status-field';
import { dashboard } from '@/routes';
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
        addresses: (patient.addresses ?? []).map(toAddressFormValues),
    };
}

function toAddressFormValues(
    address: PatientAddressResponse,
): PatientOverviewFormValues['addresses'][number] {
    return {
        id: address.id,
        type: address.type,
        line1: address.line1,
        line2: address.line2,
        city: address.city,
        state: address.state,
        postal_code: address.postal_code,
        country: address.country,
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
    const [isAddAddressOpen, setIsAddAddressOpen] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [addressToRemove, setAddressToRemove] = useState<
        PatientOverviewFormValues['addresses'][number] | null
    >(null);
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

    /**
     * The new address is already saved, so it joins both the saved values and
     * the edited ones; any unsaved edits elsewhere are kept.
     */
    function addCreatedAddress(address: PatientAddressResponse): void {
        const addressValues = toAddressFormValues(address);

        setInitialValues((current) => ({
            ...current,
            addresses: [...current.addresses, addressValues],
        }));
        setValues((current) => ({
            ...current,
            addresses: [...current.addresses, addressValues],
        }));
        toast.success('Address added');
    }

    /**
     * Asks to confirm removing an address, describing it as last saved rather
     * than with any unsaved edits.
     */
    function confirmAddressRemoval(addressId: number): void {
        setAddressToRemove(
            initialValues.addresses.find(
                (address) => address.id === addressId,
            ) ?? null,
        );
    }

    /**
     * The address is already gone on the server, so it leaves both the saved
     * values and the edited ones. Errors are keyed by list position, which
     * just shifted, so they're cleared.
     */
    function removeDeletedAddress(addressId: number): void {
        setInitialValues((current) => ({
            ...current,
            addresses: current.addresses.filter(
                (address) => address.id !== addressId,
            ),
        }));
        setValues((current) => ({
            ...current,
            addresses: current.addresses.filter(
                (address) => address.id !== addressId,
            ),
        }));
        setErrors({});
        toast.success('Address removed');
    }

    /**
     * The patient no longer exists, so their page can't stay open: back to
     * the dashboard, where the toast still shows.
     */
    function leaveDeletedPatient(): void {
        toast.success('Patient deleted');
        router.visit(dashboard());
    }

    function discardChanges(): void {
        setValues(initialValues);
        setErrors({});
        setFormError(null);
    }

    return (
        <>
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
                    <PatientStatusBadge status={savedPatient.status} />
                    <Button
                        type="button"
                        variant="outline"
                        className="ml-auto"
                        disabled={isSaving}
                        aria-haspopup="dialog"
                        onClick={() => setIsDeleteOpen(true)}
                    >
                        <Trash2 data-icon="inline-start" />
                        Delete patient
                    </Button>
                </div>

                {formError && (
                    <Alert variant="destructive">
                        <AlertDescription>{formError}</AlertDescription>
                    </Alert>
                )}

                <Card aria-labelledby="patient-details-heading" role="region">
                    <CardHeader>
                        <CardTitle>
                            <h2 id="patient-details-heading">
                                Patient details
                            </h2>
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
                                            updatePatientField(
                                                'first_name',
                                                value,
                                            )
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
                                            updatePatientField(
                                                'last_name',
                                                value,
                                            )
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
                    <CardHeader className="flex flex-row items-start justify-between gap-4">
                        <div className="flex flex-col gap-1.5">
                            <CardTitle>
                                <h2 id="patient-addresses-heading">
                                    Addresses
                                </h2>
                            </CardTitle>
                            <CardDescription>
                                Addresses can be shared with other patients,
                                such as others in the same household. Changes
                                here apply to everyone at that address.
                            </CardDescription>
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isSaving}
                            aria-haspopup="dialog"
                            aria-expanded={isAddAddressOpen}
                            onClick={() => setIsAddAddressOpen(true)}
                        >
                            <Plus data-icon="inline-start" />
                            Add address
                        </Button>
                    </CardHeader>
                    <CardContent>
                        {values.addresses.length === 0 ? (
                            <Empty className="border border-dashed">
                                <EmptyHeader>
                                    <EmptyTitle>No addresses</EmptyTitle>
                                    <EmptyDescription>
                                        This patient doesn't have an address on
                                        file yet.
                                    </EmptyDescription>
                                </EmptyHeader>
                            </Empty>
                        ) : (
                            <div className="grid gap-6 lg:grid-cols-2">
                                {values.addresses.map((address, index) => {
                                    const addressName = address.type
                                        ? `Address ${index + 1} (${address.type})`
                                        : `Address ${index + 1}`;

                                    return (
                                        <div
                                            key={address.id}
                                            className="flex flex-col gap-4 rounded-lg border p-4"
                                        >
                                            <AddressFields
                                                idPrefix={`address-${address.id}`}
                                                legend={addressName}
                                                values={address}
                                                disabled={isSaving}
                                                errorFor={(key) =>
                                                    errors[
                                                        `addresses.${index}.${key}`
                                                    ]
                                                }
                                                onChange={(key, value) =>
                                                    updateAddressField(
                                                        index,
                                                        key,
                                                        value,
                                                    )
                                                }
                                            />
                                            <div className="flex justify-end">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={isSaving}
                                                    aria-haspopup="dialog"
                                                    onClick={() =>
                                                        confirmAddressRemoval(
                                                            address.id,
                                                        )
                                                    }
                                                >
                                                    <Trash2 data-icon="inline-start" />
                                                    Remove
                                                    <span className="sr-only">
                                                        {' '}
                                                        {addressName}
                                                    </span>
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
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

            {/* Outside the page form: React events bubble through the dialog's
            portal, so a submit inside it would also save the page form. */}
            <DeletePatientDialog
                patient={isDeleteOpen ? savedPatient : null}
                onClose={() => setIsDeleteOpen(false)}
                onDeleted={leaveDeletedPatient}
            />
            <RemoveAddressDialog
                patientId={savedPatient.id}
                patientName={fullName}
                address={addressToRemove}
                onClose={() => setAddressToRemove(null)}
                onRemoved={removeDeletedAddress}
            />
            <AddAddressDialog
                patientId={savedPatient.id}
                patientName={fullName}
                open={isAddAddressOpen}
                onOpenChange={setIsAddAddressOpen}
                onCreated={addCreatedAddress}
            />
        </>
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
