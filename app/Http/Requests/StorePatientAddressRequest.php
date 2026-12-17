<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StorePatientAddressRequest extends FormRequest
{
    /**
     * Get the validation rules for a new address on an existing patient.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'type' => ['required', 'string', 'max:255'],
            'line1' => ['required', 'string', 'max:255'],
            'line2' => ['nullable', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:255'],
            'state' => ['required', 'string', 'max:255'],
            'postal_code' => ['required', 'string', 'max:255'],
            'country' => ['required', 'string', 'max:255'],
        ];
    }

    /**
     * Get readable names for fields whose keys don't read naturally.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'type' => 'address type',
            'line1' => 'address line 1',
            'line2' => 'address line 2',
        ];
    }

    public function authorize(): bool
    {
        return true;
    }
}
