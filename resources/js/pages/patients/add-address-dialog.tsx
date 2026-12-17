import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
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
import { Spinner } from '@/components/ui/spinner';
import { firstValidationErrors, sendJsonRequest } from '@/lib/json-request';
import type { ValidationErrorResponse } from '@/lib/json-request';
import AddressFields from '@/pages/patients/address-fields';
import type {
    PatientAddressFormValues,
    PatientAddressResponse,
} from '@/pages/patients/patient-address';
import { store } from '@/routes/api/patients/addresses';

const emptyAddress: PatientAddressFormValues = {
    type: '',
    line1: '',
    line2: null,
    city: '',
    state: '',
    postal_code: '',
    country: '',
};

/**
 * Messages for failures that aren't about a particular field.
 */
const requestFailureMessages: Record<number, string> = {
    401: 'Your session has ended. Sign in again, then add the address.',
    403: "You don't have permission to edit this patient.",
    404: 'This patient no longer exists.',
    419: 'Your session has expired. Refresh the page and try again.',
};

const unexpectedFailureMessage =
    'The address could not be added. Please try again.';

const networkFailureMessage =
    'Could not reach the server. Check your connection and try again.';

type Props = {
    patientId: number;
    /** Used in the dialog description, e.g. "Add an address for Ada Lovelace." */
    patientName: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreated: (address: PatientAddressResponse) => void;
};

export default function AddAddressDialog({
    patientId,
    patientName,
    open,
    onOpenChange,
    onCreated,
}: Props) {
    const [values, setValues] =
        useState<PatientAddressFormValues>(emptyAddress);
    const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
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

    function updateField<TKey extends keyof PatientAddressFormValues>(
        key: TKey,
        value: PatientAddressFormValues[TKey],
    ): void {
        setValues((current) => ({ ...current, [key]: value }));
        setErrors((current) => {
            if (!(key in current)) {
                return current;
            }

            const remaining = { ...current };
            delete remaining[key];

            return remaining;
        });
    }

    function handleOpenChange(isOpen: boolean): void {
        if (!isOpen) {
            setValues(emptyAddress);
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
            const response = await sendJsonRequest(
                'POST',
                store.url(patientId),
                values,
            );

            if (response.status === 422) {
                const body: ValidationErrorResponse = await response.json();

                setErrors(firstValidationErrors(body));

                return;
            }

            if (!response.ok) {
                setFormError(
                    requestFailureMessages[response.status] ??
                        unexpectedFailureMessage,
                );

                return;
            }

            const { data }: { data: PatientAddressResponse } =
                await response.json();

            onCreated(data);
            handleOpenChange(false);
        } catch {
            setFormError(networkFailureMessage);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                {/* Its own form, so it never submits the page's patient form. */}
                <form
                    ref={formRef}
                    onSubmit={handleSubmit}
                    aria-busy={isSubmitting}
                    className="flex flex-col gap-6"
                >
                    <DialogHeader>
                        <DialogTitle>Add address</DialogTitle>
                        <DialogDescription>
                            Add an address for {patientName}. Fields marked with
                            an asterisk are required.
                        </DialogDescription>
                    </DialogHeader>

                    {formError && (
                        <Alert variant="destructive">
                            <AlertDescription>{formError}</AlertDescription>
                        </Alert>
                    )}

                    <AddressFields
                        idPrefix="new-address"
                        values={values}
                        disabled={isSubmitting}
                        errorFor={(key) => errors[key]}
                        onChange={updateField}
                    />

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
                            {isSubmitting ? 'Adding address…' : 'Add address'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
