<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RoleRequest extends FormRequest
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
        $roleId = $this->route('role');

        return [
            'name' => [
                'required',
                'string',
                'max:20',
                Rule::unique('admins_role', 'name')->ignore($roleId),
            ],
            'sort' => ['required', 'integer', 'min:0'],
            'description' => ['nullable', 'string', 'max:100'],
            'status' => ['required', 'integer', 'in:0,1'],
        ];
    }
}
