<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\AppliesTableQuery;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\MemberRequest;
use App\Http\Requests\Admin\MemberResetPasswordRequest;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MemberController extends Controller
{
    use AppliesTableQuery;

    /**
     * @var list<string>
     */
    private const SORTABLE_COLUMNS = [
        'id',
        'name',
        'email',
        'email_verified_at',
        'created_at',
        'updated_at',
    ];

    /**
     * 前台用户列表
     */
    public function index(Request $request): JsonResponse
    {
        $query = User::query()->withCount('passkeys');

        $emailVerified = $request->input('email_verified');
        if ($emailVerified === '1' || $emailVerified === 1 || $emailVerified === true) {
            $query->whereNotNull('email_verified_at');
        } elseif ($emailVerified === '0' || $emailVerified === 0 || $emailVerified === false) {
            $query->whereNull('email_verified_at');
        }

        $twoFactor = $request->input('two_factor');
        if ($twoFactor === '1' || $twoFactor === 1 || $twoFactor === true) {
            $query->whereNotNull('two_factor_confirmed_at');
        } elseif ($twoFactor === '0' || $twoFactor === 0 || $twoFactor === false) {
            $query->whereNull('two_factor_confirmed_at');
        }

        $hasValidSorter = $this->applySanitizedTableQuery($request, $query);

        if (! $hasValidSorter) {
            $query->orderByDesc('id');
        }

        return $this->paginateTable($request, $query);
    }

    /**
     * 新增前台用户
     */
    public function store(MemberRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $user = User::query()->create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
        ]);

        if ($request->boolean('email_verified')) {
            $user->forceFill([
                'email_verified_at' => now(),
            ])->save();
        }

        return response()->json([
            'message' => '创建成功',
            'data' => $user->refresh()->loadCount('passkeys'),
        ], 201);
    }

    /**
     * 更新前台用户
     */
    public function update(MemberRequest $request, User $user): JsonResponse
    {
        $validated = $request->validated();

        $user->update([
            'name' => $validated['name'],
            'email' => $validated['email'],
        ]);

        if (array_key_exists('email_verified', $validated)) {
            $verified = (bool) $validated['email_verified'];

            if ($verified && $user->email_verified_at === null) {
                $user->forceFill(['email_verified_at' => now()])->save();
            } elseif (! $verified && $user->email_verified_at !== null) {
                $user->forceFill(['email_verified_at' => null])->save();
            }
        }

        return response()->json([
            'message' => '更新成功',
            'data' => $user->refresh()->loadCount('passkeys'),
        ]);
    }

    /**
     * 删除前台用户
     */
    public function destroy(User $user): JsonResponse
    {
        DB::table('sessions')->where('user_id', $user->id)->delete();
        $user->delete();

        return response()->json([
            'message' => '删除成功',
        ]);
    }

    /**
     * 重置前台用户密码
     */
    public function resetPassword(MemberResetPasswordRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $user = User::query()->findOrFail((int) $validated['id']);

        $user->update([
            'password' => $validated['password'],
        ]);

        return response()->json([
            'message' => '密码重置成功',
        ]);
    }

    /**
     * 关闭前台用户两步验证
     */
    public function disableTwoFactor(User $user): JsonResponse
    {
        $user->forceFill([
            'two_factor_secret' => null,
            'two_factor_recovery_codes' => null,
            'two_factor_confirmed_at' => null,
        ])->save();

        return response()->json([
            'message' => '已关闭该用户的两步验证',
            'data' => $user->refresh()->loadCount('passkeys'),
        ]);
    }

    /**
     * 过滤非白名单排序与筛选列后应用通用表格查询
     *
     * @param  Builder<User>  $query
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
                'name' => 'like',
                'email' => 'like',
            ],
            quickSearchFields: ['name', 'email'],
        );

        return $hasValidSorter;
    }
}
