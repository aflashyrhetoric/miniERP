<?php

namespace Database\Factories;

use App\Models\Address;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Carbon;

/**
 * @extends Factory<Address>
 */
class AddressFactory extends Factory
{
    protected $model = Address::class;

    /**
     * Define the model's default state: a US address, matching the
     * state abbreviations and ZIP codes Faker generates.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'type' => $this->faker->randomElement(['home', 'mailing']),
            'line1' => $this->faker->buildingNumber().' '.$this->faker->streetName(),
            'line2' => $this->faker->optional(0.3)->secondaryAddress(),
            'city' => $this->faker->city(),
            'state' => $this->faker->stateAbbr(),
            'postal_code' => $this->faker->postcode(),
            'country' => 'United States',
            'created_at' => Carbon::now(),
            'updated_at' => Carbon::now(),
        ];
    }
}
