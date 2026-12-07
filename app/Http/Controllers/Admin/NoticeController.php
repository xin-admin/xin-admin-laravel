<?php

namespace App\Http\Controllers\Admin;

use App\Events\AdminNoticeChanged;
use App\Http\Controllers\Admin\Concerns\AppliesTableQuery;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\NoticeRequest;
use App\Models\System\Notice;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Throwable;

class NoticeController extends Controller
{
    use AppliesTableQuery;

    /**
     * @var list<string>
     */
    private const SORTABLE_COLUMNS = [
        'id',
        'type',
        'status',
        'created_at',
        'updated_at',
    ];

    /**
     * 通知公告分页列表
     */
    public function index(Request $request): JsonResponse
    {
        $query = Notice::query()->with('creator:id,username,nickname');

        $creator = trim((string) $request->input('creator', ''));
        if ($creator !== '') {
            $keyword = '%'.$this->escapeLike($creator).'%';
            $query->whereHas('creator', static function (Builder $builder) use ($keyword): void {
                $builder->where('nickname', 'like', $keyword)
                    ->orWhere('username', 'like', $keyword);
            });
        }

        $hasValidSorter = $this->applySanitizedTableQuery($request, $query);

        if (! $hasValidSorter) {
            $query->orderByDesc('id');
        }

        return $this->paginateTable($request, $query);
    }

    /**
     * 获取最新有效通知公告（供顶栏通知铃铛与工作台展示）
     */
    public function latest(): JsonResponse
    {
        $notices = Notice::query()
            ->with('creator:id,username,nickname')
            ->where('status', Notice::STATUS_NORMAL)
            ->orderByDesc('id')
            ->limit(10)
            ->get();

        return response()->json([
            'data' => $notices,
        ]);
    }

    /**
     * 获取通知公告详情
     */
    public function show(Notice $notice): JsonResponse
    {
        return response()->json([
            'data' => $notice->load('creator:id,username,nickname'),
        ]);
    }

    /**
     * 新增通知公告
     */
    public function store(NoticeRequest $request): JsonResponse
    {
        $notice = Notice::query()->create([
            ...$request->validated(),
            'creator_id' => $request->user('admin')?->id,
        ]);

        $notice->load('creator:id,username,nickname');

        if ($notice->status === Notice::STATUS_NORMAL) {
            $this->broadcastNoticeChange(
                new AdminNoticeChanged(
                    action: 'created',
                    notice: AdminNoticeChanged::serializeNotice($notice),
                ),
            );
        }

        return response()->json([
            'message' => '创建成功',
            'data' => $notice,
        ], 201);
    }

    /**
     * 更新通知公告
     */
    public function update(NoticeRequest $request, Notice $notice): JsonResponse
    {
        $previousStatus = $notice->status;
        $notice->update($request->validated());
        $notice->refresh()->load('creator:id,username,nickname');

        if ($notice->status === Notice::STATUS_CLOSED) {
            $this->broadcastNoticeChange(
                new AdminNoticeChanged(
                    action: 'closed',
                    notice: AdminNoticeChanged::serializeNotice($notice),
                    deletedIds: [$notice->id],
                ),
            );
        } else {
            $action = $previousStatus === Notice::STATUS_CLOSED ? 'created' : 'updated';
            $this->broadcastNoticeChange(
                new AdminNoticeChanged(
                    action: $action,
                    notice: AdminNoticeChanged::serializeNotice($notice),
                ),
            );
        }

        return response()->json([
            'message' => '更新成功',
            'data' => $notice,
        ]);
    }

    /**
     * 删除单条通知公告
     */
    public function destroy(Notice $notice): JsonResponse
    {
        $deletedId = $notice->id;
        $notice->delete();

        $this->broadcastNoticeChange(
            new AdminNoticeChanged(
                action: 'deleted',
                deletedIds: [$deletedId],
            ),
        );

        return response()->json([
            'message' => '删除成功',
        ]);
    }

    /**
     * 批量删除通知公告
     */
    public function batchDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer', 'exists:sys_notice,id'],
        ]);

        /** @var list<int> $ids */
        $ids = array_values(array_map('intval', $validated['ids']));

        Notice::query()->whereIn('id', $ids)->delete();

        $this->broadcastNoticeChange(
            new AdminNoticeChanged(
                action: 'deleted',
                deletedIds: $ids,
            ),
        );

        return response()->json([
            'message' => '删除成功',
        ]);
    }

    /**
     * 广播公告变更事件（当本地 Reverb 未启动时降级记录日志，不阻断业务保存）
     */
    private function broadcastNoticeChange(AdminNoticeChanged $event): void
    {
        try {
            event($event);
        } catch (Throwable $e) {
            Log::warning('Admin notice broadcast failed', [
                'action' => $event->action,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * 过滤非白名单排序与筛选列后应用通用表格查询
     *
     * @param  Builder<Notice>  $query
     */
    private function applySanitizedTableQuery(Request $request, Builder $query): bool
    {
        $sanitized = clone $request;
        $hasValidSorter = false;

        if ($request->filled('sorter')) {
            $sorter = is_string($request->input('sorter'))
                ? json_decode((string) $request->input('sorter'), true)
                : $request->input('sorter');

            if (is_array($sorter) && $sorter !== []) {
                $column = (string) array_key_first($sorter);
                if (in_array($column, self::SORTABLE_COLUMNS, true)) {
                    $hasValidSorter = true;
                } else {
                    $sanitized->merge(['sorter' => null]);
                }
            } else {
                $sanitized->merge(['sorter' => null]);
            }
        }

        $sanitized->merge(['filter' => null]);

        $this->applyTableQuery(
            $sanitized,
            $query,
            searchFields: [
                'title' => 'like',
                'type' => '=',
                'status' => '=',
            ],
            quickSearchFields: ['title', 'remark'],
        );

        return $hasValidSorter;
    }
}
