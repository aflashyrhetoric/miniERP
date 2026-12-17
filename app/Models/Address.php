<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Address extends Model
{
    use HasFactory;

    protected $fillable = [
        'type',
        'line1',
        'line2',
        'city',
        'state',
        'postal_code',
        'country',
        'patient_id',
    ];

    // Establish many-to-many relationship with Patient
    public function patient(): BelongsToMany
    {
        return $this->belongsToMany(Patient::class);
    }
}
