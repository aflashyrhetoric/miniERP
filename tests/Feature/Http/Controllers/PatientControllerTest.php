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
        $this->postJson(route('api.patients.store'), $this->payload)
            ->assertUnauthorized();

        $this->assertDatabaseCount('patients', 0);
    });

    test('a signed-in user creates a patient with the chosen status', function () {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('api.patients.store'), [...$this->payload, 'status' => 'onboarding'])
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

        $this->assertDatabaseHas('auditable_events', [
            'type' => 'patient.created',
            'patient_id' => $patient->id,
            'user_id' => $user->id,
        ]);
    });

    test('a patient created without a status is saved as an inquiry', function () {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('api.patients.store'), $this->payload)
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
            ->postJson(route('api.patients.store'), $this->payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'address' => 'The address field is required.',
                'address.line1' => 'The address line 1 field is required.',
            ]);

        $this->assertDatabaseCount('patients', 0);
        $this->assertDatabaseCount('addresses', 0);
        $this->assertDatabaseCount('address_patient', 0);
        $this->assertDatabaseCount('auditable_events', 0);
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

    test('a signed-in user saves the patient and their address, and the update is logged', function () {
        $user = User::factory()->create();

        $this->actingAs($user)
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

        $this->assertDatabaseHas('auditable_events', [
            'type' => 'patient.updated',
            'patient_id' => $this->patient->id,
            'user_id' => $user->id,
        ]);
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

        $this->assertDatabaseCount('auditable_events', 0);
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

        $this->assertDatabaseCount('auditable_events', 0);
    });
});

describe('index', function () {
    test('a guest receives 401', function () {
        $this->getJson(route('api.patients.index'))
            ->assertUnauthorized();
    });

    test('patients come back 25 to a page with pagination meta', function () {
        Patient::factory()->count(30)->create();

        $this->actingAs(User::factory()->create())
            ->getJson(route('api.patients.index'))
            ->assertOk()
            ->assertJsonCount(25, 'data')
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('meta.per_page', 25)
            ->assertJsonPath('meta.total', 30);
    });

    test('a chosen page size and page are used, and the next link keeps the size', function () {
        Patient::factory()->count(25)->create();

        $this->actingAs(User::factory()->create())
            ->getJson(route('api.patients.index', ['per_page' => 10, 'page' => 3]))
            ->assertOk()
            ->assertJsonCount(5, 'data')
            ->assertJsonPath('meta.from', 21)
            ->assertJsonPath('meta.to', 25)
            ->assertJsonPath('links.next', null)
            ->assertJsonPath('links.prev', route('api.patients.index', ['per_page' => 10, 'page' => 2]));
    });

    test('an unsupported page size returns 422', function () {
        $this->actingAs(User::factory()->create())
            ->getJson(route('api.patients.index', ['per_page' => 7]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page' => 'The selected page size is invalid.']);
    });

    test('patients are ordered by last name, then first name, then id by default', function () {
        Patient::factory()->sequence(
            ['first_name' => 'Zoe', 'last_name' => 'Adams'],
            ['first_name' => 'Ann', 'last_name' => 'Baker'],
            ['first_name' => 'Ann', 'last_name' => 'Adams'],
        )->count(3)->create();

        $response = $this->actingAs(User::factory()->create())
            ->getJson(route('api.patients.index'))
            ->assertOk();

        expect(collect($response->json('data'))->map(fn (array $patient) => "{$patient['first_name']} {$patient['last_name']}")->all())
            ->toBe(['Ann Adams', 'Zoe Adams', 'Ann Baker']);
    });

    test('a search matches patients whose names contain every word', function () {
        Patient::factory()->sequence(
            ['first_name' => 'Ada', 'middle_name' => null, 'last_name' => 'Lovelace'],
            ['first_name' => 'Ada', 'middle_name' => null, 'last_name' => 'Byron'],
            ['first_name' => 'Grace', 'middle_name' => 'Ada', 'last_name' => 'Lovelock'],
            ['first_name' => 'Alan', 'middle_name' => null, 'last_name' => 'Turing'],
        )->count(4)->create();

        $response = $this->actingAs(User::factory()->create())
            ->getJson(route('api.patients.index', ['search' => '  ada   love ']))
            ->assertOk();

        expect(collect($response->json('data'))->pluck('last_name')->all())
            ->toBe(['Lovelace', 'Lovelock']);
    });

    test('a chosen column sorts the patients in the chosen direction', function () {
        Patient::factory()->sequence(
            ['last_name' => 'Older', 'date_of_birth' => '1950-01-01'],
            ['last_name' => 'Youngest', 'date_of_birth' => '2010-01-01'],
            ['last_name' => 'Middle', 'date_of_birth' => '1980-01-01'],
        )->count(3)->create();

        $response = $this->actingAs(User::factory()->create())
            ->getJson(route('api.patients.index', ['sort' => 'date_of_birth', 'direction' => 'desc']))
            ->assertOk();

        expect(collect($response->json('data'))->pluck('last_name')->all())
            ->toBe(['Youngest', 'Middle', 'Older']);
    });

    test('an unknown sort column returns 422', function () {
        $this->actingAs(User::factory()->create())
            ->getJson(route('api.patients.index', ['sort' => 'password']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['sort' => 'The selected sort is invalid.']);
    });

    test('a status filter matches patients with any of the chosen statuses', function () {
        Patient::factory()->sequence(
            ['last_name' => 'Active', 'status' => 'active'],
            ['last_name' => 'Churned', 'status' => 'churned'],
            ['last_name' => 'Inquiry', 'status' => 'inquiry'],
            ['last_name' => 'Onboarding', 'status' => 'onboarding'],
        )->count(4)->create();

        $response = $this->actingAs(User::factory()->create())
            ->getJson(route('api.patients.index', ['status' => ['active', 'churned']]))
            ->assertOk();

        expect(collect($response->json('data'))->pluck('last_name')->all())
            ->toBe(['Active', 'Churned']);
    });

    test('the status filter and search narrow the results together', function () {
        Patient::factory()->sequence(
            ['first_name' => 'Ada', 'last_name' => 'Active', 'status' => 'active'],
            ['first_name' => 'Ada', 'last_name' => 'Churned', 'status' => 'churned'],
            ['first_name' => 'Bob', 'last_name' => 'Active', 'status' => 'active'],
        )->count(3)->create();

        $response = $this->actingAs(User::factory()->create())
            ->getJson(route('api.patients.index', ['search' => 'ada', 'status' => ['active']]))
            ->assertOk();

        expect(collect($response->json('data'))->map(fn (array $patient) => "{$patient['first_name']} {$patient['last_name']}")->all())
            ->toBe(['Ada Active']);
    });

    test('an unknown status returns 422', function () {
        $this->actingAs(User::factory()->create())
            ->getJson(route('api.patients.index', ['status' => ['archived']]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status.0' => 'The selected status is invalid.']);
    });
});

describe('show', function () {
    test('a guest receives 401 and no view is logged', function () {
        $patient = Patient::factory()->create();

        $this->getJson(route('api.patients.show', $patient))
            ->assertUnauthorized();

        $this->assertDatabaseCount('auditable_events', 0);
    });

    test('a signed-in user gets the patient with their addresses, and the view is logged', function () {
        $user = User::factory()->create();
        $patient = Patient::factory()->create(['last_name' => 'Lovelace']);
        $patient->addresses()->attach(Address::factory()->create(['line1' => '12 St James Square']));

        $this->actingAs($user)
            ->getJson(route('api.patients.show', $patient))
            ->assertOk()
            ->assertJsonPath('data.last_name', 'Lovelace')
            ->assertJsonPath('data.addresses.0.line1', '12 St James Square');

        $this->assertDatabaseHas('auditable_events', [
            'type' => 'patient.viewed',
            'patient_id' => $patient->id,
            'user_id' => $user->id,
        ]);
    });

    test('a missing patient returns 404 and no view is logged', function () {
        $this->actingAs(User::factory()->create())
            ->getJson(route('api.patients.show', 999))
            ->assertNotFound();

        $this->assertDatabaseCount('auditable_events', 0);
    });
});

describe('destroy', function () {
    test('a guest receives 401', function () {
        $patient = Patient::factory()->create();

        $this->deleteJson(route('api.patients.destroy', $patient))
            ->assertUnauthorized();

        $this->assertModelExists($patient);
    });

    test('the patient is deleted with their own addresses, and shared addresses stay', function () {
        $patient = Patient::factory()->create();
        $householdMember = Patient::factory()->create();
        $ownAddress = Address::factory()->create();
        $sharedAddress = Address::factory()->create();
        $patient->addresses()->attach([$ownAddress->id, $sharedAddress->id]);
        $householdMember->addresses()->attach($sharedAddress);

        $this->actingAs(User::factory()->create())
            ->deleteJson(route('api.patients.destroy', $patient))
            ->assertNoContent();

        $this->assertModelMissing($patient);
        $this->assertModelMissing($ownAddress);
        $this->assertModelExists($sharedAddress);
        $this->assertDatabaseMissing('address_patient', ['patient_id' => $patient->id]);
        $this->assertDatabaseHas('address_patient', [
            'address_id' => $sharedAddress->id,
            'patient_id' => $householdMember->id,
        ]);
    });

    test('a missing patient returns 404', function () {
        $this->actingAs(User::factory()->create())
            ->deleteJson(route('api.patients.destroy', 999))
            ->assertNotFound();
    });
});
