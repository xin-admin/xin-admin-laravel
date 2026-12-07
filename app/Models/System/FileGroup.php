<?php

namespace App\Models\System;

use Illuminate\Database\Eloquent\Attributes\Appends;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * 系统文件分组表
 *
 * @property int $id
 * @property int $parent_id
 * @property string $name
 * @property int $sort
 * @property string|null $describe
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read int $count_files
 */
#[Fillable(['parent_id', 'name', 'sort', 'describe'])]
#[Appends(['count_files'])]
class FileGroup extends Model
{
    protected $table = 'sys_file_group';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'parent_id' => 'integer',
            'sort' => 'integer',
        ];
    }

    /**
     * 父级分组
     *
     * @return BelongsTo<self, $this>
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    /**
     * 子级分组
     *
     * @return HasMany<self, $this>
     */
    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    /**
     * 分组下的文件
     *
     * @return HasMany<SysFile, $this>
     */
    public function files(): HasMany
    {
        return $this->hasMany(SysFile::class, 'group_id');
    }

    /**
     * 分组下的文件数量
     *
     * @return Attribute<int, never>
     */
    protected function countFiles(): Attribute
    {
        return Attribute::make(
            get: function (): int {
                if (array_key_exists('files_count', $this->attributes)) {
                    return (int) $this->attributes['files_count'];
                }

                return $this->files()->count();
            },
        );
    }
}
