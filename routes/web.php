<?php

use App\Http\Controllers\AuditableEventController;
use App\Http\Controllers\PatientAddressController;
use App\Http\Controllers\PatientController;
use App\Models\Patient;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth'])->group(function () {
    /**
     * Pages
     */
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
    Route::get('patients/{patient}', fn (Patient $patient) => Inertia::render('patients/show', ['patientId' => $patient->id]))->name('patients.show');
    Route::get('auditable-events', fn () => Inertia::render('auditable-events/index', []))->name('auditable-events.index');

    /*
     * JSON endpoints for the app's own frontend. They share the web session,
     * so they stay in web.php; /api and the api. names only separate them
     * from the pages.
     */
    Route::prefix('api')->name('api.')->group(function () {

        /**
         * PATIENTS
         */
        Route::get('patients', [PatientController::class, 'index'])->name('patients.index');
        Route::post('patients', [PatientController::class, 'store'])->name('patients.store');
        Route::get('patients/{patient}', [PatientController::class, 'show'])->name('patients.show');
        Route::put('patients/{patient}', [PatientController::class, 'update'])->name('patients.update');
        Route::delete('patients/{patient}', [PatientController::class, 'destroy'])->name('patients.destroy');

        Route::post('patients/{patient}/addresses', [PatientAddressController::class, 'store'])->name('patients.addresses.store');
        Route::delete('patients/{patient}/addresses/{address}', [PatientAddressController::class, 'destroy'])
            ->scopeBindings()
            ->name('patients.addresses.destroy');

        /**
         * AUDITABLE EVENTS
         */
        Route::get('auditable-events', [AuditableEventController::class, 'index'])->name('auditable-events.index');

    });
});

require __DIR__.'/settings.php';
