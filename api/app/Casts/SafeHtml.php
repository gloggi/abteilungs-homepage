<?php

namespace App\Casts;

use App\Support\HtmlSanitizer;
use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Database\Eloquent\Model;

/**
 * Bereinigt HTML beim Schreiben ins Model. So ist jeder Schreibpfad abgedeckt
 * (Controller, PageItemService, MiData-Sync), ohne dass jede Stelle daran denken muss.
 */
class SafeHtml implements CastsAttributes
{
    public function get(Model $model, string $key, mixed $value, array $attributes): mixed
    {
        return $value;
    }

    public function set(Model $model, string $key, mixed $value, array $attributes): mixed
    {
        return is_string($value) ? HtmlSanitizer::clean($value) : $value;
    }
}
