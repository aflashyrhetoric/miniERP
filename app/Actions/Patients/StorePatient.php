<?php

// A file using the 'Actions' pattern to store a patient. Should use the StorePatientRequest for validation and authorization and save both a patient and their primary address

use App\Http\Requests\StorePatientRequest;
use App\Models\Patient;

function storePatient(StorePatientRequest $request): Patient
{
    // Validate and authorize the request
    $validated = $request->validated();

    // Create the patient
    $patient = Patient::create([
        'first_name' => $validated['first_name'],
        'middle_name' => $validated['middle_name'] ?? null,
        'last_name' => $validated['last_name'],
        'date_of_birth' => $validated['date_of_birth'],
        'status' => $validated['status'] ?? 'inquiry',
    ]);

    // Create the primary address for the patient
    $patient->addresses()->create([
        'type' => $validated['address']['type'],
        'line1' => $validated['address']['line1'],
        'line2' => $validated['address']['line2'] ?? null,
        'city' => $validated['address']['city'],
        'state' => $validated['address']['state'],
        'postal_code' => $validated['address']['postal_code'],
        'country' => $validated['address']['country'],
    ]);

    return $patient;
}
