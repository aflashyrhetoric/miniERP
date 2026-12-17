import { ListFilter, Search, X } from 'lucide-react';
import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { patientStatuses } from '@/pages/patients/patient';
import type { PatientStatus } from '@/pages/patients/patient';
import { patientStatusLabels } from '@/pages/patients/patient-status-field';
import type { PatientListFilters } from '@/pages/patients/use-patient-list';

type Props = {
    /** The filters the list is currently showing. */
    activeFilters: PatientListFilters;
    onFilter: (filters: PatientListFilters) => void;
    disabled?: boolean;
};

/**
 * Filters patients by name and status. Nothing is applied while typing or
 * ticking boxes: the name and statuses are sent together when the form is
 * submitted, by either button or by Enter in the search box, which submits
 * the form like any form with a submit button.
 */
export default function PatientFilterForm({
    activeFilters,
    onFilter,
    disabled = false,
}: Props) {
    const searchId = useId();
    const statusLabelId = useId();
    const [draft, setDraft] = useState<PatientListFilters>(activeFilters);
    const [lastActiveFilters, setLastActiveFilters] = useState(activeFilters);

    // When the active filters change elsewhere, e.g. they're cleared, the
    // form follows them.
    if (
        activeFilters.search !== lastActiveFilters.search ||
        activeFilters.statuses.join() !== lastActiveFilters.statuses.join()
    ) {
        setLastActiveFilters(activeFilters);
        setDraft(activeFilters);
    }

    const hasActiveFilters =
        activeFilters.search !== '' || activeFilters.statuses.length > 0;

    function toggleStatus(status: PatientStatus, isChecked: boolean): void {
        setDraft((current) => ({
            ...current,
            statuses: isChecked
                ? [...current.statuses, status]
                : current.statuses.filter((checked) => checked !== status),
        }));
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        onFilter(draft);
    }

    function clearFilters(): void {
        const cleared: PatientListFilters = { search: '', statuses: [] };

        setDraft(cleared);
        onFilter(cleared);
    }

    return (
        <form
            role="search"
            aria-label="Patients"
            onSubmit={handleSubmit}
            className="flex w-full max-w-xl flex-col gap-2"
        >
            <div className="flex items-center gap-2">
                <Label htmlFor={searchId} className="sr-only">
                    Search patients by name
                </Label>
                <Input
                    id={searchId}
                    type="search"
                    placeholder="Search by name…"
                    autoComplete="off"
                    maxLength={255}
                    value={draft.search}
                    onChange={(event) =>
                        setDraft((current) => ({
                            ...current,
                            search: event.target.value,
                        }))
                    }
                />
                <Button type="submit" variant="secondary" disabled={disabled}>
                    <Search data-icon="inline-start" />
                    Search
                </Button>
                {hasActiveFilters && (
                    <Button
                        type="button"
                        variant="ghost"
                        disabled={disabled}
                        onClick={clearFilters}
                    >
                        <X data-icon="inline-start" />
                        Clear
                    </Button>
                )}
            </div>

            <div
                role="group"
                aria-labelledby={statusLabelId}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border px-3 py-2"
            >
                <span id={statusLabelId} className="text-sm font-medium">
                    Status
                </span>
                {patientStatuses.map((status) => {
                    const checkboxId = `${searchId}-status-${status}`;

                    return (
                        <Field
                            key={status}
                            orientation="horizontal"
                            className="w-auto"
                        >
                            <Checkbox
                                id={checkboxId}
                                checked={draft.statuses.includes(status)}
                                onCheckedChange={(checked) =>
                                    toggleStatus(status, checked === true)
                                }
                            />
                            <FieldLabel
                                htmlFor={checkboxId}
                                className="font-normal"
                            >
                                {patientStatusLabels[status]}
                            </FieldLabel>
                        </Field>
                    );
                })}
                <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    disabled={disabled}
                    className="ml-auto"
                >
                    <ListFilter data-icon="inline-start" />
                    Filter
                </Button>
            </div>
        </form>
    );
}
