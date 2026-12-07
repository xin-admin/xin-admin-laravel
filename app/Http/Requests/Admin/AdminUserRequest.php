<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AdminUserRequest extends FormRequest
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
        $adminId = $this->route('admin');

        $rules = [
            'username' => [
                'required',
                'string',
                'max:20',
                Rule::unique('admins', 'username')->ignore($adminId),
            ],
            'nickname' => ['required', 'string', 'max:20'],
            'sex' => ['required', 'integer', 'in:0,1'],
            'bio' => ['nullable', 'string', 'max:255'],
            'mobile' => ['required', 'string', 'max:20'],
            'email' => [
                'required',
                'string',
                'email',
                'max:50',
                Rule::unique('admins', 'email')->ignore($adminId),
            ],
            'dept_id' => ['required', 'integer', 'exists:admins_dept,id'],
            'role_id' => ['required', 'array'],
            'role_id.*' => ['integer', 'exists:admins_role,id'],
            'status' => ['required', 'integer', 'in:0,1'],
        ];

        if (! $isUpdate) {
            $rules['password'] = ['required', 'string', 'min:6', 'max:20'];
            $rules['rePassword'] = ['required', 'string', 'same:password'];
        }

        return $rules;
    }
}
