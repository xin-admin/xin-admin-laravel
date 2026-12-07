<?php

namespace App\Models\System;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * 系统字典表（status：0正常 1停用）
 *
 * @property int $id
 * @property string $name
 * @property string $code
 * @property string|null $describe
 * @property int $status
 * @property int $sort
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Collection<int, DictItem> $dictItems
 */
#[Fillable(['name', 'code', 'describe', 'status', 'sort'])]
class Dict extends Model
{
    protected $table = 'sys_dict';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => 'integer',
            'sort' => 'integer',
        ];
    }

    /**
     * 字典项列表
     *
     * @return HasMany<DictItem, $this>
     */
    public function dictItems(): HasMany
    {
        return $this->hasMany(DictItem::class, 'dict_id')
            ->orderBy('sort')
            ->orderBy('id');
    }

    /**
     * 获取所有启用状态字典及其启用字典项
     *
     * @return Collection<int, self>
     */
    public static function getAllWithItems(): Collection
    {
        return self::query()
            ->where('status', 0)
            ->orderBy('sort')
            ->orderBy('id')
            ->with(['dictItems' => function ($query): void {
                $query->where('status', 0)
                    ->orderBy('sort')
                    ->orderBy('id');
            }])
            ->get();
    }
}
