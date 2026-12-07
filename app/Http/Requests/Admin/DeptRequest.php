<?php

namespace App\Http\Requests\Admin;

use App\Models\Admins\Dept;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DeptRequest extends FormRequest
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
        $deptId = $this->route('dept');

        $rules = [
            'name' => [
                'required',
                'string',
                'max:100',
                Rule::unique('admins_dept', 'name')->ignore($deptId),
            ],
            'code' => [
                'required',
                'string',
                'max:100',
                Rule::unique('admins_dept', 'code')->ignore($deptId),
            ],
            'type' => ['required', 'integer', 'in:0,1,2'],
            'sort' => ['required', 'integer', 'min:0'],
            'phone' => ['nullable', 'string', 'max:20'],
            'email' => ['nullable', 'string', 'email', 'max:50'],
            'address' => ['nullable', 'string', 'max:255'],
            'remark' => ['nullable', 'string', 'max:255'],
            'status' => ['required', 'integer', 'in:0,1'],
        ];

        if (! $isUpdate) {
            $rules['parent_id'] = [
                'required',
                'integer',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if ((int) $value !== 0 && ! Dept::query()->whereKey($value)->exists()) {
                        $fail('上级部门不存在。');
                    }
                },
            ];
        }

        return $rules;
    }
}
