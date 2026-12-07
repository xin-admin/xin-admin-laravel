<?php

namespace App\Models\Admins;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * 系统用户登录日志表（status：0成功 1失败）
 *
 * @property int $id
 * @property string $username
 * @property int $user_id
 * @property string $ipaddr
 * @property string $login_location
 * @property string $browser
 * @property string $os
 * @property string $status
 * @property string $msg
 * @property Carbon $login_time
 */
#[Fillable(['username', 'user_id', 'ipaddr', 'login_location', 'browser', 'os', 'status', 'msg', 'login_time'])]
class LoginRecord extends Model
{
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
    protected $table = 'admins_login_record';

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'login_time' => 'datetime',
        ];
    }

    /**
     * 日志所属用户
     *
     * @return BelongsTo
     */
    public function admin(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'user_id');
    }
}
