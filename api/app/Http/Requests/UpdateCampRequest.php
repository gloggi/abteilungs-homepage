<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateCampRequest extends FormRequest
{
    public function rules()
    {
        return [
            'name' => 'sometimes|required|string|max:255',
            'custom_description' => 'nullable|string',
            'cost' => 'nullable|numeric|min:0|max:999999.99',
            'maximum_participants' => 'nullable|integer',
            'participant_count' => 'sometimes|required|integer',
            'location' => 'nullable|string|max:255',
            'application_opening_at' => 'nullable|date',
            'application_closing_at' => 'nullable|date',
            'application_conditions' => 'nullable|string',
            'canton' => 'nullable|string|max:255',
            'external_application_link' => 'sometimes|required|string|max:255',
            'start_date' => 'nullable|date',
            'start_time' => 'nullable|date_format:H:i',
            'finish_date' => 'nullable|date',
            'finish_time' => 'nullable|date_format:H:i',
            'files' => 'nullable|array',
            'groups' => 'nullable|array',
        ];
    }
}
