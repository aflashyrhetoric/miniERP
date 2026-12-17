<?php

use App\Models\Patient;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected to the login page', function () {
    $patient = Patient::factory()->create();

    $this->get(route('patients.show', $patient))
        ->assertRedirect(route('login'));
});

test('authenticated users can visit a patient page', function () {
    $patient = Patient::factory()->create();

    $this->actingAs(User::factory()->create())
        ->get(route('patients.show', $patient))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('patients/show')
            ->where('patientId', $patient->id));
});

test('a missing patient returns 404', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('patients.show', 999))
        ->assertNotFound();
});
