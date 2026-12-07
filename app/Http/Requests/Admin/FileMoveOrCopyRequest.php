<?php

namespace App\Http\Requests\Admin;

use App\Models\System\FileGroup;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class FileMoveOrCopyRequest extends FormRequest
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
            'group_id' => [
                'required',
                'integer',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if ((int) $value !== 0 && ! FileGroup::query()->whereKey($value)->exists()) {
                        $fail('目标分组不存在。');
                    }
                },
            ],
            'ids' => [
                'required',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (is_numeric($value)) {
                        return;
                    }

                    if (! is_array($value) || $value === []) {
                        $fail('请选择需要操作的文件。');

                        return;
                    }

                    foreach ($value as $item) {
                        if (! is_numeric($item)) {
                            $fail('文件 ID 必须为数字。');

                            return;
                        }
                    }
                },
            ],
        ];
    }
}
