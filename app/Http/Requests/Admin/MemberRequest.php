<?php

namespace App\Http\Requests\Admin;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MemberRequest extends FormRequest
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
        $user = $this->route('user');
        $userId = $user instanceof User ? $user->id : $user;

        $rules = [
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique(User::class, 'email')->ignore($userId),
            ],
            'email_verified' => ['sometimes', 'boolean'],
        ];

        if (! $isUpdate) {
            $rules['password'] = ['required', 'string', 'min:6', 'max:50'];
            $rules['rePassword'] = ['required', 'string', 'same:password'];
        }

        return $rules;
    }
}
