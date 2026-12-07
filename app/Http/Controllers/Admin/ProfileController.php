<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminPasswordUpdateRequest;
use App\Http\Requests\Admin\AdminProfileUpdateRequest;
use App\Models\Admins\Admin;
use App\Models\Admins\LoginRecord;
use App\Services\SysFileService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;

class ProfileController extends Controller
{
    public function __construct(
        private readonly SysFileService $fileService,
    ) {}

    /**
     * 获取当前管理员信息与权限列表
     */
    public function info(Request $request): JsonResponse
    {
        /** @var Admin $admin */
        $admin = $request->user('admin');
        $admin->load(['dept', 'avatar', 'roles']);

        return response()->json([
            'data' => [
                'access' => $admin->access(),
                'info' => $admin,
            ],
        ]);
    }

    /**
     * 更新当前管理员个人信息
     */
    public function updateInfo(AdminProfileUpdateRequest $request): JsonResponse
    {
        /** @var Admin $admin */
        $admin = $request->user('admin');
        $admin->update($request->validated());

        return response()->json([
            'message' => '个人信息更新成功',
            'data' => $admin->refresh()->load(['dept', 'avatar', 'roles']),
        ]);
    }

    /**
     * 修改当前管理员密码
     */
    public function updatePassword(AdminPasswordUpdateRequest $request): JsonResponse
    {
        /** @var Admin $admin */
        $admin = $request->user('admin');
        $validated = $request->validated();

        if (! Hash::check($validated['oldPassword'], $admin->password)) {
            return response()->json([
                'message' => '旧密码不正确',
            ], 422);
        }

        $admin->update([
            'password' => $validated['newPassword'],
        ]);

        return response()->json([
            'message' => '密码修改成功',
        ]);
    }

    /**
     * 上传并更新当前管理员头像
     */
    public function uploadAvatar(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'image', 'max:5120'],
        ]);

        /** @var Admin $admin */
        $admin = $request->user('admin');
        /** @var UploadedFile $file */
        $file = $request->file('file');

        $uploaded = $this->fileService->upload($file, groupId: 2, channel: 20, uploaderId: $admin->id);

        $admin->update([
            'avatar_id' => $uploaded->id,
        ]);

        return response()->json([
            'message' => '头像上传成功',
            'data' => $uploaded,
        ]);
    }

    /**
     * 获取当前管理员最近 10 条登录日志
     */
    public function loginRecords(Request $request): JsonResponse
    {
        /** @var Admin $admin */
        $admin = $request->user('admin');

        $records = LoginRecord::query()
            ->where('user_id', $admin->id)
            ->orderByDesc('id')
            ->limit(10)
            ->get();

        return response()->json([
            'data' => $records,
        ]);
    }
}
