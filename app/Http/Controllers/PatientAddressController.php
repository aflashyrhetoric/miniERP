<?php

namespace App\Http\Controllers;

use App\Actions\Patients\RemovePatientAddress;
use App\Http\Requests\StorePatientAddressRequest;
use App\Http\Resources\AddressResource;
use App\Models\Address;
use App\Models\Patient;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\Response;

class PatientAddressController extends Controller
{
    use AuthorizesRequests;

    /**
     * Create a new address and link it to the patient.
     */
    public function store(StorePatientAddressRequest $request, Patient $patient): AddressResource
    {
        $this->authorize('update', $patient);

        return new AddressResource($patient->addresses()->create($request->validated()));
    }

    /**
     * Remove an address from the patient. The route's scoped binding only
     * finds addresses linked to this patient, so any other address is a 404.
     */
    public function destroy(Patient $patient, Address $address, RemovePatientAddress $removePatientAddress): Response
    {
        $this->authorize('update', $patient);

        $removePatientAddress->handle($patient, $address);

        return response()->noContent();
    }
}
