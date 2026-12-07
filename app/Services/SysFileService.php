<?php

namespace App\Services;

use App\Enums\FileType;
use App\Models\System\SysFile;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SysFileService
{
    /**
     * 上传文件并写入业务记录
     */
    public function upload(UploadedFile $file, int $groupId = 0, int $channel = 10, ?int $uploaderId = null): SysFile
    {
        $extension = strtolower($file->getClientOriginalExtension() ?: $file->extension());
        $fileType = FileType::guessFromExtension($extension);
        $path = Storage::putFile(date('Ymd'), $file);

        if ($path === false) {
            throw new RuntimeException('文件存储失败');
        }

        return SysFile::query()->create([
            'group_id' => $groupId,
            'channel' => $channel,
            'file_type' => $fileType->value,
            'file_name' => $file->getClientOriginalName(),
            'file_path' => $path,
            'file_size' => (int) $file->getSize(),
            'file_ext' => $extension,
            'uploader_id' => $uploaderId ?? Auth::guard('admin')->id(),
        ]);
    }

    /**
     * 获取回收站分页列表
     *
     * @param  array<string, mixed>  $params
     * @return array{data: list<mixed>, total: int, pageSize: int, current: int}
     */
    public function getTrashedList(array $params = []): array
    {
        $pageSize = max(1, (int) ($params['pageSize'] ?? 15));
        $paginator = SysFile::onlyTrashed()->latest('deleted_at')->paginate($pageSize);

        return [
            'data' => array_values($paginator->items()),
            'total' => $paginator->total(),
            'pageSize' => $paginator->perPage(),
            'current' => $paginator->currentPage(),
        ];
    }

    /**
     * 软删除单个文件
     */
    public function delete(int $id): bool
    {
        $file = SysFile::query()->find($id);

        if ($file === null) {
            return false;
        }

        return (bool) $file->delete();
    }

    /**
     * 批量软删除文件
     *
     * @param  list<int>  $ids
     */
    public function batchDelete(array $ids): int
    {
        return (int) SysFile::query()->whereIn('id', $ids)->delete();
    }

    /**
     * 恢复单个软删除文件
     */
    public function restore(int $id): bool
    {
        $file = SysFile::onlyTrashed()->find($id);

        if ($file === null) {
            return false;
        }

        return (bool) $file->restore();
    }

    /**
     * 批量恢复软删除文件
     *
     * @param  list<int>  $ids
     */
    public function batchRestore(array $ids): int
    {
        return (int) SysFile::onlyTrashed()->whereIn('id', $ids)->restore();
    }

    /**
     * 彻底删除单个文件（同步删除存储文件）
     */
    public function forceDelete(int $id): bool
    {
        $file = SysFile::withTrashed()->find($id);

        if ($file === null) {
            return false;
        }

        Storage::delete($file->file_path);

        return (bool) $file->forceDelete();
    }

    /**
     * 批量彻底删除文件
     *
     * @param  list<int>  $ids
     */
    public function batchForceDelete(array $ids): int
    {
        $files = SysFile::withTrashed()->whereIn('id', $ids)->get();

        if ($files->isEmpty()) {
            return 0;
        }

        Storage::delete($files->pluck('file_path')->all());

        $count = 0;

        foreach ($files as $file) {
            if ($file->forceDelete()) {
                $count++;
            }
        }

        return $count;
    }

    /**
     * 清空回收站
     */
    public function cleanTrashed(): int
    {
        $files = SysFile::onlyTrashed()->get();

        if ($files->isEmpty()) {
            return 0;
        }

        Storage::delete($files->pluck('file_path')->all());

        $count = 0;

        foreach ($files as $file) {
            if ($file->forceDelete()) {
                $count++;
            }
        }

        return $count;
    }

    /**
     * 下载文件
     */
    public function download(int $fileId, ?string $filename = null): StreamedResponse
    {
        $file = SysFile::query()->find($fileId);

        if ($file === null) {
            throw new RuntimeException('文件不存在');
        }

        if (! Storage::exists($file->file_path)) {
            throw new RuntimeException('存储文件不存在');
        }

        return Storage::download($file->file_path, $filename ?? $file->file_name);
    }

    /**
     * 复制单个文件到指定分组
     */
    public function copy(int $id, int $targetGroupId): SysFile
    {
        $file = SysFile::query()->find($id);

        if ($file === null) {
            throw new RuntimeException('文件不存在');
        }

        if (! Storage::exists($file->file_path)) {
            throw new RuntimeException('源文件不存在');
        }

        $newPath = $this->generateCopyPath($file->file_ext);
        Storage::copy($file->file_path, $newPath);

        return SysFile::query()->create([
            'group_id' => $targetGroupId,
            'channel' => $file->channel,
            'file_type' => $file->file_type,
            'file_name' => $file->file_name,
            'file_path' => $newPath,
            'file_size' => $file->file_size,
            'file_ext' => $file->file_ext,
            'uploader_id' => Auth::guard('admin')->id() ?? $file->uploader_id,
        ]);
    }

    /**
     * 批量复制文件到指定分组
     *
     * @param  list<int>  $ids
     * @return list<SysFile>
     */
    public function batchCopy(array $ids, int $targetGroupId): array
    {
        $copied = [];

        foreach ($ids as $id) {
            $copied[] = $this->copy($id, $targetGroupId);
        }

        return $copied;
    }

    /**
     * 移动单个文件到指定分组
     */
    public function move(int $id, int $targetGroupId): bool
    {
        $file = SysFile::query()->find($id);

        if ($file === null) {
            return false;
        }

        return $file->update(['group_id' => $targetGroupId]);
    }

    /**
     * 批量移动文件到指定分组
     *
     * @param  list<int>  $ids
     */
    public function batchMove(array $ids, int $targetGroupId): int
    {
        return SysFile::query()->whereIn('id', $ids)->update(['group_id' => $targetGroupId]);
    }

    /**
     * 重命名文件
     */
    public function rename(int $id, string $newName): SysFile
    {
        $file = SysFile::query()->find($id);

        if ($file === null) {
            throw new RuntimeException('文件不存在');
        }

        $file->update(['file_name' => $newName]);

        return $file->refresh();
    }

    protected function generateCopyPath(string $extension): string
    {
        $suffix = $extension !== '' ? '.'.$extension : '';

        return date('Ymd').'/'.Str::random(40).$suffix;
    }
}
