<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AuditableEvents extends Model
{
    protected $fillable = [
        'type',
        'patient_id',
        'user_id',
    ];

    public function patient()
    {
        return $this->belongsTo(Patient::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
