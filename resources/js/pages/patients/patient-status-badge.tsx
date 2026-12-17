import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { PatientStatus } from '@/pages/patients/patient';
import { patientStatusLabels } from '@/pages/patients/patient-status-field';

/**
 * Colours per status, from the `--status-*` theme tokens in app.css, which
 * also set their dark-mode values. Churned uses the muted greys so it reads
 * as inactive.
 */
const statusClassNames: Record<PatientStatus, string> = {
    inquiry: 'bg-status-inquiry-surface text-status-inquiry',
    onboarding: 'bg-status-onboarding-surface text-status-onboarding',
    active: 'bg-status-active-surface text-status-active',
    churned: 'bg-muted text-muted-foreground',
};

type Props = {
    status: PatientStatus;
    className?: string;
};

/**
 * A patient's status as a coloured pill. The colour is decoration: the label
 * always names the status, so nothing depends on telling colours apart.
 */
export default function PatientStatusBadge({ status, className }: Props) {
    return (
        <Badge
            variant="secondary"
            className={cn('rounded-full', statusClassNames[status], className)}
        >
            <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-current"
            />
            {patientStatusLabels[status]}
        </Badge>
    );
}
