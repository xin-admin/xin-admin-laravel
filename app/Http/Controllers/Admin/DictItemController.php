<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\AppliesTableQuery;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\DictItemRequest;
use App\Models\System\DictItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DictItemController extends Controller
{
    use AppliesTableQuery;

    /**
     * 字典项分页列表
     */
    public function index(Request $request): JsonResponse
    {
        $query = DictItem::query()->orderBy('sort')->orderBy('id');

        $this->applyTableQuery(
            $request,
            $query,
            searchFields: [
                'dict_id' => '=',
                'status' => '=',
            ],
            quickSearchFields: ['label', 'value'],
        );

        return $this->paginateTable($request, $query);
    }

    /**
     * 新增字典项
     */
    public function store(DictItemRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $validated['color'] ??= 'default';
        $validated['sort'] ??= 0;

        $item = DictItem::query()->create($validated);

        return response()->json([
            'message' => '创建成功',
            'data' => $item,
        ], 201);
    }

    /**
     * 更新字典项
     */
    public function update(DictItemRequest $request, int $item): JsonResponse
    {
        $model = DictItem::query()->findOrFail($item);
        $model->update($request->validated());

        return response()->json([
            'message' => '更新成功',
            'data' => $model->refresh(),
        ]);
    }

    /**
     * 删除字典项
     */
    public function destroy(int $item): JsonResponse
    {
        $model = DictItem::query()->findOrFail($item);
        $model->delete();

        return response()->json([
            'message' => '删除成功',
        ]);
    }
}
