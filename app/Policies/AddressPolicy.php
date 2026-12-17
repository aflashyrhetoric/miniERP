<?php

namespace App\Policies;

use App\Models\Address;
use App\Models\User;
use Illuminate\Auth\Access\HandlesAuthorization;

class AddressPolicy
{
    use HandlesAuthorization;

    public function viewAny(User $user)
    {

    }

    public function view(User $user, Address $address)
    {
    }

    public function create(User $user)
    {
    }

    public function update(User $user, Address $address)
    {
    }

    public function delete(User $user, Address $address)
    {
    }

    public function restore(User $user, Address $address)
    {
    }

    public function forceDelete(User $user, Address $address)
    {
    }
}
