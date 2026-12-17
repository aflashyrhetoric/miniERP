<?php

namespace App\Actions\Patients;

use App\Models\Patient;
use Illuminate\Support\Facades\DB;

class StorePatient
{
    /**
     * Create a patient and their primary address together, so a failure
     * can never leave a patient without an address.
     *
     * Expects input already validated by StorePatientRequest.
     *
     * @param  array{
     *     first_name: string,
     *     middle_name?: ?string,
     *     last_name: string,
     *     date_of_birth: string,
     *     status?: string,
     *     address: array{
     *         type: string,
     *         line1: string,
     *         line2?: ?string,
     *         city: string,
     *         state: string,
     *         postal_code: string,
     *         country: string,
     *     },
     * }  $input
     */
    public function handle(array $input): Patient
    {
        return DB::transaction(function () use ($input): Patient {
            $patient = Patient::create([
                'first_name' => $input['first_name'],
                'middle_name' => $input['middle_name'] ?? null,
                'last_name' => $input['last_name'],
                'date_of_birth' => $input['date_of_birth'],
                'status' => $input['status'] ?? 'inquiry',
            ]);

            $patient->addresses()->create([
                'type' => $input['address']['type'],
                'line1' => $input['address']['line1'],
                'line2' => $input['address']['line2'] ?? null,
                'city' => $input['address']['city'],
                'state' => $input['address']['state'],
                'postal_code' => $input['address']['postal_code'],
                'country' => $input['address']['country'],
            ]);

            return $patient;
        });
    }
}
