<?php

namespace App\Support;

class ClientInfoParser
{
    public static function resolveLocation(string $ip): string
    {
        if (in_array($ip, ['127.0.0.1', '::1', 'localhost', ''], true)) {
            return '本地';
        }

        if (
            filter_var($ip, FILTER_VALIDATE_IP) !== false
            && filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false
        ) {
            return '内网';
        }

        return '未知';
    }

    public static function parseBrowser(string $userAgent): string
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

    public static function parseOs(string $userAgent): string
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
