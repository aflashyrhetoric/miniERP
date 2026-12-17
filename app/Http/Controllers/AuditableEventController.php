<?php

namespace App\Http\Controllers;

use App\Models\AuditableEvents;

class AuditableEventController extends Controller
{
    public function index()
    {
        return AuditableEvents::all();
    }
}
