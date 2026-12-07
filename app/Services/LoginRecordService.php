<?php

namespace App\Services;

use App\Models\Admins\Admin;
use App\Models\Admins\LoginRecord;
use Illuminate\Http\Request;

class LoginRecordService
{
    /**
     * 记录管理员登录日志（status: '0' 成功, '1' 失败）
     */
    public function record(Request $request, ?Admin $admin, string $identifier, bool $success, string $message): LoginRecord
    {
        $ip = (string) $request->ip();
        $userAgent = (string) $request->userAgent();

        return LoginRecord::query()->create([
            'username' => $admin !== null ? $admin->username : mb_substr($identifier, 0, 20),
            'user_id' => $admin !== null ? $admin->id : 0,
            'ipaddr' => $ip,
            'login_location' => $this->resolveLocation($ip),
            'browser' => $this->parseBrowser($userAgent),
            'os' => $this->parseOs($userAgent),
            'status' => $success ? '0' : '1',
            'msg' => $message,
            'login_time' => now(),
        ]);
    }

    protected function resolveLocation(string $ip): string
    {
        if (in_array($ip, ['127.0.0.1', '::1', 'localhost', ''], true)) {
            return '本地';
        }

        return '未知';
    }

    protected function parseBrowser(string $userAgent): string
    {
        return match (true) {
            str_contains($userAgent, 'Edg') => 'Edge',
            str_contains($userAgent, 'Firefox') => 'Firefox',
            str_contains($userAgent, 'Chrome') => 'Chrome',
            str_contains($userAgent, 'Safari') => 'Safari',
            str_contains($userAgent, 'MSIE'), str_contains($userAgent, 'Trident') => 'IE',
            default => 'Unknown',
        };
    }

    protected function parseOs(string $userAgent): string
    {
        return match (true) {
            str_contains($userAgent, 'Windows') => 'Windows',
            str_contains($userAgent, 'Android') => 'Android',
            str_contains($userAgent, 'iPhone'), str_contains($userAgent, 'iPad') => 'iOS',
            str_contains($userAgent, 'Macintosh'), str_contains($userAgent, 'Mac OS') => 'Mac OS',
            str_contains($userAgent, 'Linux') => 'Linux',
            default => 'Unknown',
        };
    }
}
