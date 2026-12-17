<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Moves patients and addresses from one-to-many to many-to-many, so patients
 * can share an address (for example, a household). Existing links are copied
 * into the new table before `addresses.patient_id` is dropped.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('address_patient', function (Blueprint $table) {
            $table->id();
            $table->foreignId('address_id')->constrained()->cascadeOnDelete();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['address_id', 'patient_id']);
        });

        DB::table('address_patient')->insertUsing(
            ['address_id', 'patient_id', 'created_at', 'updated_at'],
            DB::table('addresses')->select('id', 'patient_id', 'created_at', 'updated_at'),
        );

        Schema::table('addresses', function (Blueprint $table) {
            $table->dropConstrainedForeignId('patient_id');
        });
    }

    /**
     * Restores `addresses.patient_id` from each address's earliest link. An
     * address shared by several patients keeps only that first patient, and an
     * address with no patient is kept with an empty `patient_id`.
     */
    public function down(): void
    {
        Schema::table('addresses', function (Blueprint $table) {
            $table->foreignId('patient_id')->nullable()->constrained()->cascadeOnDelete();
        });

        DB::table('addresses')->update([
            'patient_id' => DB::table('address_patient')
                ->select('patient_id')
                ->whereColumn('address_patient.address_id', 'addresses.id')
                ->orderBy('id')
                ->limit(1),
        ]);

        Schema::dropIfExists('address_patient');
    }
};
