<?php

namespace App\Http\Requests\Survey;

use Illuminate\Foundation\Http\FormRequest;

class SubmitSurveyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'survey_status' => 'required|in:SUCCESS,REFUSED,REPAIRING,CLOSED_TEMPORARY,CLOSED_PERMANENT,NOT_FOUND',
            'face_match_score' => 'nullable|numeric|between:0,100',
            'nnd_available_skus' => 'nullable|integer|min:0',
            'total_planogram_facings' => 'nullable|integer|min:0',
            'fair_share_pct' => 'nullable|numeric|between:0,100',
            'notes' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'survey_status.required' => 'Vui lòng chọn tình trạng khảo sát điểm bán.',
            'survey_status.in' => 'Tình trạng khảo sát không nằm trong danh mục cho phép.',
        ];
    }
}
