
/* *
The patient address response type should follow this laravel migration schema file

        Schema::create('addresses', function (Blueprint $table) {
            $table->id();
            $table->string('type');
            $table->string('line1');
            $table->string('line2')->nullable();
            $table->string('city');
            $table->string('state'); // Consider swap to use foreign key with STATES table or varchar(2)
            $table->string('postal_code');
            $table->string('country');
            $table->timestamps();
        });

Patients and addresses are many-to-many through the `address_patient` table,
so an address has no patient_id of its own.

 */

export type PatientAddressResponse = {
    id: number;
    type: string;
    line1: string;
    line2: string | null;
    city: string;
    state: string;
    postal_code: string;
    country: string;
    created_at: string;
    updated_at: string;
}

export type PatientAddressFormValues = {
    type: string;
    line1: string;
    line2: string | null;
    city: string;
    state: string;
    postal_code: string;
    country: string;
}

export type UpdatePatientAddressPayload = {
    type?: string;
    line1?: string;
    line2?: string | null;
    city?: string;
    state?: string;
    postal_code?: string;
    country?: string;
}
