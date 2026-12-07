<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\FileGroupRequest;
use App\Models\System\FileGroup;
use App\Support\TreeBuilder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FileGroupController extends Controller
{
    /**
     * 文件分组列表（支持关键字平铺搜索或树形结构）
     */
    public function index(Request $request): JsonResponse
    {
        $query = FileGroup::query()
            ->withCount('files')
            ->orderBy('sort')
            ->orderBy('id');

        $keyword = trim((string) $request->input('keywordSearch', ''));

        if ($keyword !== '') {
            $escaped = addcslashes($keyword, '\\%_');
            $groups = $query->where('name', 'like', '%'.$escaped.'%')->get();

            return response()->json([
                'data' => $groups,
            ]);
        }

        return response()->json([
            'data' => TreeBuilder::build($query->get()->toArray()),
        ]);
    }

    /**
     * 新增文件分组
     */
    public function store(FileGroupRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $validated['sort'] ??= 0;

        $group = FileGroup::query()->create($validated);

        return response()->json([
            'message' => '创建成功',
            'data' => $group,
        ], 201);
    }

    /**
     * 更新文件分组
     */
    public function update(FileGroupRequest $request, int $group): JsonResponse
    {
        $model = FileGroup::query()->findOrFail($group);
        $model->update($request->validated());

        return response()->json([
            'message' => '更新成功',
            'data' => $model->refresh(),
        ]);
    }

    /**
     * 删除文件分组
     */
    public function destroy(int $group): JsonResponse
    {
        $model = FileGroup::query()->withCount('files')->findOrFail($group);

        if ($model->count_files > 0) {
            return response()->json([
                'message' => '该分组下存在文件，无法删除',
            ], 422);
        }

        $model->delete();

        return response()->json([
            'message' => '删除成功',
        ]);
    }
}
