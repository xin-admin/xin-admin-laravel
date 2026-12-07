<?php

namespace App\Models\Admins;

use App\Enums\AdminPermission;
use Illuminate\Database\Eloquent\Attributes\Appends;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * 系统用户角色表
 *
 * @property int $id
 * @property string $name
 * @property int $sort
 * @property string $description
 * @property int $status
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read int $count_user
 * @property-read list<string> $permissions
 */
#[Fillable(['name', 'sort', 'description', 'status'])]
#[Hidden(['rolePermissions'])]
#[Appends(['count_user', 'permissions'])]
class Role extends Model
{
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'admins_role';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'sort' => 'integer',
            'status' => 'integer',
        ];
    }

    /**
     * 角色下的用户
     *
     * @return BelongsToMany<Admin, $this>
     */
    public function admins(): BelongsToMany
    {
        return $this->belongsToMany(Admin::class, 'admins_user_role', 'role_id', 'user_id');
    }

    /**
     * 角色权限关联记录
     *
     * @return HasMany<RolePermission, $this>
     */
    public function rolePermissions(): HasMany
    {
        return $this->hasMany(RolePermission::class, 'role_id');
    }

    /**
     * 同步角色的权限标识集合
     *
     * @param  list<string>  $permissions
     */
    public function syncPermissions(array $permissions): void
    {
        $unique = array_values(array_unique($permissions));

        DB::transaction(function () use ($unique): void {
            $this->rolePermissions()->delete();

            if ($unique === []) {
                return;
            }

            $rows = array_map(
                fn (string $permission): array => [
                    'role_id' => $this->id,
                    'permission' => $permission,
                ],
                $unique,
            );

            RolePermission::query()->insert($rows);
        });
    }

    /**
     * 角色下的用户数量
     *
     * @return Attribute<int, never>
     */
    protected function countUser(): Attribute
    {
        return Attribute::make(
            get: function (): int {
                if (array_key_exists('admins_count', $this->attributes)) {
                    return (int) $this->attributes['admins_count'];
                }

                return $this->admins()->count();
            },
        );
    }

    /**
     * 角色拥有的权限标识列表
     *
     * @return Attribute<list<string>, never>
     */
    protected function permissions(): Attribute
    {
        return Attribute::make(
            get: function (): array {
                if ($this->id === 1) {
                    return AdminPermission::allValues();
                }

                if ($this->relationLoaded('rolePermissions')) {
                    return $this->rolePermissions
                        ->pluck('permission')
                        ->map(static fn (mixed $p): string => (string) $p)
                        ->values()
                        ->all();
                }

                return $this->rolePermissions()
                    ->pluck('permission')
                    ->map(static fn (mixed $p): string => (string) $p)
                    ->values()
                    ->all();
            },
        );
    }
}
