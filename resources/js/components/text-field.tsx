import type { ReactNode } from 'react';
import {
    Field,
    FieldDescription,
    FieldError,
    FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';

/**
 * Joins the ids an element is described by, skipping any that aren't rendered.
 */
export function describedBy(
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
 * people's details, and the browser would otherwise suggest the staff
 * member's own.
 */
export function TextField({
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
