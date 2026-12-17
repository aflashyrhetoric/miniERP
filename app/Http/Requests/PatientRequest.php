<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PatientRequest extends FormRequest
{
    public function rules()
    {
        return [
            'first_name' => ['required'],
            'middle_name' => ['nullable'],
            'last_name' => ['required'],
            'date_of_birth' => ['required', 'date'],
            'status' => ['required'],
        ];
    }

    public function authorize()
    {
        return true;
    }
}
