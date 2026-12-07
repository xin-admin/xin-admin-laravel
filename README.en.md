<div align="center">

# XinAdmin V4

**A Modern Full-Stack Enterprise Admin & Application Framework Built with Laravel 13, Inertia.js v3, React 19, and Ant Design v6**

[![PHP](https://img.shields.io/badge/PHP-8.3%2B-777BB4?logo=php&logoColor=white)](https://www.php.net/)
[![Laravel](https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white)](https://laravel.com/)
[![Inertia.js](https://img.shields.io/badge/Inertia.js-v3-9553E9)](https://inertiajs.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Ant Design](https://img.shields.io/badge/Ant%20Design-v6-0170FE?logo=antdesign&logoColor=white)](https://ant.design/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](#license)

[简体中文](./README.md) · **English**

[Website](https://xinadmin.cn) · [Live Demo](https://demo.xinadmin.cn) · [GitHub](https://github.com/xin-admin/xin-admin-laravel)

</div>

---

## Overview

**XinAdmin V4** is the next-generation full-stack administration framework in the XinAdmin ecosystem. Rebuilt on **Laravel 13 + Inertia.js v3 + React 19 + Ant Design v6**, V3 delivers a crisp SPA user experience without the boilerplate of maintaining a disconnected REST API layer, while **Laravel Wayfinder** provides end-to-end TypeScript route and controller action type safety.

Out of the box, XinAdmin V4 ships with a **dual-guard authentication architecture**, an **enum-driven RBAC permission system**, a **4-mode admin layout and live theme engine**, **WebSocket real-time notices powered by Laravel Reverb**, and an **AI-native workflow** backed by **Laravel Boost** and the **Ant Design MCP Server**.

## Key Highlights

- **Dual-Guard Isolation**: Clean separation between the `admin` guard (`/admin`, `App\Models\Admins\Admin`) and the `web` guard (frontend member portal powered by Laravel Fortify) across sessions, models, routes, and auth redirects.
- **Single-Source-of-Truth RBAC**: All permissions, labels, and module trees are defined centrally in `App\Enums\AdminPermission`. Enforced on the backend via `admin.permission` middleware and on the frontend via `useAdminAuth()` and declarative `can` guards in `admin-menu.tsx`.
- **Flexible Admin Layout & Theme Engine**: Switch live between **Side (`side`), Top (`top`), Mix (`mix`), and Columns (`columns`)** layouts, light/dark appearance, primary brand colors, compact density, border-radius presets, mobile drawer navigation, and global menu search.
- **Unified Table Queries & Reusable Admin Components**: Standardized server-side filtering, keyword search, sorting, and pagination via `AppliesTableQuery`, paired with `useAdminTable`, `useDict`, `TableToolbar`, `TableActions`, `DictSelect`, `DictTag`, `AdminSelector`, `FileUploader`, and `ImageUploader`.
- **Real-Time Notices with Reverb**: Private channel broadcasting (`admin.notices`) via Laravel Reverb and `@laravel/echo-react` pushes announcement updates directly to the header notification bell, with graceful fallback logging if Reverb is offline locally.
- **Modern Frontend Security**: Built-in registration, email verification, password reset, TOTP Two-Factor Authentication (2FA), and WebAuthn Passkeys via Laravel Fortify.
- **AI-Native Engineering**: Pre-configured with Laravel Boost (`AGENTS.md`, `.ai/guidelines/`, `.agents/skills/`) and automatic Ant Design MCP syncing (`BoostExtraMcpSync`).

## Built-in Modules

### Admin Panel (`/admin`)

| Module             | Route(s)                         | Capabilities                                                                                                                 |
| :----------------- | :------------------------------- | :--------------------------------------------------------------------------------------------------------------------------- |
| **Auth & Profile** | `/admin/login`, `/admin/profile` | Rate-limited admin login, login audit logs, profile & password updates, avatar upload                                        |
| **Dashboard**      | `/admin/dashboard`               | Admin workbench and overview                                                                                                 |
| **Members**        | `/admin/members`                 | Frontend user CRUD, password reset, disable 2FA, passkey count inspection                                                    |
| **Admin Users**    | `/admin/users`                   | Admin CRUD (soft deletes), password reset, multi-role & department assignment                                                |
| **Departments**    | `/admin/depts`                   | Hierarchical department tree management and member listing                                                                   |
| **Roles & RBAC**   | `/admin/roles`                   | Role CRUD, status toggling, permission tree assignment, role members                                                         |
| **Dictionaries**   | `/admin/dicts`                   | Dictionary & item CRUD, shared client-side cache (`useDict`), `<DictSelect>` & `<DictTag>`                                   |
| **File Manager**   | `/admin/files`                   | Tree file groups, multi-type uploads, move/copy/rename/download, soft-delete recycle bin & batch purge                       |
| **Site Config**    | `/admin/configs`                 | Config groups & typed fields (`Input`, `TextArea`, `InputNumber`, `Switch`, `Radio`, `Checkbox`), batch save & cache refresh |
| **Notices**        | `/admin/notices`                 | Notice & announcement CRUD, batch delete, real-time Reverb push & header bell popover                                        |
| **Component Demo** | `/admin/demo/components`         | Interactive showcase of built-in admin UI components                                                                         |

### Member Portal (`/`)

- **Authentication**: Registration, login, forgot/reset password, email verification
- **Account & Security Settings**: Profile management, password updates, TOTP 2FA with recovery codes, WebAuthn Passkeys, and light/dark appearance preferences

## Tech Stack

| Layer                 | Technology                                                     | Version                           |
| :-------------------- | :------------------------------------------------------------- | :-------------------------------- |
| **Backend**           | PHP / Laravel                                                  | `^8.3` / `^13.17`                 |
| **Full-Stack Bridge** | Inertia.js (`inertia-laravel` & `@inertiajs/react`)            | `^3.0`                            |
| **Typed Routing**     | Laravel Wayfinder                                              | `^0.1.14`                         |
| **Auth & Security**   | Laravel Fortify / `@laravel/passkeys`                          | `^1.37` / `^0.2`                  |
| **Real-Time**         | Laravel Reverb / `@laravel/echo-react`                         | `^1.14` / `^2.6`                  |
| **Frontend**          | React / TypeScript                                             | `^19.2` / `^5.7`                  |
| **UI & Styling**      | Ant Design / `@ant-design/icons` / `antd-style` / Tailwind CSS | `^6.7` / `^6.3` / `^4.1` / `^4.0` |
| **Build Tooling**     | Vite+ (`vite-plus` with React Compiler)                        | `1.8.0`                           |
| **Testing & QA**      | Pest 4 / Larastan (Level 5) / Laravel Pint / Vite+ Check       | `^4.7` / `^3.9` / `^1.27`         |

## Directory Structure

```text
.
├── .ai/                              # Project AI guidelines & skills (compiled into AGENTS.md via Boost)
│   ├── guidelines/
│   │   ├── antd.md                   # Ant Design v6 rules & MCP conventions
│   │   └── xinadmin.md               # XinAdmin V4 architecture & coding conventions
│   └── skills/                       # Project-specific skills
├── .agents/skills/                   # Domain skills synced by Laravel Boost
├── app/
│   ├── Actions/Fortify/              # Fortify frontend auth actions
│   ├── Enums/                        # AdminPermission / FileType / SiteConfigType
│   ├── Events/                       # Broadcast events (e.g., AdminNoticeChanged)
│   ├── Http/
│   │   ├── Controllers/Admin/        # Admin controllers (incl. Concerns/AppliesTableQuery)
│   │   ├── Controllers/Settings/     # Member settings controllers
│   │   ├── Middleware/               # EnsureAdminHasPermission / HandleInertiaRequests / HandleAppearance
│   │   └── Requests/                 # Admin & Settings Form Requests
│   ├── Models/
│   │   ├── Admins/                   # Admin / Dept / Role / RolePermission / LoginRecord
│   │   ├── System/                   # Dict / DictItem / FileGroup / SysFile / SiteConfig* / Notice
│   │   └── User.php                  # Member model
│   ├── Services/                     # SysFileService / SiteConfigService / LoginRecordService
│   └── Support/                      # TreeBuilder / BoostExtraMcpSync
├── database/
│   ├── factories/                    # Model factories
│   ├── migrations/                   # Database migrations
│   └── seeders/                      # DatabaseSeeder / AdminSystemSeeder / SystemDataSeeder
├── resources/js/
│   ├── actions/ & routes/            # Auto-generated Wayfinder bindings (do not edit manually)
│   ├── components/admin/             # Reusable admin UI components
│   ├── hooks/                        # useAdminAuth / useAdminTable / useDict / useAppearance, etc.
│   ├── layouts/                      # AdminLayout (4 modes + theme drawer) / AppLayout / SettingsLayout
│   ├── lib/admin-http.ts             # Admin fetch client (CSRF & AdminApiError)
│   ├── pages/admin/                  # Admin panel Inertia pages
│   ├── pages/app/                    # Member portal & auth pages
│   └── types/                        # Shared TypeScript definitions
├── routes/
│   ├── admin.php                     # Admin routes (/admin, named admin.*)
│   ├── web.php & settings.php        # Frontend & settings routes
│   └── channels.php                  # Reverb broadcast channel authorization
├── tests/                            # Pest 4 feature & unit tests
├── AGENTS.md                         # Consolidated AI guidelines (generated by php artisan boost:update)
└── README.md / README.en.md          # Bilingual project documentation
```

## Quick Start

### Prerequisites

- PHP `>= 8.3` with standard Laravel extensions
- Composer `>= 2.x`
- Node.js `>= 20` and `pnpm` (or `npm`)
- SQLite (default out of the box), MySQL, or PostgreSQL

### Installation

```bash
# 1. Install PHP and Node dependencies
composer install
pnpm install

# 2. Configure environment and generate application key
cp .env.example .env
php artisan key:generate

# 3. Run migrations and seed demo data (uses SQLite by default)
php artisan migrate --seed

# 4. Link public storage (required for file previews and avatars)
php artisan storage:link
```

### Running Locally

```bash
# Start Laravel and Vite dev servers
composer dev

# (Optional) For real-time WebSocket notices, set BROADCAST_CONNECTION=reverb
# and configure REVERB_* variables in .env, then run:
php artisan reverb:start
```

### Default Seeded Accounts

After running `php artisan migrate --seed`, the following demo accounts are available:

| Portal                     | Role / Purpose                   | Email                 | Password   |
| :------------------------- | :------------------------------- | :-------------------- | :--------- |
| Admin Panel `/admin/login` | Super Admin (full permissions)   | `admin@example.com`   | `password` |
| Admin Panel `/admin/login` | Finance Admin (scoped RBAC demo) | `finance@example.com` | `password` |
| Member Portal `/login`     | Standard Member                  | `test@example.com`    | `password` |

## Common Commands

```bash
# Frontend development & builds
pnpm run dev                 # Start Vite+ dev server
pnpm run build               # Production build
pnpm run build:ssr           # Production build with SSR

# Frontend linting & type checking
pnpm run check               # Vite+ type-aware lint & format check
pnpm run check:fix           # Auto-fix formatting & lint issues
pnpm run types:check         # TypeScript check (tsc --noEmit)

# Backend formatting, static analysis & tests
composer lint                # Format PHP code with Laravel Pint
composer types:check         # Run Larastan / PHPStan (Level 5)
php artisan test --compact   # Run Pest test suite
composer ci:check            # Run all frontend & backend checks and tests

# AI guidelines sync
php artisan boost:update     # Compile .ai/guidelines/*.md into AGENTS.md & sync MCP servers
```

## AI-Assisted Development

This repository is structured for AI coding agents (Antigravity, Claude Code, Cursor, etc.):

- **Authoritative Guidelines**: Project conventions live in [.ai/guidelines/xinadmin.md](./.ai/guidelines/xinadmin.md) and [.ai/guidelines/antd.md](./.ai/guidelines/antd.md).
- **Consolidated Entry**: After editing guidelines, run `php artisan boost:update` to regenerate [AGENTS.md](./AGENTS.md) and sync the `antd` MCP server automatically.
- **Domain Skills**: `.agents/skills/` ships curated skills for Laravel, Inertia React, Ant Design v6, Fortify, Echo, Wayfinder, Tailwind CSS, and Pest testing.

## License

XinAdmin V4 is open-sourced software licensed under the [MIT License](https://opensource.org/licenses/MIT).
