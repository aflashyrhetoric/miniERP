<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Patient extends Model
{
    use HasFactory;

    /**
     * The statuses a patient can have. New patients default to `inquiry` in the database.
     *
     * @var list<string>
     */
    public const STATUSES = ['inquiry', 'onboarding', 'active', 'churned'];

    protected $fillable = [
        'first_name',
        'middle_name',
        'last_name',
        'date_of_birth',
        'status',
    ];

    protected $casts = [
        'date_of_birth' => 'date',
    ];

    // Add relationship to Address model, many-to-many
    public function addresses(): BelongsToMany
    {
        return $this->belongsToMany(Address::class)->withTimestamps();
    }
}
