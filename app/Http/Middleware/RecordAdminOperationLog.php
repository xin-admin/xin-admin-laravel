<?php

namespace App\Http\Middleware;

use App\Models\Admins\Admin;
use App\Services\OperationLogService;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class RecordAdminOperationLog
{
    public function __construct(
        private readonly OperationLogService $operationLogService,
    )
    {
    }

    /**
     * Handle an incoming request.
     *
     * @param Closure(Request): Response $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $admin = $request->user('admin');

        if (!$admin instanceof Admin || !$this->operationLogService->shouldRecord($request)) {
            return $next($request);
        }

        $startedAt = hrtime(true);

        try {
            $response = $next($request);
        } catch (Throwable $exception) {
            $this->safeRecord($request, $admin, null, $startedAt, $exception);

            throw $exception;
        }

        $this->safeRecord($request, $admin, $response, $startedAt);

        return $response;
    }

    private function safeRecord(
        Request    $request,
        Admin      $admin,
        ?Response  $response,
        int        $startedAt,
        ?Throwable $exception = null,
    ): void
    {
        try {
            $durationMs = (int)round((hrtime(true) - $startedAt) / 1_000_000);
            $this->operationLogService->record($request, $admin, $response, $durationMs, $exception);
        } catch (Throwable $logException) {
            Log::warning('Failed to record admin operation log', [
                'route' => $request->route()?->getName(),
                'path' => $request->path(),
                'error' => $logException->getMessage(),
            ]);
        }
    }
}
