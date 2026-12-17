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
import type { PatientResponse } from '@/pages/patients/patient';
import { destroy } from '@/routes/api/patients';

/**
 * Messages for failed deletions, by status.
 */
const requestFailureMessages: Record<number, string> = {
    401: 'Your session has ended. Sign in again, then delete the patient.',
    403: "You don't have permission to delete this patient.",
    404: 'This patient has already been deleted. Refresh the list to see the current patients.',
    419: 'Your session has expired. Refresh the page and try again.',
};

const unexpectedFailureMessage =
    'The patient could not be deleted. Please try again.';

const networkFailureMessage =
    'Could not reach the server. Check your connection and try again.';

type Props = {
    /** The patient to confirm deleting; `null` keeps the dialog closed. */
    patient: PatientResponse | null;
    onClose: () => void;
    onDeleted: (patient: PatientResponse) => void;
};

export default function DeletePatientDialog({
    patient,
    onClose,
    onDeleted,
}: Props) {
    const [isDeleting, setIsDeleting] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    function handleOpenChange(isOpen: boolean): void {
        if (isOpen || isDeleting) {
            return;
        }

        setFormError(null);
        onClose();
    }

    async function deletePatient(): Promise<void> {
        if (!patient) {
            return;
        }

        setIsDeleting(true);
        setFormError(null);

        try {
            const response = await sendJsonRequest(
                'DELETE',
                destroy.url(patient.id),
                undefined,
            );

            if (!response.ok) {
                setFormError(
                    requestFailureMessages[response.status] ??
                        unexpectedFailureMessage,
                );

                return;
            }

            onDeleted(patient);
            onClose();
        } catch {
            setFormError(networkFailureMessage);
        } finally {
            setIsDeleting(false);
        }
    }

    const fullName = patient
        ? [patient.first_name, patient.middle_name, patient.last_name]
              .filter(Boolean)
              .join(' ')
        : '';

    return (
        <AlertDialog open={patient !== null} onOpenChange={handleOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Delete {fullName}?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This permanently deletes {fullName} and can't be undone.
                        Their addresses are deleted too, unless another patient
                        also uses them.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                {formError && (
                    <Alert variant="destructive">
                        <AlertDescription>{formError}</AlertDescription>
                    </Alert>
                )}

                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isDeleting}>
                        Cancel
                    </AlertDialogCancel>
                    <Button
                        type="button"
                        variant="destructive"
                        disabled={isDeleting}
                        onClick={deletePatient}
                    >
                        {isDeleting && <Spinner data-icon="inline-start" />}
                        {isDeleting ? 'Deleting…' : 'Delete patient'}
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
