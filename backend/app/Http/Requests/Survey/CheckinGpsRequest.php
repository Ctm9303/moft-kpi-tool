<?php

namespace App\Http\Requests\Survey;

use Illuminate\Foundation\Http\FormRequest;

class CheckinGpsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'outlet_id' => 'required|string|exists:outlets,id',
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
            'plan_id' => 'nullable|integer|exists:tovisit_plans,id',
        ];
    }

    public function messages(): array
    {
        return [
            'outlet_id.required' => 'Vui lòng chọn cửa hàng cần check-in.',
            'outlet_id.exists' => 'Cửa hàng không tồn tại trên hệ thống.',
            'latitude.required' => 'Thiếu tọa độ vĩ độ (Latitude) của thiết bị.',
            'longitude.required' => 'Thiếu tọa độ kinh độ (Longitude) của thiết bị.',
        ];
    }
}
