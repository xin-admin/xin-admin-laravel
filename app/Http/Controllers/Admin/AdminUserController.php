<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\AppliesTableQuery;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminResetPasswordRequest;
use App\Http\Requests\Admin\AdminUserRequest;
use App\Models\Admins\Admin;
use App\Models\Admins\Dept;
use App\Models\Admins\Role;
use App\Support\TreeBuilder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminUserController extends Controller
{
    use AppliesTableQuery;

    /**
     * 管理员列表
     */
    public function index(Request $request): JsonResponse
    {
        $query = Admin::query()->with(['dept', 'avatar', 'roles']);

        $this->applyTableQuery(
            $request,
            $query,
            searchFields: [
                'username' => 'like',
                'nickname' => 'like',
                'email' => 'like',
                'mobile' => 'like',
                'status' => '=',
            ],
            quickSearchFields: ['username', 'nickname', 'email', 'mobile'],
        );

        $deptId = $request->integer('dept_id');

        if ($deptId > 0) {
            $query->whereIn('dept_id', $this->collectDescendantDeptIds($deptId));
        }

        return $this->paginateTable($request, $query);
    }

    /**
     * 新增管理员
     */
    public function store(AdminUserRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $roleIds = $validated['role_id'];
        unset($validated['role_id'], $validated['rePassword']);

        $admin = Admin::query()->create($validated);
        $admin->roles()->sync($roleIds);

        return response()->json([
            'message' => '创建成功',
            'data' => $admin->load(['dept', 'avatar', 'roles']),
        ], 201);
    }

    /**
     * 更新管理员
     */
    public function update(AdminUserRequest $request, int $admin): JsonResponse
    {
        $model = Admin::query()->findOrFail($admin);
        $validated = $request->validated();
        $roleIds = $validated['role_id'];
        unset($validated['role_id']);

        $model->update($validated);
        $model->roles()->sync($roleIds);

        return response()->json([
            'message' => '更新成功',
            'data' => $model->refresh()->load(['dept', 'avatar', 'roles']),
        ]);
    }

    /**
     * 删除管理员（软删除）
     */
    public function destroy(int $admin): JsonResponse
    {
        if ($admin === 1) {
            return response()->json([
                'message' => '不能删除系统超级管理员！',
            ], 422);
        }

        $model = Admin::query()->findOrFail($admin);
        $model->roles()->detach();
        $model->delete();

        return response()->json([
            'message' => '删除成功',
        ]);
    }

    /**
     * 重置管理员密码
     */
    public function resetPassword(AdminResetPasswordRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $model = Admin::query()->findOrFail((int) $validated['id']);
        $model->update([
            'password' => $validated['password'],
        ]);

        return response()->json([
            'message' => '密码重置成功',
        ]);
    }

    /**
     * 获取启用角色下拉选项
     */
    public function roles(): JsonResponse
    {
        $roles = Role::query()
            ->where('status', 1)
            ->orderBy('sort')
            ->get(['id', 'name'])
            ->map(static fn (Role $role): array => [
                'role_id' => $role->id,
                'name' => $role->name,
            ])
            ->values();

        return response()->json([
            'data' => $roles,
        ]);
    }

    /**
     * 获取启用部门树形选项
     */
    public function depts(): JsonResponse
    {
        $depts = Dept::query()
            ->where('status', 0)
            ->orderBy('sort')
            ->get(['id', 'parent_id', 'name', 'type'])
            ->map(static fn (Dept $dept): array => [
                'dept_id' => $dept->id,
                'parent_id' => $dept->parent_id,
                'name' => $dept->name,
                'type' => $dept->type,
            ])
            ->all();

        $tree = TreeBuilder::build($depts, 0, 'dept_id', 'parent_id', 'children');

        return response()->json([
            'data' => $tree,
        ]);
    }

    /**
     * 收集指定部门及其全部下级部门 ID
     *
     * @return list<int>
     */
    protected function collectDescendantDeptIds(int $deptId): array
    {
        $allDepts = Dept::query()->get(['id', 'parent_id']);
        $childrenMap = [];

        foreach ($allDepts as $dept) {
            $childrenMap[(int) $dept->parent_id][] = (int) $dept->id;
        }

        $ids = [$deptId];
        $queue = [$deptId];
        $visited = [$deptId => true];

        while ($queue !== []) {
            $current = array_shift($queue);

            foreach ($childrenMap[$current] ?? [] as $childId) {
                if (isset($visited[$childId])) {
                    continue;
                }

                $visited[$childId] = true;
                $ids[] = $childId;
                $queue[] = $childId;
            }
        }

        return $ids;
    }
}
