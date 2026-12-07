<?php

namespace App\Http\Controllers\Admin\Auth;

use App\Http\Controllers\Controller;
use App\Models\Admins\Admin;
use App\Services\LoginRecordService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    public function __construct(
        private readonly LoginRecordService $loginRecordService,
    ) {}

    /**
     * Show the admin login screen.
     */
    public function create(): Response
    {
        return Inertia::render('admin/auth/login');
    }

    /**
     * Handle an incoming admin authentication request.
     *
     * @throws ValidationException
     */
    public function store(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        $admin = Admin::query()->where('email', $credentials['email'])->first();

        if ($admin instanceof Admin && $admin->status !== 1) {
            $this->loginRecordService->record($request, $admin, $credentials['email'], false, '账号已停用');

            throw ValidationException::withMessages([
                'email' => '该管理员账号已被停用。',
            ]);
        }

        if (! Auth::guard('admin')->attempt($credentials, $request->boolean('remember'))) {
            $this->loginRecordService->record($request, $admin, $credentials['email'], false, '账号或密码错误');

            throw ValidationException::withMessages([
                'email' => __('auth.failed'),
            ]);
        }

        $authenticatedAdmin = Auth::guard('admin')->user();

        if ($authenticatedAdmin instanceof Admin) {
            $authenticatedAdmin->forceFill([
                'login_ip' => (string) $request->ip(),
                'login_time' => now(),
            ])->save();

            $this->loginRecordService->record($request, $authenticatedAdmin, $credentials['email'], true, '登录成功');
        }

        $request->session()->regenerate();

        return redirect()->intended(route('admin.dashboard'));
    }

    /**
     * Destroy the authenticated admin session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('admin')->logout();

        $request->session()->regenerate();

        return redirect()->route('admin.login');
    }
}
