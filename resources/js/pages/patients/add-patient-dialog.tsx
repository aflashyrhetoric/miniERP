import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Field,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSet,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Spinner } from '@/components/ui/spinner';
import { sendJsonRequest } from '@/lib/json-request';
import type { ValidationErrorResponse } from '@/lib/json-request';
import { patientStatuses } from '@/pages/patients/patient';
import type {
    CreatePatientFormValues,
    PatientFormValues,
    PatientResponse,
    PatientStatus,
} from '@/pages/patients/patient';
import type { PatientAddressFormValues } from '@/pages/patients/patient-address';
import { store } from '@/routes/patients';

const statusLabels: Record<PatientStatus, string> = {
    inquiry: 'Inquiry',
    onboarding: 'Onboarding',
    active: 'Active',
    churned: 'Churned',
};

const emptyPatient: CreatePatientFormValues = {
    first_name: '',
    middle_name: null,
    last_name: '',
    date_of_birth: '',
    status: 'inquiry',
    address: {
        type: '',
        line1: '',
        line2: null,
        city: '',
        state: '',
        postal_code: '',
        country: '',
    },
};

/**
 * Field errors keyed the way Laravel returns them, e.g. `first_name` or
 * `address.city`, holding the first message for each field.
 */
type FieldErrors = Partial<Record<string, string>>;

/**
 * Messages for failures that aren't about a particular field.
 */
const requestFailureMessages: Record<number, string> = {
    401: 'Your session has ended. Sign in again, then add the patient.',
    403: "You don't have permission to add patients.",
    419: 'Your session has expired. Refresh the page and try again.',
};

const unexpectedFailureMessage =
    'The patient could not be added. Please try again.';

const networkFailureMessage =
    'Could not reach the server. Check your connection and try again.';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreated: (patient: PatientResponse) => void;
};

export default function AddPatientDialog({
    open,
    onOpenChange,
    onCreated,
}: Props) {
    const [values, setValues] = useState<CreatePatientFormValues>(emptyPatient);
    const [errors, setErrors] = useState<FieldErrors>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const formRef = useRef<HTMLFormElement>(null);

    useEffect(() => {
        if (Object.keys(errors).length === 0) {
            return;
        }

        formRef.current
            ?.querySelector<HTMLElement>('input[aria-invalid="true"]')
            ?.focus();
    }, [errors]);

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
        key: TKey,
        value: PatientAddressFormValues[TKey],
    ): void {
        setValues((current) => ({
            ...current,
            address: { ...current.address, [key]: value },
        }));
        clearError(`address.${key}`);
    }

    function handleOpenChange(isOpen: boolean): void {
        if (!isOpen) {
            setValues(emptyPatient);
            setErrors({});
            setFormError(null);
        }

        onOpenChange(isOpen);
    }

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ): Promise<void> {
        event.preventDefault();

        setIsSubmitting(true);
        setErrors({});
        setFormError(null);

        try {
            const response = await sendJsonRequest('POST', store.url(), values);

            if (response.status === 422) {
                const body: ValidationErrorResponse = await response.json();

                setErrors(
                    Object.fromEntries(
                        Object.entries(body.errors).map(([key, messages]) => [
                            key,
                            messages[0],
                        ]),
                    ),
                );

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

            onCreated(data);
            handleOpenChange(false);
        } catch {
            setFormError(networkFailureMessage);
        } finally {
            setIsSubmitting(false);
        }
    }

    const today = new Date().toISOString().slice(0, 10);

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                <form
                    ref={formRef}
                    onSubmit={handleSubmit}
                    aria-busy={isSubmitting}
                    className="flex flex-col gap-6"
                >
                    <DialogHeader>
                        <DialogTitle>Add patient</DialogTitle>
                        <DialogDescription>
                            Enter the new patient's details and address. Fields
                            marked with an asterisk are required.
                        </DialogDescription>
                    </DialogHeader>

                    {formError && (
                        <Alert variant="destructive">
                            <AlertDescription>{formError}</AlertDescription>
                        </Alert>
                    )}

                    <FieldSet disabled={isSubmitting}>
                        <FieldLegend>Patient</FieldLegend>
                        <FieldGroup>
                            <TextField
                                id="add-patient-first-name"
                                label="First name"
                                required
                                value={values.first_name}
                                error={errors.first_name}
                                onChange={(value) =>
                                    updatePatientField('first_name', value)
                                }
                            />
                            <TextField
                                id="add-patient-middle-name"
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
                                id="add-patient-last-name"
                                label="Last name"
                                required
                                value={values.last_name}
                                error={errors.last_name}
                                onChange={(value) =>
                                    updatePatientField('last_name', value)
                                }
                            />
                            <TextField
                                id="add-patient-date-of-birth"
                                label="Date of birth"
                                type="date"
                                max={today}
                                required
                                value={values.date_of_birth}
                                error={errors.date_of_birth}
                                onChange={(value) =>
                                    updatePatientField('date_of_birth', value)
                                }
                            />
                            <FieldSet data-invalid={!!errors.status}>
                                <FieldLegend variant="label">
                                    Status
                                </FieldLegend>
                                <FieldDescription id="add-patient-status-description">
                                    New patients start as Inquiry. Change this
                                    only if the patient is further along.
                                </FieldDescription>
                                <RadioGroup
                                    name="status"
                                    value={values.status}
                                    onValueChange={(value) =>
                                        updatePatientField(
                                            'status',
                                            value as PatientStatus,
                                        )
                                    }
                                    aria-invalid={!!errors.status}
                                    aria-describedby={describedBy(
                                        'add-patient-status-description',
                                        errors.status &&
                                            'add-patient-status-error',
                                    )}
                                >
                                    {patientStatuses.map((status) => (
                                        <Field
                                            key={status}
                                            orientation="horizontal"
                                        >
                                            <RadioGroupItem
                                                id={`add-patient-status-${status}`}
                                                value={status}
                                            />
                                            <FieldLabel
                                                htmlFor={`add-patient-status-${status}`}
                                                className="font-normal"
                                            >
                                                {statusLabels[status]}
                                            </FieldLabel>
                                        </Field>
                                    ))}
                                </RadioGroup>
                                {errors.status && (
                                    <FieldError id="add-patient-status-error">
                                        {errors.status}
                                    </FieldError>
                                )}
                            </FieldSet>
                        </FieldGroup>
                    </FieldSet>

                    <FieldSet disabled={isSubmitting}>
                        <FieldLegend>Address</FieldLegend>
                        <FieldGroup>
                            <TextField
                                id="add-patient-address-type"
                                label="Address type"
                                description="For example, home or mailing."
                                required
                                value={values.address.type}
                                error={errors['address.type']}
                                onChange={(value) =>
                                    updateAddressField('type', value)
                                }
                            />
                            <TextField
                                id="add-patient-address-line1"
                                label="Address line 1"
                                required
                                value={values.address.line1}
                                error={errors['address.line1']}
                                onChange={(value) =>
                                    updateAddressField('line1', value)
                                }
                            />
                            <TextField
                                id="add-patient-address-line2"
                                label="Address line 2"
                                description="Optional. Apartment, suite, unit, etc."
                                value={values.address.line2 ?? ''}
                                error={errors['address.line2']}
                                onChange={(value) =>
                                    updateAddressField('line2', value || null)
                                }
                            />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <TextField
                                    id="add-patient-address-city"
                                    label="City"
                                    required
                                    value={values.address.city}
                                    error={errors['address.city']}
                                    onChange={(value) =>
                                        updateAddressField('city', value)
                                    }
                                />
                                <TextField
                                    id="add-patient-address-state"
                                    label="State"
                                    required
                                    value={values.address.state}
                                    error={errors['address.state']}
                                    onChange={(value) =>
                                        updateAddressField('state', value)
                                    }
                                />
                                <TextField
                                    id="add-patient-address-postal-code"
                                    label="Postal code"
                                    required
                                    value={values.address.postal_code}
                                    error={errors['address.postal_code']}
                                    onChange={(value) =>
                                        updateAddressField('postal_code', value)
                                    }
                                />
                                <TextField
                                    id="add-patient-address-country"
                                    label="Country"
                                    required
                                    value={values.address.country}
                                    error={errors['address.country']}
                                    onChange={(value) =>
                                        updateAddressField('country', value)
                                    }
                                />
                            </div>
                        </FieldGroup>
                    </FieldSet>

                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="outline">
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting && (
                                <Spinner data-icon="inline-start" />
                            )}
                            {isSubmitting ? 'Adding patient…' : 'Add patient'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/**
 * Joins the ids an input is described by, skipping any that aren't rendered.
 */
function describedBy(
    ...ids: Array<string | false | null | undefined>
): string | undefined {
    const presentIds = ids.filter(Boolean);

    return presentIds.length ? presentIds.join(' ') : undefined;
}

type TextFieldProps = {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    required?: boolean;
    description?: ReactNode;
    error?: string;
    type?: 'text' | 'date';
    max?: string;
};

/**
 * A labelled input whose label, required marker, description and error are
 * wired up for assistive technology. Autofill is off because staff enter other
 * people's details here, and the browser would otherwise suggest the staff
 * member's own.
 */
function TextField({
    id,
    label,
    value,
    onChange,
    required = false,
    description,
    error,
    type = 'text',
    max,
}: TextFieldProps) {
    const descriptionId = description ? `${id}-description` : undefined;
    const errorId = error ? `${id}-error` : undefined;

    return (
        <Field data-invalid={!!error}>
            <FieldLabel htmlFor={id}>
                {label}
                {required && <span aria-hidden="true">*</span>}
            </FieldLabel>
            <Input
                id={id}
                type={type}
                max={max}
                autoComplete="off"
                required={required}
                aria-invalid={!!error}
                aria-describedby={describedBy(descriptionId, errorId)}
                value={value}
                onChange={(event) => onChange(event.target.value)}
            />
            {description && (
                <FieldDescription id={descriptionId}>
                    {description}
                </FieldDescription>
            )}
            {error && <FieldError id={errorId}>{error}</FieldError>}
        </Field>
    );
}
