<?php

namespace App\Models\System;

use App\Enums\SiteConfigType;
use Illuminate\Database\Eloquent\Attributes\Appends;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * 站点配置项表
 *
 * @property int $id
 * @property string $key
 * @property string $title
 * @property string|null $describe
 * @property mixed $values
 * @property string $type
 * @property string|null $options
 * @property string|null $props
 * @property int $group_id
 * @property int $sort
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read string $options_json
 * @property-read string $props_json
 * @property-read SiteConfigGroup|null $group
 */
#[Fillable(['key', 'title', 'describe', 'values', 'type', 'options', 'props', 'group_id', 'sort'])]
#[Appends(['options_json', 'props_json'])]
class SiteConfigItem extends Model
{
    protected $table = 'sys_site_config_items';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'group_id' => 'integer',
            'sort' => 'integer',
        ];
    }

    /**
     * 所属分组
     *
     * @return BelongsTo<SiteConfigGroup, $this>
     */
    public function group(): BelongsTo
    {
        return $this->belongsTo(SiteConfigGroup::class, 'group_id');
    }

    /**
     * 按配置类型自动转换值
     *
     * @return Attribute<mixed, mixed>
     */
    protected function values(): Attribute
    {
        return Attribute::make(
            get: function (mixed $value): mixed {
                $type = SiteConfigType::tryFrom((string) $this->type);

                return $type !== null ? $type->castValue($value) : $value;
            },
        );
    }

    /**
     * 解析 options 字符串（每行 value=label）为 JSON 数组
     *
     * @return Attribute<string, never>
     */
    protected function optionsJson(): Attribute
    {
        return Attribute::make(
            get: function (): string {
                if (empty($this->options)) {
                    return '{}';
                }

                $lines = preg_split('/\r\n|\r|\n/', trim($this->options)) ?: [];
                $result = [];

                foreach ($lines as $line) {
                    $line = trim($line);

                    if ($line === '' || ! str_contains($line, '=')) {
                        continue;
                    }

                    [$optionValue, $label] = explode('=', $line, 2);
                    $result[] = [
                        'label' => trim($label),
                        'value' => trim($optionValue),
                    ];
                }

                return json_encode($result, JSON_UNESCAPED_UNICODE) ?: '{}';
            },
        );
    }

    /**
     * 解析 props 字符串（每行 key=value）为 JSON 对象
     *
     * @return Attribute<string, never>
     */
    protected function propsJson(): Attribute
    {
        return Attribute::make(
            get: function (): string {
                if (empty($this->props)) {
                    return '{}';
                }

                $lines = preg_split('/\r\n|\r|\n/', trim($this->props)) ?: [];
                $result = [];

                foreach ($lines as $line) {
                    $line = trim($line);

                    if ($line === '' || ! str_contains($line, '=')) {
                        continue;
                    }

                    [$propKey, $propValue] = explode('=', $line, 2);
                    $trimmedValue = trim($propValue);

                    if ($trimmedValue === 'true') {
                        $result[trim($propKey)] = true;
                    } elseif ($trimmedValue === 'false') {
                        $result[trim($propKey)] = false;
                    } else {
                        $result[trim($propKey)] = $trimmedValue;
                    }
                }

                return json_encode($result, JSON_UNESCAPED_UNICODE) ?: '{}';
            },
        );
    }
}
