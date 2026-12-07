<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SiteConfigBatchSaveRequest;
use App\Http\Requests\Admin\SiteConfigItemRequest;
use App\Models\System\SiteConfigItem;
use App\Services\SiteConfigService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SiteConfigItemController extends Controller
{
    /**
     * 获取指定分组下的配置项列表
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'group_id' => ['required', 'integer', 'exists:sys_site_config_group,id'],
        ]);

        $items = SiteConfigItem::query()
            ->where('group_id', (int) $validated['group_id'])
            ->orderByDesc('sort')
            ->orderBy('id')
            ->get();

        return response()->json([
            'data' => $items,
        ]);
    }

    /**
     * 新增配置项
     */
    public function store(SiteConfigItemRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $validated['sort'] ??= 0;

        $item = SiteConfigItem::query()->create($validated);
        SiteConfigService::refresh();

        return response()->json([
            'message' => '创建成功',
            'data' => $item,
        ], 201);
    }

    /**
     * 更新配置项
     */
    public function update(SiteConfigItemRequest $request, int $item): JsonResponse
    {
        $model = SiteConfigItem::query()->findOrFail($item);
        $model->update($request->validated());
        SiteConfigService::refresh();

        return response()->json([
            'message' => '更新成功',
            'data' => $model->refresh(),
        ]);
    }

    /**
     * 删除配置项
     */
    public function destroy(int $item): JsonResponse
    {
        $model = SiteConfigItem::query()->findOrFail($item);
        $model->delete();
        SiteConfigService::refresh();

        return response()->json([
            'message' => '删除成功',
        ]);
    }

    /**
     * 批量保存配置项的值
     */
    public function save(SiteConfigBatchSaveRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $result = SiteConfigService::batchSave($validated['configs']);

        if (! $result['success']) {
            return response()->json([
                'message' => implode('；', $result['errors']),
                'errors' => $result['errors'],
            ], 422);
        }

        return response()->json([
            'message' => '配置保存成功',
        ]);
    }

    /**
     * 手动刷新站点配置缓存
     */
    public function refreshCache(): JsonResponse
    {
        SiteConfigService::refresh();

        return response()->json([
            'message' => '缓存刷新成功',
        ]);
    }
}
