<?php

namespace App\Http\Controllers;

use App\Actions\Patients\StorePatient;
use App\Actions\Patients\UpdatePatient;
use App\Http\Requests\StorePatientRequest;
use App\Http\Requests\UpdatePatientRequest;
use App\Http\Resources\PatientResource;
use App\Models\Patient;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;

class PatientController extends Controller
{
    use AuthorizesRequests;

    public function index()
    {
        $this->authorize('viewAny', Patient::class);

        $patients = Patient::all();

        return PatientResource::collection($patients);
    }

    public function store(StorePatientRequest $request, StorePatient $storePatient): PatientResource
    {
        $this->authorize('create', Patient::class);

        return new PatientResource($storePatient->handle($request->validated()));
    }

    public function show(Patient $patient): PatientResource
    {
        $this->authorize('view', $patient);

        return new PatientResource($patient->load('addresses'));
    }

    public function update(UpdatePatientRequest $request, Patient $patient, UpdatePatient $updatePatient): PatientResource
    {
        $this->authorize('update', $patient);

        return new PatientResource($updatePatient->handle($patient, $request->validated()));
    }

    public function destroy(Patient $patient)
    {
        $this->authorize('delete', $patient);

        $patient->delete();

        return response()->json();
    }
}
