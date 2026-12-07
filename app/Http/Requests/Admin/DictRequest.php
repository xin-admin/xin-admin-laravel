<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DictRequest extends FormRequest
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
        $dictId = $this->route('dict');

        return [
            'name' => ['required', 'string', 'max:100'],
            'code' => [
                'required',
                'string',
                'max:100',
                Rule::unique('sys_dict', 'code')->ignore($dictId),
            ],
            'describe' => ['nullable', 'string', 'max:500'],
            'status' => ['required', 'integer', 'in:0,1'],
            'sort' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
