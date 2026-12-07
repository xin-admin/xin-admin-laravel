<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class NoticeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:100'],
            'type' => ['required', 'integer', 'in:1,2'],
            'content' => ['nullable', 'string'],
            'status' => ['required', 'integer', 'in:0,1'],
            'remark' => ['nullable', 'string', 'max:255'],
        ];
    }
}
