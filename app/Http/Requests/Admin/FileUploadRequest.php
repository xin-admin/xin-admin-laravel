<?php

namespace App\Http\Requests\Admin;

use App\Models\System\FileGroup;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class FileUploadRequest extends FormRequest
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
            'file' => ['required', 'file'],
            'group_id' => [
                'nullable',
                'integer',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if ($value !== null && (int) $value !== 0 && ! FileGroup::query()->whereKey($value)->exists()) {
                        $fail('目标分组不存在。');
                    }
                },
            ],
        ];
    }
}
