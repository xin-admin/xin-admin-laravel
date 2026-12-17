<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\AppliesTableQuery;
use App\Http\Controllers\Controller;
use App\Models\Admins\LoginRecord;
use Carbon\Exceptions\InvalidFormatException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class LoginLogController extends Controller
{
    use AppliesTableQuery;

    /**
     * @var list<string>
     */
    private const SORTABLE_COLUMNS = [
        'id',
        'username',
        'status',
        'login_time',
    ];

    /**
     * 登录日志分页列表
     */
    public function index(Request $request): JsonResponse
    {
        $query = LoginRecord::query()->with('admin:id,username,nickname');

        $username = trim((string) $request->input('username', ''));
        if ($username !== '') {
            $keyword = '%'.$this->escapeLike($username).'%';
            $query->where(static function (Builder $builder) use ($keyword): void {
                $builder->where('username', 'like', $keyword)
                    ->orWhereHas('admin', static function (Builder $adminQuery) use ($keyword): void {
                        $adminQuery->where('nickname', 'like', $keyword);
                    });
            });
        }

        if ($request->filled('status')) {
            $status = (string) $request->input('status');
            if (in_array($status, [LoginRecord::STATUS_SUCCESS, LoginRecord::STATUS_FAILED], true)) {
                $query->where('status', $status);
            }
        }

        $startDate = $this->parseDate($request->input('start_date'));
        if ($startDate !== null) {
            $query->where('login_time', '>=', $startDate->startOfDay());
        }

        $endDate = $this->parseDate($request->input('end_date'));
        if ($endDate !== null) {
            $query->where('login_time', '<=', $endDate->endOfDay());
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
     * @param  Builder<LoginRecord>  $query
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
                'ipaddr' => 'like',
            ],
            quickSearchFields: ['username', 'ipaddr', 'login_location', 'browser', 'os', 'msg'],
        );

        return $hasValidSorter;
    }

    /**
     * 删除单条登录日志
     */
    public function destroy(LoginRecord $loginRecord): JsonResponse
    {
        $loginRecord->delete();

        return response()->json([
            'message' => '删除成功',
        ]);
    }

    /**
     * 批量删除登录日志
     */
    public function batchDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer', 'exists:admins_login_record,id'],
        ]);

        /** @var list<int> $ids */
        $ids = array_values(array_map('intval', $validated['ids']));

        LoginRecord::query()->whereIn('id', $ids)->delete();

        return response()->json([
            'message' => '删除成功',
        ]);
    }

    /**
     * 清空登录日志
     */
    public function clean(): JsonResponse
    {
        LoginRecord::query()->delete();

        return response()->json([
            'message' => '登录日志已清空',
        ]);
    }
}
