<?php

use App\Models\Patient;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected to the login page', function () {
    $patient = Patient::factory()->create();

    $response = $this->get(route('dashboard.patients.show', $patient));
    $response->assertRedirect(route('login'));
});

test('authenticated users can visit a patient page under the dashboard', function () {
    $user = User::factory()->create();
    $patient = Patient::factory()->create();
    $this->actingAs($user);

    $response = $this->get("/dashboard/patients/{$patient->id}");
    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('patients/show'));
});
