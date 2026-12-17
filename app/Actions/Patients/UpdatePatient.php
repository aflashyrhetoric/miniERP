<?php

namespace App\Actions\Patients;

use App\Models\Patient;
use Illuminate\Support\Facades\DB;

class UpdatePatient
{
    /**
     * Save a patient's details and their existing addresses together, so a
     * failure part-way through leaves nothing half-saved.
     *
     * Expects input already validated by UpdatePatientRequest, which ensures
     * every address id is linked to this patient. Addresses can be shared, so
     * an edit here also shows for any other patient at that address.
     *
     * @param  array{
     *     first_name: string,
     *     middle_name?: ?string,
     *     last_name: string,
     *     date_of_birth: string,
     *     status: string,
     *     addresses: list<array{
     *         id: int,
     *         type: string,
     *         line1: string,
     *         line2?: ?string,
     *         city: string,
     *         state: string,
     *         postal_code: string,
     *         country: string,
     *     }>,
     * }  $input
     */
    public function handle(Patient $patient, array $input): Patient
    {
        return DB::transaction(function () use ($patient, $input): Patient {
            $patient->update([
                'first_name' => $input['first_name'],
                'middle_name' => $input['middle_name'] ?? null,
                'last_name' => $input['last_name'],
                'date_of_birth' => $input['date_of_birth'],
                'status' => $input['status'],
            ]);

            $addresses = $patient->addresses()->get()->keyBy('id');

            foreach ($input['addresses'] as $addressInput) {
                $addresses[$addressInput['id']]->update([
                    'type' => $addressInput['type'],
                    'line1' => $addressInput['line1'],
                    'line2' => $addressInput['line2'] ?? null,
                    'city' => $addressInput['city'],
                    'state' => $addressInput['state'],
                    'postal_code' => $addressInput['postal_code'],
                    'country' => $addressInput['country'],
                ]);
            }

            return $patient->load('addresses');
        });
    }
}
