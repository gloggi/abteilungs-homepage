<?php

use App\Support\HtmlSanitizer;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Bereinigt HTML, das vor der Einführung des SafeHtml-Casts gespeichert wurde.
     */
    public function up(): void
    {
        $columns = [
            'text_items' => ['body'],
            'questions' => ['answer'],
            'events' => ['description', 'take_with_you'],
            'camps' => ['description', 'custom_description'],
            'sections' => ['description'],
            'forms' => ['autoresponse_message'],
            'settings' => ['contact_in_footer'],
        ];

        foreach ($columns as $table => $fields) {
            if (! Schema::hasTable($table)) {
                continue;
            }
            $fields = array_values(array_filter($fields, fn ($field) => Schema::hasColumn($table, $field)));
            if ($fields === []) {
                continue;
            }

            DB::table($table)->select(['id', ...$fields])->orderBy('id')->chunkById(200, function ($rows) use ($table, $fields) {
                foreach ($rows as $row) {
                    $changes = [];
                    foreach ($fields as $field) {
                        $value = $row->{$field};
                        if (is_string($value) && $value !== '') {
                            $clean = HtmlSanitizer::clean($value);
                            if ($clean !== $value) {
                                $changes[$field] = $clean;
                            }
                        }
                    }
                    if ($changes) {
                        DB::table($table)->where('id', $row->id)->update($changes);
                    }
                }
            });
        }
    }

    public function down(): void
    {
        // Nicht umkehrbar.
    }
};
