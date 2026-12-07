<?php

namespace App\Http\Requests\Admin;

use App\Models\System\FileGroup;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class FileGroupRequest extends FormRequest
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
        $isUpdate = $this->isMethod('PUT') || $this->isMethod('PATCH');

        $rules = [
            'name' => ['required', 'string', 'max:50'],
            'describe' => ['nullable', 'string', 'max:500'],
            'sort' => ['nullable', 'integer', 'min:0'],
        ];

        if (! $isUpdate) {
            $rules['parent_id'] = [
                'required',
                'integer',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if ((int) $value !== 0 && ! FileGroup::query()->whereKey($value)->exists()) {
                        $fail('上级分组不存在。');
                    }
                },
            ];
        }

        return $rules;
    }
}
