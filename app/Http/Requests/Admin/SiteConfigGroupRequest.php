<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SiteConfigGroupRequest extends FormRequest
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
        $groupId = $this->route('group');

        return [
            'key' => [
                'required',
                'string',
                'max:50',
                Rule::unique('sys_site_config_group', 'key')->ignore($groupId),
            ],
            'title' => ['required', 'string', 'max:50'],
            'remark' => ['nullable', 'string', 'max:255'],
        ];
    }
}
