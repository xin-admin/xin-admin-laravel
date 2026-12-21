<?php

namespace App\Providers;

use App\Services\SiteConfigService;
use App\Support\BoostExtraMcpSync;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\URL;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Console\Events\CommandFinished;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\View;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\View\View as IlluminateView;
use Laravel\Boost\Install\AgentsDetector;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureHttps();
        $this->configureDefaults();
        $this->configureRateLimiting();
        $this->configureViewComposers();
        $this->configureBoostExtraMcpServers();
    }

    /**
     * Share normalized site configuration with the root Inertia Blade template.
     */
    protected function configureViewComposers(): void
    {
        View::composer('app', function (IlluminateView $view): void {
            $view->with('siteConfig', SiteConfigService::webConfig());
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }

    /**
     * Configure rate limiting for the admin authentication routes.
     */
    protected function configureRateLimiting(): void
    {
        RateLimiter::for('admin-login', function (Request $request) {
            $throttleKey = Str::transliterate(Str::lower($request->input('email')).'|'.$request->ip());

            return Limit::perMinute(5)->by($throttleKey);
        });
    }

    /**
     * Automatically sync configured extra MCP servers after Boost install/update commands.
     */
    protected function configureBoostExtraMcpServers(): void
    {
        if (! $this->app->runningInConsole() || ! class_exists(AgentsDetector::class)) {
            return;
        }

        Event::listen(CommandFinished::class, function (CommandFinished $event): void {
            if (! BoostExtraMcpSync::shouldHandle($event)) {
                return;
            }

            $this->app->make(BoostExtraMcpSync::class)->handle($event);
        });
    }

    /**
     * Force HTTPS URL generation in production behind a reverse proxy.
     */
    protected function configureHttps(): void
    {
        if (app()->isProduction()) {
            URL::forceScheme('https');
        }
    }
}
