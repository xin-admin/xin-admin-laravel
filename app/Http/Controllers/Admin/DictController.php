<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\AppliesTableQuery;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\DictRequest;
use App\Models\System\Dict;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DictController extends Controller
{
    use AppliesTableQuery;

    /**
     * 字典分页列表
     */
    public function index(Request $request): JsonResponse
    {
        $query = Dict::query()->orderBy('sort')->orderBy('id');

        $this->applyTableQuery(
            $request,
            $query,
            searchFields: ['status' => '='],
            quickSearchFields: ['name', 'code', 'describe'],
        );

        return $this->paginateTable($request, $query);
    }

    /**
     * 新增字典
     */
    public function store(DictRequest $request): JsonResponse
    {
        $dict = Dict::query()->create($request->validated());

        return response()->json([
            'message' => '创建成功',
            'data' => $dict,
        ], 201);
    }

    /**
     * 更新字典
     */
    public function update(DictRequest $request, int $dict): JsonResponse
    {
        $model = Dict::query()->findOrFail($dict);
        $model->update($request->validated());

        return response()->json([
            'message' => '更新成功',
            'data' => $model->refresh(),
        ]);
    }

    /**
     * 删除字典
     */
    public function destroy(int $dict): JsonResponse
    {
        $model = Dict::query()->findOrFail($dict);

        if ($model->dictItems()->exists()) {
            return response()->json([
                'message' => '该字典下存在字典项，无法删除',
            ], 422);
        }

        $model->delete();

        return response()->json([
            'message' => '删除成功',
        ]);
    }

    /**
     * 获取所有启用状态字典及其字典项（公开接口）
     */
    public function all(): JsonResponse
    {
        return response()->json([
            'data' => Dict::getAllWithItems(),
        ]);
    }
}
