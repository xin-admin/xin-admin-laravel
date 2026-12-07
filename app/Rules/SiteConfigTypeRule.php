<?php

namespace App\Rules;

use App\Enums\SiteConfigType;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Translation\PotentiallyTranslatedString;

class SiteConfigTypeRule implements ValidationRule
{
    /**
     * Run the validation rule.
     *
     * @param  Closure(string, ?string=): PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || SiteConfigType::tryFrom($value) === null) {
            $fail('设置类型不存在！');
        }
    }
}
