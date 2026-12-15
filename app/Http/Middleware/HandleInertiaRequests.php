<?php

namespace App\Http\Middleware;

use App\Models\Admins\Admin;
use App\Services\SiteConfigService;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $admin = $request->user('admin');
        $siteConfig = SiteConfigService::webConfig();

        return [
            ...parent::share($request),
            'name' => $siteConfig['title'],
            'siteConfig' => $siteConfig,
            'auth' => [
                'user' => $request->user(),
                'admin' => $admin,
                'adminAccess' => $admin instanceof Admin ? $admin->access() : [],
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
