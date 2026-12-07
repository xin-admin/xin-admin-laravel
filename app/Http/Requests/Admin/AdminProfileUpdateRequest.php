<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AdminProfileUpdateRequest extends FormRequest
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
        $adminId = $this->user('admin')?->id;

        return [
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
        ];
    }
}
