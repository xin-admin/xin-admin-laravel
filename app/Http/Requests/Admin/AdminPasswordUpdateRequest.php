<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class AdminPasswordUpdateRequest extends FormRequest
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
            'oldPassword' => ['required', 'string', 'min:6', 'max:20'],
            'newPassword' => ['required', 'string', 'min:6', 'max:20'],
            'rePassword' => ['required', 'string', 'same:newPassword'],
        ];
    }
}
