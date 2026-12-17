<?php

namespace App\Http\Requests;

use App\Models\Patient;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePatientRequest extends FormRequest
{
    /**
     * Get the validation rules for a new patient and their address.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        // TODO: Update the address field validation rules
        return [
            'first_name' => ['required', 'string', 'max:255'],
            'middle_name' => ['nullable', 'string', 'max:255'],
            'last_name' => ['required', 'string', 'max:255'],
            'date_of_birth' => ['required', 'date', 'before_or_equal:today'],
            'status' => ['sometimes', 'string', Rule::in(Patient::STATUSES)],

            'address' => ['required', 'array'],
            'address.type' => ['required', 'string', 'max:255'],
            'address.line1' => ['required', 'string', 'max:255'],
            'address.line2' => ['nullable', 'string', 'max:255'],
            'address.city' => ['required', 'string', 'max:255'],
            'address.state' => ['required', 'string', 'max:255'],
            'address.postal_code' => ['required', 'string', 'max:255'],
            'address.country' => ['required', 'string', 'max:255'],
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
            'address.type' => 'address type',
            'address.line1' => 'address line 1',
            'address.line2' => 'address line 2',
            'address.city' => 'city',
            'address.state' => 'state',
            'address.postal_code' => 'postal code',
            'address.country' => 'country',
        ];
    }

    public function authorize(): bool
    {
        return true;
    }
}
