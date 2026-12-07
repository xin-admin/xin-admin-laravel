<?php

namespace App\Models\System;

use App\Enums\FileType;
use App\Models\Admins\Admin;
use Illuminate\Database\Eloquent\Attributes\Appends;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;

/**
 * 系统文件表
 *
 * @property int $id
 * @property int $group_id
 * @property int $channel
 * @property int $file_type
 * @property string $file_name
 * @property string $file_path
 * @property int $file_size
 * @property string $file_ext
 * @property int|null $uploader_id
 * @property Carbon|null $deleted_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read string $preview_url
 * @property-read string $file_url
 * @property-read FileGroup|null $group
 * @property-read Admin|null $uploader
 */
#[Fillable(['group_id', 'channel', 'file_type', 'file_name', 'file_path', 'file_size', 'file_ext', 'uploader_id'])]
#[Appends(['preview_url', 'file_url'])]
class SysFile extends Model
{
    use SoftDeletes;

    protected $table = 'sys_file';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'group_id' => 'integer',
            'channel' => 'integer',
            'file_type' => 'integer',
            'file_size' => 'integer',
            'uploader_id' => 'integer',
        ];
    }

    /**
     * 所属文件分组
     *
     * @return BelongsTo<FileGroup, $this>
     */
    public function group(): BelongsTo
    {
        return $this->belongsTo(FileGroup::class, 'group_id');
    }

    /**
     * 上传者
     *
     * @return BelongsTo<Admin, $this>
     */
    public function uploader(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'uploader_id');
    }

    /**
     * 预览地址
     *
     * @return Attribute<string, never>
     */
    protected function previewUrl(): Attribute
    {
        return Attribute::make(
            get: function (): string {
                $fileType = FileType::tryFrom((int) $this->file_type) ?? FileType::Annex;

                if ($fileType === FileType::Image) {
                    return $this->resolveStorageUrl();
                }

                return rtrim((string) config('app.url'), '/').'/'.$fileType->previewPath();
            },
        );
    }

    /**
     * 文件访问地址
     *
     * @return Attribute<string, never>
     */
    protected function fileUrl(): Attribute
    {
        return Attribute::make(
            get: fn (): string => $this->resolveStorageUrl(),
        );
    }

    /**
     * 通过 Laravel 默认存储驱动解析文件访问地址
     */
    protected function resolveStorageUrl(): string
    {
        if (Storage::providesTemporaryUrls()) {
            return Storage::temporaryUrl($this->file_path, now()->addMinutes(30));
        }

        return Storage::url($this->file_path);
    }
}
