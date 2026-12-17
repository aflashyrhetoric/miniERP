import { useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { sendJsonRequest } from '@/lib/json-request';
import type { PatientAddressFormValues } from '@/pages/patients/patient-address';
import { destroy } from '@/routes/api/patients/addresses';

/**
 * Messages for failed removals, by status.
 */
const requestFailureMessages: Record<number, string> = {
    401: 'Your session has ended. Sign in again, then remove the address.',
    403: "You don't have permission to edit this patient.",
    404: 'This address is no longer linked to this patient. Refresh the page to see the current addresses.',
    419: 'Your session has expired. Refresh the page and try again.',
};

const unexpectedFailureMessage =
    'The address could not be removed. Please try again.';

const networkFailureMessage =
    'Could not reach the server. Check your connection and try again.';

type Props = {
    patientId: number;
    patientName: string;
    /** The address to confirm removing, as last saved; `null` keeps the dialog closed. */
    address: (PatientAddressFormValues & { id: number }) | null;
    onClose: () => void;
    onRemoved: (addressId: number) => void;
};

export default function RemoveAddressDialog({
    patientId,
    patientName,
    address,
    onClose,
    onRemoved,
}: Props) {
    const [isRemoving, setIsRemoving] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    function handleOpenChange(isOpen: boolean): void {
        if (isOpen || isRemoving) {
            return;
        }

        setFormError(null);
        onClose();
    }

    async function removeAddress(): Promise<void> {
        if (!address) {
            return;
        }

        setIsRemoving(true);
        setFormError(null);

        try {
            const response = await sendJsonRequest(
                'DELETE',
                destroy.url({ patient: patientId, address: address.id }),
                undefined,
            );

            if (!response.ok) {
                setFormError(
                    requestFailureMessages[response.status] ??
                        unexpectedFailureMessage,
                );

                return;
            }

            onRemoved(address.id);
            onClose();
        } catch {
            setFormError(networkFailureMessage);
        } finally {
            setIsRemoving(false);
        }
    }

    const summary = address
        ? [address.line1, address.line2, address.city, address.state]
              .filter(Boolean)
              .join(', ')
        : '';

    return (
        <AlertDialog open={address !== null} onOpenChange={handleOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Remove this address?</AlertDialogTitle>
                    <AlertDialogDescription>
                        {summary} will be removed from {patientName}. If no
                        other patient uses this address, it will be deleted. Any
                        unsaved changes to it will be lost.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                {formError && (
                    <Alert variant="destructive">
                        <AlertDescription>{formError}</AlertDescription>
                    </Alert>
                )}

                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isRemoving}>
                        Cancel
                    </AlertDialogCancel>
                    <Button
                        type="button"
                        variant="destructive"
                        disabled={isRemoving}
                        onClick={removeAddress}
                    >
                        {isRemoving && <Spinner data-icon="inline-start" />}
                        {isRemoving ? 'Removing…' : 'Remove address'}
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
