<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\SiteConfigService;
use Illuminate\Http\JsonResponse;

class SiteConfigController extends Controller
{
    /**
     * 获取网站公开配置（web 分组）
     */
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => SiteConfigService::get('web', []),
        ]);
    }
}
