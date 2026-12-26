<?php

namespace App\Http\Requests\Kas;

use Illuminate\Foundation\Http\FormRequest;

class KasReviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'review_status' => 'required|in:APPROVE,REJECT,WAITING_INFO',
            'kas_note' => 'required|string|min:5',
            'evidence_photo' => 'nullable|image|max:10240',
        ];
    }

    public function messages(): array
    {
        return [
            'review_status.required' => 'Vui lòng chọn trạng thái đánh giá (APPROVE, REJECT, WAITING_INFO).',
            'kas_note.required' => 'Vui lòng nhập nội dung phản hồi / ghi chú của KAS.',
            'kas_note.min' => 'Nội dung phản hồi tối thiểu 5 ký tự.',
        ];
    }
}
