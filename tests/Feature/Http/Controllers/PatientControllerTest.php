<?php

use App\Models\Address;
use App\Models\Patient;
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

        $patient = Patient::sole();

        expect($patient)
            ->first_name->toBe('Ada')
            ->last_name->toBe('Lovelace')
            ->status->toBe('onboarding');

        $address = $patient->addresses()->sole();

        expect($address->only(['type', 'line1', 'line2', 'city', 'state', 'postal_code', 'country']))
            ->toBe([
                'type' => 'home',
                'line1' => '12 St James Square',
                'line2' => null,
                'city' => 'Springfield',
                'state' => 'IL',
                'postal_code' => '62701',
                'country' => 'United States',
            ]);

        $this->assertDatabaseHas('address_patient', [
            'address_id' => $address->id,
            'patient_id' => $patient->id,
        ]);
    });

    test('a patient created without a status is saved as an inquiry', function () {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('patients.store'), $this->payload)
            ->assertCreated()
            ->assertJsonPath('data.status', 'inquiry');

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
        $this->assertDatabaseCount('addresses', 0);
        $this->assertDatabaseCount('address_patient', 0);
    });
});

describe('update', function () {
    beforeEach(function () {
        $this->patient = Patient::factory()->create(['status' => 'inquiry']);
        $this->address = Address::factory()->create(['city' => 'Springfield']);
        $this->patient->addresses()->attach($this->address);

        $this->payload = [
            'first_name' => 'Ada',
            'middle_name' => null,
            'last_name' => 'Lovelace',
            'date_of_birth' => '1990-12-10',
            'status' => 'active',
            'addresses' => [
                [
                    'id' => $this->address->id,
                    'type' => 'home',
                    'line1' => '12 St James Square',
                    'line2' => null,
                    'city' => 'Shelbyville',
                    'state' => 'IL',
                    'postal_code' => '62565',
                    'country' => 'United States',
                ],
            ],
        ];
    });

    test('a guest receives 401', function () {
        $this->putJson(route('api.patients.update', $this->patient), $this->payload)
            ->assertUnauthorized();

        expect($this->patient->fresh()->status)->toBe('inquiry');
    });

    test('a signed-in user saves the patient and their address', function () {
        $this->actingAs(User::factory()->create())
            ->putJson(route('api.patients.update', $this->patient), $this->payload)
            ->assertOk()
            ->assertJsonPath('data.last_name', 'Lovelace')
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.addresses.0.city', 'Shelbyville');

        expect($this->patient->fresh())
            ->first_name->toBe('Ada')
            ->last_name->toBe('Lovelace')
            ->status->toBe('active')
            ->and($this->address->fresh())
            ->city->toBe('Shelbyville')
            ->line1->toBe('12 St James Square');
    });

    test('an address linked only to another patient is rejected and left unchanged', function () {
        $otherAddress = Address::factory()->create(['city' => 'Capital City']);
        Patient::factory()->create()->addresses()->attach($otherAddress);
        $this->payload['addresses'][0]['id'] = $otherAddress->id;

        $this->actingAs(User::factory()->create())
            ->putJson(route('api.patients.update', $this->patient), $this->payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['addresses.0.id' => 'The selected address is invalid.']);

        expect($otherAddress->fresh()->city)->toBe('Capital City')
            ->and($this->patient->fresh()->status)->toBe('inquiry');
    });

    test('missing fields return 422 with readable patient and address errors', function () {
        $this->payload['last_name'] = '';
        $this->payload['addresses'][0]['city'] = '';

        $this->actingAs(User::factory()->create())
            ->putJson(route('api.patients.update', $this->patient), $this->payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'last_name' => 'The last name field is required.',
                'addresses.0.city' => 'The city field is required.',
            ]);

        expect($this->address->fresh()->city)->toBe('Springfield');
    });
});
