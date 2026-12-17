<?php

namespace App\Actions\Patients;

use App\Models\Address;
use App\Models\Patient;
use Illuminate\Support\Facades\DB;

class RemovePatientAddress
{
    /**
     * Unlink an address from a patient. The address itself is deleted only
     * when no other patient still uses it, so removing it from one member of
     * a household leaves it in place for the others.
     */
    public function handle(Patient $patient, Address $address): void
    {
        DB::transaction(function () use ($patient, $address): void {
            $patient->addresses()->detach($address);

            if ($address->patients()->doesntExist()) {
                $address->delete();
            }
        });
    }
}
