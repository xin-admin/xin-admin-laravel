<?php

namespace App\Models\System;

use App\Models\Admins\Admin;
use Database\Factories\System\NoticeFactory;
use Illuminate\Database\Eloquent\Attributes\Appends;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * 通知公告表（type：1通知 2公告；status：0正常 1关闭）
 *
 * @property int $id
 * @property string $title
 * @property int $type
 * @property string|null $content
 * @property int $status
 * @property int|null $creator_id
 * @property string|null $remark
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Admin|null $creator
 * @property-read string $creator_name
 */
#[Fillable(['title', 'type', 'content', 'status', 'creator_id', 'remark'])]
#[Appends(['creator_name'])]
class Notice extends Model
{
    /** @use HasFactory<NoticeFactory> */
    use HasFactory;

    public const TYPE_NOTICE = 1;

    public const TYPE_ANNOUNCEMENT = 2;

    public const STATUS_NORMAL = 0;

    public const STATUS_CLOSED = 1;

    protected $table = 'sys_notice';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => 'integer',
            'status' => 'integer',
            'creator_id' => 'integer',
        ];
    }

    /**
     * 创建人管理员
     *
     * @return BelongsTo<Admin, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'creator_id');
    }

    /**
     * 创建人显示名称
     *
     * @return Attribute<string, never>
     */
    protected function creatorName(): Attribute
    {
        return Attribute::get(function (): string {
            if (! $this->relationLoaded('creator') || $this->creator === null) {
                return '系统';
            }

            return $this->creator->nickname ?: $this->creator->username;
        });
    }
}
