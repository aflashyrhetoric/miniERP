<?php

namespace Database\Seeders;

use App\Models\Address;
use App\Models\Patient;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        Patient::factory()
            ->count(200)
            ->create()
            ->each(function (Patient $patient): void {
                $patient->addresses()->attach(
                    Address::factory()
                        ->count(fake()->numberBetween(1, 2))
                        ->sequence(['type' => 'home'], ['type' => 'mailing'])
                        ->create(),
                );
            });
    }
}
