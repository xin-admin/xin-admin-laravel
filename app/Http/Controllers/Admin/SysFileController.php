<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\AppliesTableQuery;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\FileMoveOrCopyRequest;
use App\Http\Requests\Admin\FileUploadRequest;
use App\Models\System\SysFile;
use App\Services\SysFileService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SysFileController extends Controller
{
    use AppliesTableQuery;

    public function __construct(
        private readonly SysFileService $fileService,
    ) {}

    /**
     * 文件分页列表
     */
    public function index(Request $request): JsonResponse
    {
        $query = SysFile::query()->latest('id');

        $this->applyTableQuery(
            $request,
            $query,
            searchFields: [
                'group_id' => '=',
                'file_name' => 'like',
                'file_type' => '=',
            ],
            quickSearchFields: ['file_name'],
        );

        // 兼容前端传 name 参数进行文件名模糊搜索
        if ($request->filled('name') && ! $request->filled('file_name')) {
            $query->where('file_name', 'like', '%'.$this->escapeLike((string) $request->input('name')).'%');
        }

        return $this->paginateTable($request, $query);
    }

    /**
     * 上传文件
     */
    public function upload(FileUploadRequest $request): JsonResponse
    {
        /** @var UploadedFile $file */
        $file = $request->file('file');
        $groupId = (int) $request->integer('group_id', 0);

        $uploaded = $this->fileService->upload(
            $file,
            groupId: $groupId,
            channel: 10,
            uploaderId: $request->user('admin')?->id,
        );

        return response()->json([
            'message' => '上传成功',
            'data' => $uploaded,
        ], 201);
    }

    /**
     * 回收站文件列表
     */
    public function trashed(Request $request): JsonResponse
    {
        return response()->json(
            $this->fileService->getTrashedList($request->all()),
        );
    }

    /**
     * 软删除单个文件
     */
    public function destroy(int $file): JsonResponse
    {
        if (! $this->fileService->delete($file)) {
            return response()->json(['message' => '文件不存在'], 404);
        }

        return response()->json(['message' => '删除成功']);
    }

    /**
     * 批量软删除文件
     */
    public function batchDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer'],
        ]);

        $count = $this->fileService->batchDelete(array_map('intval', $validated['ids']));

        return response()->json([
            'message' => '批量删除成功',
            'data' => ['count' => $count],
        ]);
    }

    /**
     * 彻底删除单个文件
     */
    public function forceDestroy(int $file): JsonResponse
    {
        if (! $this->fileService->forceDelete($file)) {
            return response()->json(['message' => '文件不存在'], 404);
        }

        return response()->json(['message' => '彻底删除成功']);
    }

    /**
     * 批量彻底删除文件
     */
    public function batchForceDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer'],
        ]);

        $count = $this->fileService->batchForceDelete(array_map('intval', $validated['ids']));

        return response()->json([
            'message' => '批量彻底删除成功',
            'data' => ['count' => $count],
        ]);
    }

    /**
     * 恢复单个文件
     */
    public function restore(int $file): JsonResponse
    {
        if (! $this->fileService->restore($file)) {
            return response()->json(['message' => '回收站中不存在该文件'], 404);
        }

        return response()->json(['message' => '恢复成功']);
    }

    /**
     * 批量恢复文件
     */
    public function batchRestore(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer'],
        ]);

        $count = $this->fileService->batchRestore(array_map('intval', $validated['ids']));

        return response()->json([
            'message' => '批量恢复成功',
            'data' => ['count' => $count],
        ]);
    }

    /**
     * 复制单个或批量文件到目标分组
     */
    public function copy(FileMoveOrCopyRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $groupId = (int) $validated['group_id'];
        $ids = $validated['ids'];

        try {
            $result = is_array($ids)
                ? $this->fileService->batchCopy(array_map('intval', $ids), $groupId)
                : $this->fileService->copy((int) $ids, $groupId);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 404);
        }

        return response()->json([
            'message' => '复制成功',
            'data' => $result,
        ]);
    }

    /**
     * 移动单个或批量文件到目标分组
     */
    public function move(FileMoveOrCopyRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $groupId = (int) $validated['group_id'];
        $ids = $validated['ids'];

        if (is_array($ids)) {
            $count = $this->fileService->batchMove(array_map('intval', $ids), $groupId);

            return response()->json([
                'message' => '移动成功',
                'data' => ['count' => $count],
            ]);
        }

        if (! $this->fileService->move((int) $ids, $groupId)) {
            return response()->json(['message' => '文件不存在'], 404);
        }

        return response()->json(['message' => '移动成功']);
    }

    /**
     * 重命名文件
     */
    public function rename(Request $request, int $file): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
        ]);

        try {
            $renamed = $this->fileService->rename($file, $validated['name']);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 404);
        }

        return response()->json([
            'message' => '重命名成功',
            'data' => $renamed,
        ]);
    }

    /**
     * 下载文件（公开接口）
     */
    public function download(int $file): StreamedResponse|JsonResponse
    {
        try {
            return $this->fileService->download($file);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 404);
        }
    }

    /**
     * 清空回收站
     */
    public function cleanTrashed(): JsonResponse
    {
        $count = $this->fileService->cleanTrashed();

        return response()->json([
            'message' => '回收站已清空',
            'data' => ['count' => $count],
        ]);
    }
}
