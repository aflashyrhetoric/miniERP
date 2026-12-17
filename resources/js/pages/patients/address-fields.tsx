import { TextField } from '@/components/text-field';
import { FieldGroup, FieldLegend, FieldSet } from '@/components/ui/field';
import type { PatientAddressFormValues } from '@/pages/patients/patient-address';

type Props = {
    /** Prefix for the input ids, unique within the page. */
    idPrefix: string;
    values: PatientAddressFormValues;
    onChange: <TKey extends keyof PatientAddressFormValues>(
        key: TKey,
        value: PatientAddressFormValues[TKey],
    ) => void;
    errorFor?: (key: keyof PatientAddressFormValues) => string | undefined;
    /**
     * Names the group for screen readers, e.g. "Address 2 (mailing)". Needed
     * when several addresses share a page; omit it when the surrounding
     * dialog or section already names the address.
     */
    legend?: string;
    disabled?: boolean;
};

/**
 * The editable fields of one address. Line 2 is the only optional field,
 * matching the addresses table.
 */
export default function AddressFields({
    idPrefix,
    values,
    onChange,
    errorFor = () => undefined,
    legend,
    disabled = false,
}: Props) {
    return (
        <FieldSet disabled={disabled}>
            {legend ? <FieldLegend>{legend}</FieldLegend> : null}
            <FieldGroup>
                <TextField
                    id={`${idPrefix}-type`}
                    label="Address type"
                    description="For example, home or mailing."
                    required
                    value={values.type}
                    error={errorFor('type')}
                    onChange={(value) => onChange('type', value)}
                />
                <TextField
                    id={`${idPrefix}-line1`}
                    label="Address line 1"
                    required
                    value={values.line1}
                    error={errorFor('line1')}
                    onChange={(value) => onChange('line1', value)}
                />
                <TextField
                    id={`${idPrefix}-line2`}
                    label="Address line 2"
                    description="Optional. Apartment, suite, unit, etc."
                    value={values.line2 ?? ''}
                    error={errorFor('line2')}
                    onChange={(value) => onChange('line2', value || null)}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                    <TextField
                        id={`${idPrefix}-city`}
                        label="City"
                        required
                        value={values.city}
                        error={errorFor('city')}
                        onChange={(value) => onChange('city', value)}
                    />
                    <TextField
                        id={`${idPrefix}-state`}
                        label="State"
                        required
                        value={values.state}
                        error={errorFor('state')}
                        onChange={(value) => onChange('state', value)}
                    />
                    <TextField
                        id={`${idPrefix}-postal-code`}
                        label="Postal code"
                        required
                        value={values.postal_code}
                        error={errorFor('postal_code')}
                        onChange={(value) => onChange('postal_code', value)}
                    />
                    <TextField
                        id={`${idPrefix}-country`}
                        label="Country"
                        required
                        value={values.country}
                        error={errorFor('country')}
                        onChange={(value) => onChange('country', value)}
                    />
                </div>
            </FieldGroup>
        </FieldSet>
    );
}
