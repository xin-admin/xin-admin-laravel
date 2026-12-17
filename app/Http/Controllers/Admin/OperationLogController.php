<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\AppliesTableQuery;
use App\Http\Controllers\Controller;
use App\Models\Admins\OperationLog;
use App\Services\OperationLogService;
use Carbon\Exceptions\InvalidFormatException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class OperationLogController extends Controller
{
    use AppliesTableQuery;

    /**
     * @var list<string>
     */
    private const SORTABLE_COLUMNS = [
        'id',
        'method',
        'response_code',
        'status',
        'duration_ms',
        'operated_at',
    ];

    /**
     * @var list<string>
     */
    private const ALLOWED_METHODS = [
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
    ];

    /**
     * 操作日志分页列表
     */
    public function index(Request $request): JsonResponse
    {
        $query = OperationLog::query()->select([
            'id',
            'admin_id',
            'username',
            'nickname',
            'module',
            'action',
            'method',
            'route_name',
            'path',
            'ip',
            'location',
            'browser',
            'os',
            'response_code',
            'status',
            'error_message',
            'duration_ms',
            'operated_at',
        ]);

        $operator = trim((string) $request->input('username', ''));
        if ($operator !== '') {
            $keyword = '%'.$this->escapeLike($operator).'%';
            $query->where(static function (Builder $builder) use ($keyword): void {
                $builder->where('username', 'like', $keyword)
                    ->orWhere('nickname', 'like', $keyword);
            });
        }

        if ($request->filled('method')) {
            $method = strtoupper(trim((string) $request->input('method')));
            if (in_array($method, self::ALLOWED_METHODS, true)) {
                $query->where('method', $method);
            }
        }

        if ($request->filled('status')) {
            $status = (string) $request->input('status');
            if (in_array($status, ['0', '1'], true)) {
                $query->where('status', (int) $status);
            }
        }

        $startDate = $this->parseDate($request->input('start_date'));
        if ($startDate !== null) {
            $query->where('operated_at', '>=', $startDate->startOfDay());
        }

        $endDate = $this->parseDate($request->input('end_date'));
        if ($endDate !== null) {
            $query->where('operated_at', '<=', $endDate->endOfDay());
        }

        $hasValidSorter = $this->applySanitizedTableQuery($request, $query);

        if (! $hasValidSorter) {
            $query->orderByDesc('id');
        }

        return $this->paginateTable($request, $query);
    }

    private function parseDate(mixed $value): ?Carbon
    {
        if (! is_string($value) || trim($value) === '') {
            return null;
        }

        try {
            $parsed = Carbon::createFromFormat('Y-m-d', trim($value));

            return $parsed instanceof Carbon ? $parsed : null;
        } catch (InvalidFormatException) {
            return null;
        }
    }

    /**
     * 过滤非白名单排序与筛选列后应用通用表格查询
     *
     * @param  Builder<OperationLog>  $query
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
                'module' => '=',
                'ip' => 'like',
            ],
            quickSearchFields: ['username', 'nickname', 'action', 'path', 'ip', 'route_name'],
        );

        return $hasValidSorter;
    }

    /**
     * 获取操作模块筛选选项
     */
    public function modules(): JsonResponse
    {
        /** @var list<string> $dbModules */
        $dbModules = OperationLog::query()
            ->where('module', '!=', '')
            ->distinct()
            ->orderBy('module')
            ->pluck('module')
            ->all();

        $modules = array_values(array_unique([
            ...OperationLogService::knownModules(),
            ...$dbModules,
        ]));

        return response()->json([
            'data' => $modules,
        ]);
    }

    /**
     * 获取单条操作日志详情
     */
    public function show(OperationLog $operationLog): JsonResponse
    {
        return response()->json([
            'data' => $operationLog,
        ]);
    }

    /**
     * 删除单条操作日志
     */
    public function destroy(OperationLog $operationLog): JsonResponse
    {
        $operationLog->delete();

        return response()->json([
            'message' => '删除成功',
        ]);
    }

    /**
     * 批量删除操作日志
     */
    public function batchDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer', 'exists:admins_operation_log,id'],
        ]);

        /** @var list<int> $ids */
        $ids = array_values(array_map('intval', $validated['ids']));

        OperationLog::query()->whereIn('id', $ids)->delete();

        return response()->json([
            'message' => '删除成功',
        ]);
    }

    /**
     * 清空操作日志
     */
    public function clean(): JsonResponse
    {
        OperationLog::query()->delete();

        return response()->json([
            'message' => '操作日志已清空',
        ]);
    }
}
