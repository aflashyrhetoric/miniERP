<?php

namespace App\Http\Controllers;

use App\Actions\Patients\DeletePatient;
use App\Actions\Patients\StorePatient;
use App\Actions\Patients\UpdatePatient;
use App\Http\Requests\StorePatientRequest;
use App\Http\Requests\UpdatePatientRequest;
use App\Http\Resources\PatientResource;
use App\Models\Patient;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class PatientController extends Controller
{
    use AuthorizesRequests;

    /**
     * One page of patients, optionally narrowed by a name search and by
     * status (any of those given), and sorted by a column. Without a sort, patients are alphabetical by last then
     * first name. The id tiebreak keeps every order stable, so a patient
     * never repeats or goes missing between pages.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $this->authorize('viewAny', Patient::class);

        $validated = $request->validate([
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', Rule::in(Patient::PER_PAGE_OPTIONS)],
            'search' => ['sometimes', 'nullable', 'string', 'max:255'],
            'status' => ['sometimes', 'array'],
            'status.*' => ['string', 'distinct', Rule::in(Patient::STATUSES)],
            'sort' => ['sometimes', 'string', Rule::in(Patient::SORTABLE_COLUMNS)],
            'direction' => ['sometimes', 'string', Rule::in(['asc', 'desc'])],
        ]);

        $query = Patient::query()
            ->search($validated['search'] ?? null)
            ->withStatuses($validated['status'] ?? []);

        if (isset($validated['sort'])) {
            $query->orderBy($validated['sort'], $validated['direction'] ?? 'asc');
        } else {
            $query->orderBy('last_name')->orderBy('first_name');
        }

        $patients = $query
            ->orderBy('id')
            ->paginate($validated['per_page'] ?? Patient::DEFAULT_PER_PAGE)
            ->withQueryString();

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

    /**
     * Permanently delete the patient, along with any address only they used.
     */
    public function destroy(Patient $patient, DeletePatient $deletePatient): Response
    {
        $this->authorize('delete', $patient);

        $deletePatient->handle($patient);

        return response()->noContent();
    }
}
