<?php

namespace App\Actions\Patients;

use App\Models\Address;
use App\Models\Patient;
use Illuminate\Support\Facades\DB;

class DeletePatient
{
    /**
     * Permanently delete a patient. Their address links go with them, and so
     * does any address no other patient still uses; shared addresses stay
     * in place for the rest of the household.
     */
    public function handle(Patient $patient): void
    {
        DB::transaction(function () use ($patient): void {
            $addressIds = $patient->addresses()->pluck('addresses.id');

            $patient->addresses()->detach();
            $patient->delete();

            Address::query()
                ->whereKey($addressIds)
                ->whereDoesntHave('patients')
                ->delete();
        });
    }
}
