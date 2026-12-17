<?php

namespace App\Http\Requests;

use App\Models\Patient;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePatientRequest extends FormRequest
{
    /**
     * Get the validation rules for saving a patient's details and their
     * existing addresses from the patient overview form.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Patient $patient */
        $patient = $this->route('patient');

        return [
            'first_name' => ['required', 'string', 'max:255'],
            'middle_name' => ['nullable', 'string', 'max:255'],
            'last_name' => ['required', 'string', 'max:255'],
            'date_of_birth' => ['required', 'date', 'before_or_equal:today'],
            'status' => ['required', 'string', Rule::in(Patient::STATUSES)],

            'addresses' => ['present', 'array'],
            'addresses.*.id' => [
                'required',
                'integer',
                'distinct',
                Rule::exists('address_patient', 'address_id')->where('patient_id', $patient->id),
            ],
            'addresses.*.type' => ['required', 'string', 'max:255'],
            'addresses.*.line1' => ['required', 'string', 'max:255'],
            'addresses.*.line2' => ['nullable', 'string', 'max:255'],
            'addresses.*.city' => ['required', 'string', 'max:255'],
            'addresses.*.state' => ['required', 'string', 'max:255'],
            'addresses.*.postal_code' => ['required', 'string', 'max:255'],
            'addresses.*.country' => ['required', 'string', 'max:255'],
        ];
    }

    /**
     * Get readable names for the nested address fields in error messages.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'addresses.*.id' => 'address',
            'addresses.*.type' => 'address type',
            'addresses.*.line1' => 'address line 1',
            'addresses.*.line2' => 'address line 2',
            'addresses.*.city' => 'city',
            'addresses.*.state' => 'state',
            'addresses.*.postal_code' => 'postal code',
            'addresses.*.country' => 'country',
        ];
    }

    public function authorize(): bool
    {
        return true;
    }
}
