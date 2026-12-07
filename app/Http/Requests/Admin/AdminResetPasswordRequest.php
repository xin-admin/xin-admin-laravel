<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class AdminResetPasswordRequest extends FormRequest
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
            'id' => ['required', 'integer', 'exists:admins,id'],
            'password' => ['required', 'string', 'min:6', 'max:20'],
            'rePassword' => ['required', 'string', 'same:password'],
        ];
    }
}
