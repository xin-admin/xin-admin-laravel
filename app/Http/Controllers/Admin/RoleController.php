<?php

namespace App\Http\Controllers\Admin;

use App\Enums\AdminPermission;
use App\Http\Controllers\Admin\Concerns\AppliesTableQuery;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RolePermissionsRequest;
use App\Http\Requests\Admin\RoleRequest;
use App\Models\Admins\Role;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RoleController extends Controller
{
    use AppliesTableQuery;

    /**
     * 角色分页列表
     */
    public function index(Request $request): JsonResponse
    {
        $query = Role::query()
            ->withCount('admins')
            ->with('rolePermissions');

        $this->applyTableQuery(
            $request,
            $query,
            searchFields: [
                'status' => '=',
                'name' => 'like',
            ],
            quickSearchFields: ['name', 'description'],
        );

        return $this->paginateTable($request, $query);
    }

    /**
     * 新增角色
     */
    public function store(RoleRequest $request): JsonResponse
    {
        $role = Role::query()->create($request->validated());

        return response()->json([
            'message' => '创建成功',
            'data' => $role,
        ], 201);
    }

    /**
     * 更新角色
     */
    public function update(RoleRequest $request, int $role): JsonResponse
    {
        $model = Role::query()->findOrFail($role);
        $model->update($request->validated());

        return response()->json([
            'message' => '更新成功',
            'data' => $model->refresh(),
        ]);
    }

    /**
     * 删除角色
     */
    public function destroy(int $role): JsonResponse
    {
        $model = Role::query()->withCount('admins')->findOrFail($role);

        if ($model->count_user > 0) {
            return response()->json([
                'message' => '该角色下存在用户，无法删除',
            ], 422);
        }

        $model->rolePermissions()->delete();
        $model->delete();

        return response()->json([
            'message' => '删除成功',
        ]);
    }

    /**
     * 获取角色下的管理员分页列表
     */
    public function users(Request $request, int $role): JsonResponse
    {
        $model = Role::query()->findOrFail($role);
        $pageSize = max(1, min(100, (int) $request->integer('pageSize', 15)));

        $paginator = $model->admins()
            ->select(['admins.id', 'admins.username', 'admins.nickname', 'admins.email', 'admins.mobile', 'admins.status', 'admins.dept_id', 'admins.avatar_id'])
            ->paginate($pageSize);

        return response()->json([
            'data' => array_values($paginator->items()),
            'total' => $paginator->total(),
            'pageSize' => $paginator->perPage(),
            'current' => $paginator->currentPage(),
        ]);
    }

    /**
     * 切换角色状态（0停用 <-> 1正常）
     */
    public function toggleStatus(int $role): JsonResponse
    {
        $model = Role::query()->findOrFail($role);
        $model->update([
            'status' => $model->status === 1 ? 0 : 1,
        ]);

        return response()->json([
            'message' => '状态更新成功',
            'data' => $model->refresh(),
        ]);
    }

    /**
     * 获取枚举定义的权限树
     */
    public function permissionTree(): JsonResponse
    {
        return response()->json([
            'data' => AdminPermission::tree(),
        ]);
    }

    /**
     * 为角色分配权限
     */
    public function setPermissions(RolePermissionsRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $roleId = (int) $validated['role_id'];

        if ($roleId === 1) {
            return response()->json([
                'message' => '超级管理员不能修改权限',
            ], 422);
        }

        $model = Role::query()->findOrFail($roleId);
        $model->syncPermissions($validated['permissions']);

        return response()->json([
            'message' => '权限分配成功',
        ]);
    }
}
