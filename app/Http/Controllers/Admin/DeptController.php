<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\AppliesTableQuery;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\DeptRequest;
use App\Models\Admins\Admin;
use App\Models\Admins\Dept;
use App\Support\TreeBuilder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DeptController extends Controller
{
    use AppliesTableQuery;

    /**
     * 部门树形列表
     */
    public function index(): JsonResponse
    {
        $depts = Dept::query()
            ->orderByDesc('sort')
            ->orderBy('id')
            ->get()
            ->toArray();

        return response()->json([
            'data' => TreeBuilder::build($depts),
        ]);
    }

    /**
     * 新增部门
     */
    public function store(DeptRequest $request): JsonResponse
    {
        $dept = Dept::query()->create($request->validated());

        return response()->json([
            'message' => '创建成功',
            'data' => $dept,
        ], 201);
    }

    /**
     * 更新部门
     */
    public function update(DeptRequest $request, int $dept): JsonResponse
    {
        $model = Dept::query()->findOrFail($dept);
        $model->update($request->validated());

        return response()->json([
            'message' => '更新成功',
            'data' => $model->refresh(),
        ]);
    }

    /**
     * 批量删除部门
     */
    public function destroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer', 'exists:admins_dept,id'],
        ]);

        $hasChildren = Dept::query()
            ->whereIn('id', $validated['ids'])
            ->whereHas('children')
            ->exists();

        if ($hasChildren) {
            return response()->json([
                'message' => '存在下级部门的部门无法删除',
            ], 422);
        }

        Dept::query()->whereIn('id', $validated['ids'])->delete();

        return response()->json([
            'message' => '删除成功',
        ]);
    }

    /**
     * 获取指定部门下的管理员分页列表
     */
    public function users(Request $request, int $dept): JsonResponse
    {
        Dept::query()->findOrFail($dept);

        $query = Admin::query()
            ->where('dept_id', $dept)
            ->select(['id', 'username', 'nickname', 'email', 'mobile', 'status', 'dept_id', 'avatar_id']);

        return $this->paginateTable($request, $query);
    }
}
