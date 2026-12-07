<?php

namespace App\Models\System;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * 系统字典项表（status：0正常 1停用）
 *
 * @property int $id
 * @property int $dict_id
 * @property string $label
 * @property string $value
 * @property string $color
 * @property int $status
 * @property int $sort
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Dict|null $dict
 */
#[Fillable(['dict_id', 'label', 'value', 'color', 'status', 'sort'])]
class DictItem extends Model
{
    protected $table = 'sys_dict_item';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'dict_id' => 'integer',
            'status' => 'integer',
            'sort' => 'integer',
        ];
    }

    /**
     * 所属字典
     *
     * @return BelongsTo<Dict, $this>
     */
    public function dict(): BelongsTo
    {
        return $this->belongsTo(Dict::class, 'dict_id');
    }
}
