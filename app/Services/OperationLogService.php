<?php

namespace App\Services;

use App\Models\Admins\Admin;
use App\Models\Admins\OperationLog;
use App\Support\ClientInfoParser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

class OperationLogService
{
    /**
     * 需要自动记录操作日志的 HTTP 方法
     *
     * @var list<string>
     */
    private const RECORDABLE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

    /**
     * 排除自身删除/清空路由，避免删除操作日志时再次生成新的操作日志
     *
     * @var list<string>
     */
    private const EXCLUDED_ROUTES = [
        'admin.system.log.operation.destroy',
        'admin.system.log.operation.batch-destroy',
        'admin.system.log.operation.clean',
    ];

    /**
     * 需要脱敏的请求参数键名关键字
     *
     * @var list<string>
     */
    private const SENSITIVE_KEYWORDS = [
        'password',
        'secret',
        'token',
        'api_key',
        'apikey',
        'private_key',
        'authorization',
    ];

    /**
     * 路由名称到模块与操作描述的映射
     *
     * @var array<string, array{module: string, action: string}>
     */
    private const ROUTE_DESCRIPTIONS = [
        'admin.logout' => ['module' => '认证管理', 'action' => '退出登录'],

        'admin.member.store' => ['module' => '前台用户', 'action' => '新增前台用户'],
        'admin.member.update' => ['module' => '前台用户', 'action' => '编辑前台用户'],
        'admin.member.destroy' => ['module' => '前台用户', 'action' => '删除前台用户'],
        'admin.member.reset-password' => ['module' => '前台用户', 'action' => '重置前台用户密码'],
        'admin.member.disable-two-factor' => ['module' => '前台用户', 'action' => '关闭前台用户两步验证'],

        'admin.system.update-info' => ['module' => '个人中心', 'action' => '更新个人信息'],
        'admin.system.update-password' => ['module' => '个人中心', 'action' => '修改登录密码'],
        'admin.system.upload-avatar' => ['module' => '个人中心', 'action' => '上传个人头像'],

        'admin.system.user.store' => ['module' => '管理员管理', 'action' => '新增管理员'],
        'admin.system.user.update' => ['module' => '管理员管理', 'action' => '编辑管理员'],
        'admin.system.user.destroy' => ['module' => '管理员管理', 'action' => '删除管理员'],
        'admin.system.user.reset-password' => ['module' => '管理员管理', 'action' => '重置管理员密码'],

        'admin.system.dept.store' => ['module' => '部门管理', 'action' => '新增部门'],
        'admin.system.dept.update' => ['module' => '部门管理', 'action' => '编辑部门'],
        'admin.system.dept.destroy' => ['module' => '部门管理', 'action' => '删除部门'],

        'admin.system.role.store' => ['module' => '角色管理', 'action' => '新增角色'],
        'admin.system.role.update' => ['module' => '角色管理', 'action' => '编辑角色'],
        'admin.system.role.destroy' => ['module' => '角色管理', 'action' => '删除角色'],
        'admin.system.role.toggle-status' => ['module' => '角色管理', 'action' => '切换角色状态'],
        'admin.system.role.set-permissions' => ['module' => '角色管理', 'action' => '分配角色权限'],

        'admin.system.dict.list.store' => ['module' => '字典管理', 'action' => '新增字典'],
        'admin.system.dict.list.update' => ['module' => '字典管理', 'action' => '编辑字典'],
        'admin.system.dict.list.destroy' => ['module' => '字典管理', 'action' => '删除字典'],
        'admin.system.dict.item.store' => ['module' => '字典管理', 'action' => '新增字典项'],
        'admin.system.dict.item.update' => ['module' => '字典管理', 'action' => '编辑字典项'],
        'admin.system.dict.item.destroy' => ['module' => '字典管理', 'action' => '删除字典项'],

        'admin.system.file.group.store' => ['module' => '文件管理', 'action' => '新增文件分组'],
        'admin.system.file.group.update' => ['module' => '文件管理', 'action' => '编辑文件分组'],
        'admin.system.file.group.destroy' => ['module' => '文件管理', 'action' => '删除文件分组'],
        'admin.system.file.list.upload' => ['module' => '文件管理', 'action' => '上传文件'],
        'admin.system.file.list.copy' => ['module' => '文件管理', 'action' => '复制文件'],
        'admin.system.file.list.move' => ['module' => '文件管理', 'action' => '移动文件'],
        'admin.system.file.list.rename' => ['module' => '文件管理', 'action' => '重命名文件'],
        'admin.system.file.list.destroy' => ['module' => '文件管理', 'action' => '删除文件'],
        'admin.system.file.list.batch-destroy' => ['module' => '文件管理', 'action' => '批量删除文件'],
        'admin.system.file.list.restore' => ['module' => '文件管理', 'action' => '恢复文件'],
        'admin.system.file.list.batch-restore' => ['module' => '文件管理', 'action' => '批量恢复文件'],
        'admin.system.file.list.force-destroy' => ['module' => '文件管理', 'action' => '彻底删除文件'],
        'admin.system.file.list.batch-force-destroy' => ['module' => '文件管理', 'action' => '批量彻底删除文件'],
        'admin.system.file.list.clean-trashed' => ['module' => '文件管理', 'action' => '清空文件回收站'],

        'admin.system.config.group.store' => ['module' => '站点设置', 'action' => '新增配置分组'],
        'admin.system.config.group.update' => ['module' => '站点设置', 'action' => '编辑配置分组'],
        'admin.system.config.group.destroy' => ['module' => '站点设置', 'action' => '删除配置分组'],
        'admin.system.config.items.store' => ['module' => '站点设置', 'action' => '新增配置项'],
        'admin.system.config.items.update' => ['module' => '站点设置', 'action' => '编辑配置项'],
        'admin.system.config.items.destroy' => ['module' => '站点设置', 'action' => '删除配置项'],
        'admin.system.config.items.save' => ['module' => '站点设置', 'action' => '保存站点配置'],
        'admin.system.config.items.refresh-cache' => ['module' => '站点设置', 'action' => '刷新配置缓存'],

        'admin.system.notice.store' => ['module' => '通知公告', 'action' => '新增通知公告'],
        'admin.system.notice.update' => ['module' => '通知公告', 'action' => '编辑通知公告'],
        'admin.system.notice.destroy' => ['module' => '通知公告', 'action' => '删除通知公告'],
        'admin.system.notice.batch-destroy' => ['module' => '通知公告', 'action' => '批量删除通知公告'],

        'admin.system.log.login.destroy' => ['module' => '日志管理', 'action' => '删除登录日志'],
        'admin.system.log.login.batch-destroy' => ['module' => '日志管理', 'action' => '批量删除登录日志'],
        'admin.system.log.login.clean' => ['module' => '日志管理', 'action' => '清空登录日志'],
    ];

    /**
     * 返回全部已知的操作模块名称（用于筛选下拉选项）
     *
     * @return list<string>
     */
    public static function knownModules(): array
    {
        $modules = [];

        foreach (self::ROUTE_DESCRIPTIONS as $meta) {
            $modules[$meta['module']] = true;
        }

        return array_keys($modules);
    }

    /**
     * 判断当前请求是否需要记录操作日志
     */
    public function shouldRecord(Request $request): bool
    {
        $method = strtoupper($request->method());

        if (!in_array($method, self::RECORDABLE_METHODS, true)) {
            return false;
        }

        $routeName = (string)($request->route()?->getName() ?? '');

        if ($routeName !== '' && in_array($routeName, self::EXCLUDED_ROUTES, true)) {
            return false;
        }

        return true;
    }

    /**
     * 记录后台管理员操作日志
     */
    public function record(
        Request    $request,
        Admin      $admin,
        ?Response  $response,
        int        $durationMs,
        ?Throwable $exception = null,
    ): OperationLog
    {
        $routeName = (string)($request->route()?->getName() ?? '');
        $meta = $this->resolveMeta($request, $routeName);
        $ip = (string)$request->ip();
        $userAgent = (string)$request->userAgent();
        $params = $this->sanitizeParams($request->all());

        if ($exception !== null) {
            $responseCode = $exception instanceof HttpExceptionInterface
                ? $exception->getStatusCode()
                : Response::HTTP_INTERNAL_SERVER_ERROR;
            $status = OperationLog::STATUS_FAILED;
            $errorMessage = mb_substr($exception->getMessage() ?: $exception::class, 0, 1000);
        } else {
            $responseCode = $response?->getStatusCode() ?? Response::HTTP_OK;
            $status = $responseCode >= 400
                ? OperationLog::STATUS_FAILED
                : OperationLog::STATUS_SUCCESS;
            $errorMessage = $status === OperationLog::STATUS_FAILED && $response !== null
                ? $this->extractErrorMessage($response)
                : null;
        }

        return OperationLog::query()->create([
            'admin_id' => $admin->id,
            'username' => mb_substr($admin->username, 0, 50),
            'nickname' => mb_substr($admin->nickname ?: $admin->username, 0, 50),
            'module' => mb_substr($meta['module'], 0, 64),
            'action' => mb_substr($meta['action'], 0, 100),
            'method' => strtoupper($request->method()),
            'route_name' => mb_substr($routeName, 0, 120),
            'path' => mb_substr('/' . ltrim($request->path(), '/'), 0, 255),
            'ip' => mb_substr($ip, 0, 60),
            'location' => ClientInfoParser::resolveLocation($ip),
            'browser' => ClientInfoParser::parseBrowser($userAgent),
            'os' => ClientInfoParser::parseOs($userAgent),
            'user_agent' => mb_substr($userAgent, 0, 500),
            'request_params' => $params !== [] ? $params : null,
            'response_code' => $responseCode,
            'status' => $status,
            'error_message' => $errorMessage,
            'duration_ms' => max(0, $durationMs),
            'operated_at' => now(),
        ]);
    }

    /**
     * 解析操作所属模块与中文动作说明
     *
     * @return array{module: string, action: string}
     */
    protected function resolveMeta(Request $request, string $routeName): array
    {
        if ($routeName !== '' && isset(self::ROUTE_DESCRIPTIONS[$routeName])) {
            return self::ROUTE_DESCRIPTIONS[$routeName];
        }

        $methodLabel = match (strtoupper($request->method())) {
            'POST' => '提交数据',
            'PUT', 'PATCH' => '更新数据',
            'DELETE' => '删除数据',
            default => '执行操作',
        };

        $target = $routeName !== '' ? $routeName : '/' . ltrim($request->path(), '/');

        return [
            'module' => '系统管理',
            'action' => $methodLabel . ' (' . $target . ')',
        ];
    }

    /**
     * 递归脱敏并规范化请求参数
     *
     * @param array<mixed> $data
     * @return array<mixed>
     */
    protected function sanitizeParams(array $data, int $depth = 0): array
    {
        if ($depth >= 5) {
            return ['...' => 'max depth reached'];
        }

        $sanitized = [];

        foreach ($data as $key => $value) {
            $keyString = (string)$key;

            if ($this->isSensitiveKey($keyString)) {
                $sanitized[$key] = '******';

                continue;
            }

            if ($value instanceof UploadedFile) {
                $sanitized[$key] = [
                    'file_name' => $value->getClientOriginalName(),
                    'size' => $value->getSize(),
                    'mime_type' => $value->getClientMimeType(),
                ];

                continue;
            }

            if (is_array($value)) {
                $sanitized[$key] = $this->sanitizeParams($value, $depth + 1);

                continue;
            }

            if (is_string($value) && mb_strlen($value) > 2000) {
                $sanitized[$key] = mb_substr($value, 0, 2000) . '...(truncated)';

                continue;
            }

            if (is_scalar($value) || $value === null) {
                $sanitized[$key] = $value;
            }
        }

        return $sanitized;
    }

    protected function isSensitiveKey(string $key): bool
    {
        $lower = strtolower($key);

        foreach (self::SENSITIVE_KEYWORDS as $keyword) {
            if (str_contains($lower, $keyword)) {
                return true;
            }
        }

        return false;
    }

    protected function extractErrorMessage(Response $response): string
    {
        $contentType = (string)$response->headers->get('Content-Type', '');

        if ($response instanceof JsonResponse || str_contains($contentType, 'application/json')) {
            $decoded = json_decode((string)$response->getContent(), true);

            if (is_array($decoded)) {
                if (isset($decoded['message']) && is_string($decoded['message']) && trim($decoded['message']) !== '') {
                    return mb_substr(trim($decoded['message']), 0, 1000);
                }

                if (isset($decoded['errors']) && is_array($decoded['errors'])) {
                    $first = reset($decoded['errors']);

                    if (is_array($first) && isset($first[0]) && is_string($first[0])) {
                        return mb_substr($first[0], 0, 1000);
                    }

                    if (is_string($first)) {
                        return mb_substr($first, 0, 1000);
                    }
                }
            }
        }

        return 'HTTP ' . $response->getStatusCode();
    }
}
