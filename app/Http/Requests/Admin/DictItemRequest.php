<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DictItemRequest extends FormRequest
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
        $itemId = $this->route('item');
        $dictId = $this->input('dict_id');

        return [
            'dict_id' => ['required', 'integer', 'exists:sys_dict,id'],
            'label' => ['required', 'string', 'max:100'],
            'value' => [
                'required',
                'string',
                'max:100',
                Rule::unique('sys_dict_item', 'value')
                    ->where(static fn ($query) => $query->where('dict_id', $dictId))
                    ->ignore($itemId),
            ],
            'color' => ['nullable', 'string', 'max:50'],
            'status' => ['required', 'integer', 'in:0,1'],
            'sort' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
