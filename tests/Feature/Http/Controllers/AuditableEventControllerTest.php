<?php

use App\Actions\AuditableEvents\AddAuditableEvent;
use App\Models\Patient;
use App\Models\User;

test('a guest receives 401', function () {
    $this->getJson(route('api.auditable-events.index'))
        ->assertUnauthorized();
});

test('a signed-in user gets the logged events', function () {
    $user = User::factory()->create();
    $patient = Patient::factory()->create();
    app(AddAuditableEvent::class)->handle('patient.viewed', $patient->id, $user->id);

    $this->actingAs($user)
        ->getJson(route('api.auditable-events.index'))
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonPath('0.type', 'patient.viewed')
        ->assertJsonPath('0.patient_id', $patient->id)
        ->assertJsonPath('0.user_id', $user->id);
});
