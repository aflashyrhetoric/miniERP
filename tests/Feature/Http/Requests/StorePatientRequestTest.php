<?php

use App\Http\Requests\StorePatientRequest;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Validator as ValidationValidator;

/**
 * Runs payloads through the request's rules and attribute names directly, so
 * the full matrix of valid and invalid values stays fast. PatientControllerTest
 * proves the store endpoint applies these rules.
 *
 * @param  array<string, mixed>  $payload
 */
function validateNewPatient(array $payload): ValidationValidator
{
    $request = new StorePatientRequest;

    return Validator::make($payload, $request->rules(), [], $request->attributes());
}

/**
 * @return array{first_name: string, middle_name: ?string, last_name: string, date_of_birth: string, address: array<string, ?string>}
 */
function newPatientPayload(): array
{
    return [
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
}

test('a patient with an address and no optional fields or status passes', function () {
    $validator = validateNewPatient(newPatientPayload());

    expect($validator->errors()->all())->toBe([]);
});

test('an empty submission reports every required patient and address field', function () {
    $errors = validateNewPatient([])->errors();

    expect($errors->first('first_name'))->toBe('The first name field is required.')
        ->and($errors->first('last_name'))->toBe('The last name field is required.')
        ->and($errors->first('date_of_birth'))->toBe('The date of birth field is required.')
        ->and($errors->first('address'))->toBe('The address field is required.')
        ->and($errors->first('address.type'))->toBe('The address type field is required.')
        ->and($errors->first('address.line1'))->toBe('The address line 1 field is required.')
        ->and($errors->first('address.city'))->toBe('The city field is required.')
        ->and($errors->first('address.state'))->toBe('The state field is required.')
        ->and($errors->first('address.postal_code'))->toBe('The postal code field is required.')
        ->and($errors->first('address.country'))->toBe('The country field is required.')
        ->and($errors->has('middle_name'))->toBeFalse()
        ->and($errors->has('address.line2'))->toBeFalse();
});

test('a date of birth in the future is rejected', function () {
    $payload = newPatientPayload();
    $payload['date_of_birth'] = now()->addDay()->toDateString();

    expect(validateNewPatient($payload)->errors()->first('date_of_birth'))
        ->toBe('The date of birth field must be a date before or equal to today.');
});

test('a date of birth that is not a date is rejected', function () {
    $payload = newPatientPayload();
    $payload['date_of_birth'] = 'not-a-date';

    expect(validateNewPatient($payload)->errors()->first('date_of_birth'))
        ->toBe('The date of birth field must be a valid date.');
});

test('each patient status is accepted', function (string $status) {
    $payload = newPatientPayload();
    $payload['status'] = $status;

    expect(validateNewPatient($payload)->errors()->all())->toBe([]);
})->with(['inquiry', 'onboarding', 'active', 'churned']);

test('a status outside the allowed list is rejected', function () {
    $payload = newPatientPayload();
    $payload['status'] = 'archived';

    expect(validateNewPatient($payload)->errors()->first('status'))
        ->toBe('The selected status is invalid.');
});

test('a value longer than its database column is rejected', function (string $field, string $message) {
    $payload = newPatientPayload();
    data_set($payload, $field, str_repeat('a', 256));

    expect(validateNewPatient($payload)->errors()->first($field))->toBe($message);
})->with([
    'first name' => ['first_name', 'The first name field must not be greater than 255 characters.'],
    'address line 1' => ['address.line1', 'The address line 1 field must not be greater than 255 characters.'],
]);
