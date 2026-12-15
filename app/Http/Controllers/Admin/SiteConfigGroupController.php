<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SiteConfigGroupRequest;
use App\Models\System\SiteConfigGroup;
use App\Services\SiteConfigService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SiteConfigGroupController extends Controller
{
    /**
     * 站点配置分组列表
     */
    public function index(Request $request): JsonResponse
    {
        $query = SiteConfigGroup::query()
            ->withCount('configs')
            ->orderBy('id');
        $keyword = trim((string) $request->input('keywordSearch', ''));

        if ($keyword !== '') {
            $escaped = addcslashes($keyword, '\\%_');
            $query->whereAny(['title', 'remark', 'key'], 'like', '%'.$escaped.'%');
        }

        return response()->json([
            'data' => $query->get(),
        ]);
    }

    /**
     * 新增配置分组
     */
    public function store(SiteConfigGroupRequest $request): JsonResponse
    {
        $group = SiteConfigGroup::query()->create($request->validated());
        SiteConfigService::refresh();

        return response()->json([
            'message' => '创建成功',
            'data' => $group,
        ], 201);
    }

    /**
     * 更新配置分组
     */
    public function update(SiteConfigGroupRequest $request, int $group): JsonResponse
    {
        $model = SiteConfigGroup::query()->findOrFail($group);
        $model->update($request->validated());
        SiteConfigService::refresh();

        return response()->json([
            'message' => '更新成功',
            'data' => $model->refresh(),
        ]);
    }

    /**
     * 删除配置分组
     */
    public function destroy(int $group): JsonResponse
    {
        $model = SiteConfigGroup::query()->findOrFail($group);

        if ($model->configs()->exists()) {
            return response()->json([
                'message' => '该分组下存在配置项，无法删除',
            ], 422);
        }

        $model->delete();
        SiteConfigService::refresh();

        return response()->json([
            'message' => '删除成功',
        ]);
    }
}
