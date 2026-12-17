<?php

namespace App\Actions\AuditableEvents;

use App\Models\AuditableEvents;

class AddAuditableEvent
{
    /**
     * Record that something happened to a patient, and which user did it.
     * The caller passes in the signed-in user's id, e.g. `$request->user()->id`,
     * so the action also works outside a web request.
     */
    public function handle(string $type, int $patientId, int $userId): AuditableEvents
    {
        return AuditableEvents::query()->create([
            'type' => $type,
            'patient_id' => $patientId,
            'user_id' => $userId,
        ]);
    }
}
