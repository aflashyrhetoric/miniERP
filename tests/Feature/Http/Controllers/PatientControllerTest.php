<?php

use App\Models\User;

describe('store', function () {
    beforeEach(function () {
        $this->payload = [
            'first_name' => 'Ada',
            'middle_name' => null,
            'last_name' => 'Lovelace',
            'date_of_birth' => '1990-12-10',
            'address' => [
                'type' => 'home',
                'line1' => '12 St James Square',
                'line2' => null,
                'city' => 'Springfield',
                'state' => 'IL',
                'postal_code' => '62701',
                'country' => 'United States',
            ],
        ];
    });

    test('a guest receives 401', function () {
        $this->postJson(route('patients.store'), $this->payload)
            ->assertUnauthorized();

        $this->assertDatabaseCount('patients', 0);
    });

    test('a signed-in user creates a patient with the chosen status', function () {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('patients.store'), [...$this->payload, 'status' => 'onboarding'])
            ->assertCreated()
            ->assertJsonPath('data.first_name', 'Ada')
            ->assertJsonPath('data.last_name', 'Lovelace')
            ->assertJsonPath('data.status', 'onboarding');

        $this->assertDatabaseHas('patients', [
            'first_name' => 'Ada',
            'last_name' => 'Lovelace',
            'status' => 'onboarding',
        ]);
    });

    test('a patient created without a status is saved as an inquiry', function () {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('patients.store'), $this->payload)
            ->assertCreated();

        $this->assertDatabaseHas('patients', [
            'last_name' => 'Lovelace',
            'status' => 'inquiry',
        ]);
    });

    test('a submission without an address returns 422 with readable field errors', function () {
        $user = User::factory()->create();
        unset($this->payload['address']);

        $this->actingAs($user)
            ->postJson(route('patients.store'), $this->payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'address' => 'The address field is required.',
                'address.line1' => 'The address line 1 field is required.',
            ]);

        $this->assertDatabaseCount('patients', 0);
    });
});
