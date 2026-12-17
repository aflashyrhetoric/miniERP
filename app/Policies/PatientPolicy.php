<?php

namespace App\Policies;

use App\Models\Patient;
use App\Models\User;
use Illuminate\Auth\Access\HandlesAuthorization;

class PatientPolicy
{
    use HandlesAuthorization;

    public function viewAny(User $user)
    {

    }

    public function view(User $user, Patient $patient)
    {
    }

    public function create(User $user)
    {
    }

    public function update(User $user, Patient $patient)
    {
    }

    public function delete(User $user, Patient $patient)
    {
    }

    public function restore(User $user, Patient $patient)
    {
    }

    public function forceDelete(User $user, Patient $patient)
    {
    }
}
