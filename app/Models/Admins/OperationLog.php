<?php

namespace App\Models\Admins;

use Database\Factories\Admins\OperationLogFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * 后台管理员操作日志表（status：1成功 0失败）
 *
 * @property int $id
 * @property int $admin_id
 * @property string $username
 * @property string $nickname
 * @property string $module
 * @property string $action
 * @property string $method
 * @property string $route_name
 * @property string $path
 * @property string $ip
 * @property string $location
 * @property string $browser
 * @property string $os
 * @property string $user_agent
 * @property array<string, mixed>|null $request_params
 * @property int $response_code
 * @property int $status
 * @property string|null $error_message
 * @property int $duration_ms
 * @property Carbon $operated_at
 * @property-read Admin|null $admin
 */
#[Fillable([
    'admin_id',
    'username',
    'nickname',
    'module',
    'action',
    'method',
    'route_name',
    'path',
    'ip',
    'location',
    'browser',
    'os',
    'user_agent',
    'request_params',
    'response_code',
    'status',
    'error_message',
    'duration_ms',
    'operated_at',
])]
#[UseFactory(OperationLogFactory::class)]
class OperationLog extends Model
{
    /** @use HasFactory<OperationLogFactory> */
    use HasFactory;

    public const STATUS_FAILED = 0;

    public const STATUS_SUCCESS = 1;

    /**
     * Indicates if the model should be timestamped.
     *
     * @var bool
     */
    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'admins_operation_log';

    /**
     * 操作所属管理员
     *
     * @return BelongsTo<Admin, $this>
     */
    public function admin(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'admin_id');
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'admin_id' => 'integer',
            'request_params' => 'array',
            'response_code' => 'integer',
            'status' => 'integer',
            'duration_ms' => 'integer',
            'operated_at' => 'datetime',
        ];
    }
}
