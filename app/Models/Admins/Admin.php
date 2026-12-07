<?php

namespace App\Models\Admins;

use App\Enums\AdminPermission;
use App\Models\System\SysFile;
use Database\Factories\AdminFactory;
use Illuminate\Database\Eloquent\Attributes\Appends;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;

/**
 * 系统用户表
 *
 * @property int $id
 * @property string $username
 * @property string $password
 * @property string $nickname
 * @property int|null $avatar_id
 * @property int $sex
 * @property string|null $bio
 * @property string $mobile
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property int $dept_id
 * @property string $login_ip
 * @property Carbon|null $login_time
 * @property int $status
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 * @property-read list<int> $role_id
 * @property-read string $dept_name
 * @property-read string $avatar_url
 * @property-read Dept|null $dept
 * @property-read SysFile|null $avatar
 */
#[Fillable(['username', 'password', 'nickname', 'avatar_id', 'sex', 'bio', 'mobile', 'email', 'dept_id', 'login_ip', 'login_time', 'status'])]
#[Hidden(['password', 'remember_token', 'deleted_at', 'dept', 'avatar'])]
#[Appends(['role_id', 'dept_name', 'avatar_url'])]
#[UseFactory(AdminFactory::class)]
class Admin extends Authenticatable
{
    /** @use HasFactory<AdminFactory> */
    use HasFactory, Notifiable, SoftDeletes;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => 1,
        'dept_id' => 0,
        'sex' => 0,
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'avatar_id' => 'integer',
            'sex' => 'integer',
            'dept_id' => 'integer',
            'status' => 'integer',
            'email_verified_at' => 'datetime',
            'login_time' => 'datetime',
            'password' => 'hashed',
        ];
    }

    /**
     * 用户拥有的角色
     *
     * @return BelongsToMany<Role, $this>
     */
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'admins_user_role', 'user_id', 'role_id');
    }

    /**
     * 用户所属部门
     *
     * @return BelongsTo<Dept, $this>
     */
    public function dept(): BelongsTo
    {
        return $this->belongsTo(Dept::class, 'dept_id');
    }

    /**
     * 用户头像文件
     *
     * @return BelongsTo<SysFile, $this>
     */
    public function avatar(): BelongsTo
    {
        return $this->belongsTo(SysFile::class, 'avatar_id');
    }

    /**
     * 用户的登录日志
     *
     * @return HasMany<LoginRecord, $this>
     */
    public function loginRecords(): HasMany
    {
        return $this->hasMany(LoginRecord::class, 'user_id');
    }

    /**
     * 角色 ID 列表
     *
     * @return Attribute<list<int>, never>
     */
    protected function roleId(): Attribute
    {
        return Attribute::make(
            get: function (): array {
                if ($this->relationLoaded('roles')) {
                    return $this->roles->pluck('id')->map(static fn (mixed $id): int => (int) $id)->values()->all();
                }

                return $this->roles()->pluck('admins_role.id')->map(static fn (mixed $id): int => (int) $id)->values()->all();
            },
        );
    }

    /**
     * 部门名称
     *
     * @return Attribute<string, never>
     */
    protected function deptName(): Attribute
    {
        return Attribute::make(
            get: function (): string {
                if ($this->dept_id === 0) {
                    return '';
                }

                $dept = $this->relationLoaded('dept') ? $this->getRelation('dept') : $this->dept()->first();

                return $dept instanceof Dept ? $dept->name : '';
            },
        );
    }

    /**
     * 头像访问地址
     *
     * @return Attribute<string, never>
     */
    protected function avatarUrl(): Attribute
    {
        return Attribute::make(
            get: function (): string {
                if ($this->avatar_id === null || $this->avatar_id === 0) {
                    return '';
                }

                $avatar = $this->relationLoaded('avatar') ? $this->getRelation('avatar') : $this->avatar()->first();

                return $avatar instanceof SysFile ? $avatar->preview_url : '';
            },
        );
    }

    /**
     * 是否为超级管理员
     */
    public function isSuperAdmin(): bool
    {
        return $this->id === 1;
    }

    /**
     * 获取管理员拥有的所有权限标识列表
     *
     * @return list<string>
     */
    public function access(): array
    {
        if ($this->isSuperAdmin()) {
            return AdminPermission::allValues();
        }

        $roles = $this->roles()
            ->where('status', 1)
            ->with('rolePermissions')
            ->get();

        $keys = [];

        foreach ($roles as $role) {
            foreach ($role->rolePermissions as $record) {
                $keys[$record->permission] = true;
            }
        }

        return array_keys($keys);
    }

    /**
     * 检查管理员是否具备指定权限
     */
    public function hasPermission(string|AdminPermission $permission): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        $key = $permission instanceof AdminPermission ? $permission->value : $permission;

        return in_array($key, $this->access(), true);
    }
}
