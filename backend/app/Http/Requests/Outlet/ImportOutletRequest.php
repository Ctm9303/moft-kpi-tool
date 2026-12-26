<?php

namespace App\Http\Requests\Outlet;

use Illuminate\Foundation\Http\FormRequest;

class ImportOutletRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'file' => 'required|file|mimes:xlsx,xls,csv|max:20480', // Tối đa 20MB
            'month_year' => 'required|integer|digits:6', // Ví dụ: 202608
        ];
    }

    public function messages(): array
    {
        return [
            'file.required' => 'Vui lòng chọn file Excel danh sách cửa hàng để tải lên.',
            'file.mimes' => 'Định dạng file phải là Excel (.xlsx, .xls) hoặc .csv.',
            'file.max' => 'Dung lượng file không được vượt quá 20MB.',
            'month_year.required' => 'Vui lòng chọn tháng/năm áp dụng (Định dạng YYYYMM).',
            'month_year.digits' => 'Kỳ tháng/năm phải gồm đúng 6 chữ số (Ví dụ: 202608).',
        ];
    }
}
