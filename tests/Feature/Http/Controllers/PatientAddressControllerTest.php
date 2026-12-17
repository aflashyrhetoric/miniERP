<?php

use App\Models\Address;
use App\Models\Patient;
use App\Models\User;

describe('store', function () {
    beforeEach(function () {
        $this->patient = Patient::factory()->create();

        $this->payload = [
            'type' => 'mailing',
            'line1' => 'PO Box 42',
            'line2' => null,
            'city' => 'Springfield',
            'state' => 'IL',
            'postal_code' => '62701',
            'country' => 'United States',
        ];
    });

    test('a guest receives 401', function () {
        $this->postJson(route('api.patients.addresses.store', $this->patient), $this->payload)
            ->assertUnauthorized();

        $this->assertDatabaseCount('addresses', 0);
    });

    test('a signed-in user adds an address linked to the patient', function () {
        $response = $this->actingAs(User::factory()->create())
            ->postJson(route('api.patients.addresses.store', $this->patient), $this->payload)
            ->assertCreated()
            ->assertJsonPath('data.type', 'mailing')
            ->assertJsonPath('data.line1', 'PO Box 42');

        $address = Address::findOrFail($response->json('data.id'));

        expect($address->city)->toBe('Springfield');

        $this->assertDatabaseHas('address_patient', [
            'address_id' => $address->id,
            'patient_id' => $this->patient->id,
        ]);
    });

    test('a submission missing required fields returns 422 with readable errors', function () {
        $this->actingAs(User::factory()->create())
            ->postJson(route('api.patients.addresses.store', $this->patient), [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'type' => 'The address type field is required.',
                'line1' => 'The address line 1 field is required.',
                'city' => 'The city field is required.',
                'state' => 'The state field is required.',
                'postal_code' => 'The postal code field is required.',
                'country' => 'The country field is required.',
            ])
            ->assertJsonMissingValidationErrors(['line2']);

        $this->assertDatabaseCount('addresses', 0);
    });

    test('an unknown patient returns 404', function () {
        $this->actingAs(User::factory()->create())
            ->postJson(route('api.patients.addresses.store', 999), $this->payload)
            ->assertNotFound();
    });
});

describe('destroy', function () {
    beforeEach(function () {
        $this->patient = Patient::factory()->create();
        $this->address = Address::factory()->create();
        $this->patient->addresses()->attach($this->address);
    });

    test('a guest receives 401', function () {
        $this->deleteJson(route('api.patients.addresses.destroy', [$this->patient, $this->address]))
            ->assertUnauthorized();

        $this->assertModelExists($this->address);
    });

    test('an address no other patient uses is unlinked and deleted', function () {
        $this->actingAs(User::factory()->create())
            ->deleteJson(route('api.patients.addresses.destroy', [$this->patient, $this->address]))
            ->assertNoContent();

        $this->assertModelMissing($this->address);
        $this->assertDatabaseCount('address_patient', 0);
    });

    test('an address shared with another patient is only unlinked from this one', function () {
        $householdMember = Patient::factory()->create();
        $householdMember->addresses()->attach($this->address);

        $this->actingAs(User::factory()->create())
            ->deleteJson(route('api.patients.addresses.destroy', [$this->patient, $this->address]))
            ->assertNoContent();

        $this->assertModelExists($this->address);
        $this->assertDatabaseMissing('address_patient', [
            'address_id' => $this->address->id,
            'patient_id' => $this->patient->id,
        ]);
        $this->assertDatabaseHas('address_patient', [
            'address_id' => $this->address->id,
            'patient_id' => $householdMember->id,
        ]);
    });

    test("another patient's address returns 404 and is left alone", function () {
        $otherPatient = Patient::factory()->create();
        $otherAddress = Address::factory()->create();
        $otherPatient->addresses()->attach($otherAddress);

        $this->actingAs(User::factory()->create())
            ->deleteJson(route('api.patients.addresses.destroy', [$this->patient, $otherAddress]))
            ->assertNotFound();

        $this->assertModelExists($otherAddress);
        $this->assertDatabaseHas('address_patient', [
            'address_id' => $otherAddress->id,
            'patient_id' => $otherPatient->id,
        ]);
    });
});
