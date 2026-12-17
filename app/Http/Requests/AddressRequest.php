<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AddressRequest extends FormRequest
{
    public function rules()
    {
        return [
            'type' => ['required'],
            'line1' => ['required'],
            'line2' => ['nullable'],
            'city' => ['required'],
            'state' => ['required'],
            'postal_code' => ['required'],
            'country' => ['required'],
            'patient_id' => ['required', 'exists:patients'],
        ];
    }

    public function authorize()
    {
        return true;
    }
}
