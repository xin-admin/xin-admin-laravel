<?php

namespace App\Services;

use App\Models\Admins\Admin;
use App\Models\Admins\LoginRecord;
use App\Support\ClientInfoParser;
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
            'login_location' => ClientInfoParser::resolveLocation($ip),
            'browser' => ClientInfoParser::parseBrowser($userAgent),
            'os' => ClientInfoParser::parseOs($userAgent),
            'status' => $success ? LoginRecord::STATUS_SUCCESS : LoginRecord::STATUS_FAILED,
            'msg' => $message,
            'login_time' => now(),
        ]);
    }
}
