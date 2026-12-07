<?php

namespace App\Models\Admins;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * 角色权限关联表
 *
 * @property int $role_id
 * @property string $permission
 */
#[Fillable(['role_id', 'permission'])]
class RolePermission extends Model
{
    public $timestamps = false;

    public $incrementing = false;

    protected $table = 'admins_role_permission';

    /**
     * @return BelongsTo<Role, $this>
     */
    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class, 'role_id');
    }
}
