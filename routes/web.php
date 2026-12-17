<?php

use App\Http\Controllers\PatientController;
use App\Models\Patient;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    Route::get('patients/{patient}', fn (Patient $patient) => Inertia::render('patients/show', ['patientId' => $patient->id]))->name('patients.show');

    /*
     * JSON endpoints for the app's own frontend. They share the web session,
     * so they stay in web.php; /api and the api. names only separate them
     * from the pages.
     */
    Route::prefix('api')->name('api.')->group(function () {
        Route::get('patients', [PatientController::class, 'index'])->name('patients.index');
        Route::post('patients', [PatientController::class, 'store'])->name('patients.store');
        Route::get('patients/{patient}', [PatientController::class, 'show'])->name('patients.show');
        Route::put('patients/{patient}', [PatientController::class, 'update'])->name('patients.update');
    });
});

require __DIR__.'/settings.php';
