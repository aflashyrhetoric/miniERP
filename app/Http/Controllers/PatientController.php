<?php

namespace App\Http\Controllers;

use App\Actions\AuditableEvents\AddAuditableEvent;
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
use Illuminate\Support\Facades\DB;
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
        ], attributes: [
            'per_page' => 'page size',
            'status.*' => 'status',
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

    /**
     * Create a patient and log that the signed-in user created them. Both
     * happen in one transaction, so a patient is never saved without its
     * audit entry, or the reverse.
     */
    public function store(StorePatientRequest $request, StorePatient $storePatient, AddAuditableEvent $addAuditableEvent): PatientResource
    {
        $this->authorize('create', Patient::class);

        $patient = DB::transaction(function () use ($request, $storePatient, $addAuditableEvent): Patient {
            $patient = $storePatient->handle($request->validated());

            $addAuditableEvent->handle('patient.created', $patient->id, $request->user()->id);

            return $patient;
        });

        return new PatientResource($patient);
    }

    /**
     * The patient with their addresses. Each fetch is logged as a view by
     * the signed-in user.
     */
    public function show(Request $request, Patient $patient, AddAuditableEvent $addAuditableEvent): PatientResource
    {
        $this->authorize('view', $patient);

        $addAuditableEvent->handle('patient.viewed', $patient->id, $request->user()->id);

        return new PatientResource($patient->load('addresses'));
    }

    /**
     * Save changes to the patient and their addresses, and log that the
     * signed-in user updated them. Both happen in one transaction, so a save
     * is never left without its audit entry, or the reverse.
     */
    public function update(UpdatePatientRequest $request, Patient $patient, UpdatePatient $updatePatient, AddAuditableEvent $addAuditableEvent): PatientResource
    {
        $this->authorize('update', $patient);

        $patient = DB::transaction(function () use ($request, $patient, $updatePatient, $addAuditableEvent): Patient {
            $updatedPatient = $updatePatient->handle($patient, $request->validated());

            $addAuditableEvent->handle('patient.updated', $updatedPatient->id, $request->user()->id);

            return $updatedPatient;
        });

        return new PatientResource($patient);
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
