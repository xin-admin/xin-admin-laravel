<?php

namespace App\Http\Requests\Admin;

use App\Rules\SiteConfigTypeRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SiteConfigItemRequest extends FormRequest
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
        $groupId = $this->input('group_id');

        return [
            'title' => ['required', 'string', 'max:50'],
            'key' => [
                'required',
                'string',
                'min:2',
                'max:50',
                Rule::unique('sys_site_config_items', 'key')
                    ->where(static fn ($query) => $query->where('group_id', $groupId))
                    ->ignore($itemId),
            ],
            'group_id' => ['required', 'integer', 'exists:sys_site_config_group,id'],
            'type' => ['required', 'string', new SiteConfigTypeRule],
            'describe' => ['nullable', 'string', 'max:500'],
            'options' => ['nullable', 'string', 'max:500', 'regex:/^([^=\r\n]+=[^=\r\n]+(\r?\n[^=\r\n]+=[^=\r\n]+)*)?$/'],
            'props' => ['nullable', 'string', 'max:500', 'regex:/^([^=\r\n]+=[^=\r\n]+(\r?\n[^=\r\n]+=[^=\r\n]+)*)?$/'],
            'sort' => ['nullable', 'integer', 'min:0'],
            'values' => ['nullable', 'string'],
        ];
    }
}
