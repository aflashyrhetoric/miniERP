<?php

use App\Http\Controllers\PatientController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    Route::get('patients', [PatientController::class, 'index'])->name('patients.index');
    Route::post('patients', [PatientController::class, 'store'])->name('patients.store');
});

require __DIR__.'/settings.php';
