<?php

namespace App\Http\Middleware;

use App\Models\Admins\Admin;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminHasPermission
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next, string $permission): Response
    {
        $admin = $request->user('admin');

        if (! $admin instanceof Admin) {
            return response()->json([
                'message' => 'Unauthenticated.',
            ], Response::HTTP_UNAUTHORIZED);
        }

        if ($admin->status !== 1) {
            return response()->json([
                'message' => '账号已被停用。',
            ], Response::HTTP_FORBIDDEN);
        }

        if (! $admin->hasPermission($permission)) {
            return response()->json([
                'message' => '没有操作权限。',
            ], Response::HTTP_FORBIDDEN);
        }

        return $next($request);
    }
}
