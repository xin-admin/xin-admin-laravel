# XinAdmin V3 Architecture & Conventions

XinAdmin V3 is a full-stack admin & user application built on Laravel 13, Inertia.js v3, React 19, Ant Design v6, Tailwind CSS v4, Laravel Fortify (with 2FA & WebAuthn Passkeys), Laravel Reverb, and Laravel Wayfinder.

## Dual-Guard Architecture

- **`admin` guard (`App\Models\Admins\Admin`, table `admins`)**: Session-based backend administration mounted under `/admin` with route name prefix `admin.` in `routes/admin.php` (registered in `bootstrap/app.php`). Rate limited via `throttle:admin-login`.
- **`web` guard (`App\Models\User`, table `users`)**: Session-based frontend member portal powered by Laravel Fortify (`routes/web.php`, `routes/settings.php`), supporting registration, email verification, password reset, TOTP 2FA, and Passkeys.
- Never mix guards: always resolve the current admin via `$request->user('admin')` or `Auth::guard('admin')`.
- Guest/authenticated redirects in `bootstrap/app.php` automatically branch on `admin` / `admin/*` vs frontend routes.

## RBAC & Permissions

- `App\Enums\AdminPermission` is the single source of truth for all admin permissions (`label()`, `groupKey()`, `groupLabel()`, `allValues()`, `tree()`). Whenever adding a new admin module or action, add enum cases here first.
- Enforce permissions on both page routes (`Route::inertia(...)`) and data routes using the `admin.permission:<permission>` middleware alias (`App\Http\Middleware\EnsureAdminHasPermission`), passing `AdminPermission::<Case>->value`.
- Admin `id === 1` (`$admin->isSuperAdmin()`) has all permissions implicitly and must be protected against deletion.
- `HandleInertiaRequests` shares `auth.admin` and `auth.adminAccess` globally. On the frontend, check permissions via `useAdminAuth()` (`can('...')`, `isSuperAdmin`), and gate sidebar navigation items declaratively via the `can` property in `resources/js/layouts/admin-menu.tsx`.

## Backend Architecture & Conventions

- **Directory layout**:
    - Domain models are grouped under `app/Models/Admins/` (admin auth, roles, departments, login records) and `app/Models/System/` (dicts, files, site config, notices).
    - Admin controllers live in `app/Http/Controllers/Admin/`; Form Requests live in `app/Http/Requests/Admin/`.
    - No repository layer: controllers query Eloquent directly and delegate reusable or multi-step domain logic to `app/Services/` (`SysFileService`, `SiteConfigService`, `LoginRecordService`) and helpers in `app/Support/` (`TreeBuilder`, `BoostExtraMcpSync`).
- **Eloquent models**: Use Laravel 13 PHP attributes (`#[Fillable]`, `#[Hidden]`, `#[Appends]`, `#[UseFactory]`), the `casts(): array` method, and `Attribute::make(...)` accessors.
- **Admin table queries & JSON responses**:
    - Use the `App\Http\Controllers\Admin\Concerns\AppliesTableQuery` trait (`applyTableQuery()` + `paginateTable()`) for paginated admin lists.
    - Paginated responses follow `{ data, total, pageSize, current }`; standard mutations return `{ message, data? }` (`201` for create, `200` for update/delete, `422` for domain validation errors).
    - Always whitelist sortable/filterable columns when exposing user-supplied `sorter` or `filter` parameters.
- **Files & Site Config**:
    - Store uploaded files through `SysFileService` using Laravel's default `Storage` disk (do not hardcode disk names in `sys_file`).
    - Read and write dynamic site settings via `SiteConfigService::get()` / `batchSave()` / `refresh()` (backed by request-level memoization and the `site_config` cache key).
- **Real-time Broadcasting**:
    - Admin real-time updates use Laravel Reverb on private channels authorized with `['guards' => ['admin']]` in `routes/channels.php` (e.g., `admin.notices` with `AdminNoticeChanged` implementing `ShouldBroadcastNow`).
    - Wrap `event(...)` broadcasts in `try/catch` with `Log::warning` so business writes succeed even when local Reverb is not running.

## Frontend Architecture & Conventions

- **Persistent Layouts**: Centralized in `resources/js/app.tsx` by page path prefix (`admin/auth/*` -> `AdminAuthLayout`, `admin/*` -> `AdminLayout`, `app/auth/*` -> `AppAuthLayout`, `app/settings/*` -> `[AppLayout, SettingsLayout]`, `app/*` -> `AppLayout`). Do not manually wrap pages in layout components.
- **Hybrid Inertia + JSON Pattern**:
    - Navigate between admin pages via Inertia (`Route::inertia` / `router.visit` / `<Link>`).
    - Perform admin CRUD, table loading, and file uploads via `adminHttp` (`resources/js/lib/admin-http.ts`, native `fetch` with `X-XSRF-TOKEN` and `AdminApiError`) using Wayfinder action/route URLs (`@/actions/...`, `@/routes/...`) — never hardcode URL strings.
- **Reusable Admin Building Blocks**: Always check and reuse existing hooks and components before writing new ones:
    - Hooks: `useAdminAuth`, `useAdminTable`, `useDict` (module-level cached dictionary store), `useAppearance`, `useFlashToast`.
    - Components (`@/components/admin`): `TableToolbar`, `useTableColumns`, `TableActions`, `DictSelect`, `DictTag`, `AdminSelector`, `FileUploader`, `ImageUploader`.
    - Types: Shared admin API/record types belong in `resources/js/types/admin.ts` (re-exported via `@/types`).
- **Admin Navigation & Layout**: Register new admin pages in `resources/js/layouts/admin-menu.tsx` using Wayfinder route helpers and matching `can` permission keys. The layout supports 4 modes (`side`, `top`, `mix`, `columns`) and live theme preferences via `AdminLayoutProvider`.

## Quality & Verification Commands

- **PHP**: `vendor/bin/pint --dirty --format agent` (code style), `composer types:check` (Larastan level 5), `php artisan test --compact` (Pest 4 feature/unit tests).
- **Frontend**: `pnpm run check` (Vite+ type-aware lint & format), `pnpm run types:check` (`tsc --noEmit`), `pnpm run build`.
- **Boost Sync**: After editing `.ai/guidelines/*.md`, run `php artisan boost:update` to regenerate `AGENTS.md` (and sync extra MCP servers via `BoostExtraMcpSync`).
