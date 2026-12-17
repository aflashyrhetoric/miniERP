<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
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

    /**
     * Page sizes the patient list accepts, and the one it uses by default.
     *
     * @var list<int>
     */
    public const PER_PAGE_OPTIONS = [10, 25, 50, 100];

    public const DEFAULT_PER_PAGE = 25;

    /**
     * Columns the patient list can be sorted by.
     *
     * @var list<string>
     */
    public const SORTABLE_COLUMNS = [
        'id',
        'first_name',
        'middle_name',
        'last_name',
        'date_of_birth',
        'created_at',
        'updated_at',
    ];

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

    /**
     * Patients whose name matches every word of the search, in any of the
     * name fields, so "ada love" finds Ada Lovelace. Blank searches match
     * everyone.
     *
     * @param  Builder<Patient>  $query
     */
    #[Scope]
    protected function search(Builder $query, ?string $term): void
    {
        $words = preg_split('/\s+/', trim((string) $term), -1, PREG_SPLIT_NO_EMPTY);

        foreach ($words as $word) {
            $query->whereAny(['first_name', 'middle_name', 'last_name'], 'like', "%{$word}%");
        }
    }

    /**
     * Patients with any of the given statuses. An empty list matches everyone.
     *
     * @param  Builder<Patient>  $query
     * @param  list<string>  $statuses
     */
    #[Scope]
    protected function withStatuses(Builder $query, array $statuses): void
    {
        if ($statuses !== []) {
            $query->whereIn('status', $statuses);
        }
    }

    // Add relationship to Address model, many-to-many
    public function addresses(): BelongsToMany
    {
        return $this->belongsToMany(Address::class)->withTimestamps();
    }
}
