<div align="center">

# XinAdmin V4

**基于 Laravel 13 + Inertia.js v3 + React 19 + Ant Design v6 的现代全栈中后台快速开发框架**

[![PHP](https://img.shields.io/badge/PHP-8.3%2B-777BB4?logo=php&logoColor=white)](https://www.php.net/)
[![Laravel](https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white)](https://laravel.com/)
[![Inertia.js](https://img.shields.io/badge/Inertia.js-v3-9553E9)](https://inertiajs.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Ant Design](https://img.shields.io/badge/Ant%20Design-v6-0170FE?logo=antdesign&logoColor=white)](https://ant.design/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](#开源协议)

**简体中文** · [English](./README.en.md)

[官方网站](https://xinadmin.cn) · [在线演示](https://demo.xinadmin.cn) · [GitHub](https://github.com/xin-admin/xin-admin-laravel)

</div>

---

## 项目简介

**XinAdmin V4** 是 XinAdmin 新一代全栈中后台开发框架。与传统前后端完全分离的架构不同，V3 采用 **Laravel 13 + Inertia.js v3 + React 19 + Ant Design v6** 的现代全栈方案：保留单页应用（SPA）的流畅交互与组件化体验，同时通过 **Laravel Wayfinder** 实现从后端控制器/路由到前端 TypeScript 的端到端类型安全。

框架内置**前后台双 Guard 认证体系**、**枚举驱动的细粒度 RBAC 权限系统**、**四种可实时切换的后台导航布局与主题引擎**，以及基于 **Laravel Reverb** 的 WebSocket 实时通知推送，同时深度集成 **Laravel Boost** 与 **Ant Design MCP**，开箱支持 AI 辅助开发工作流。

## 核心亮点

- **前后台双 Guard 隔离架构**：`admin`（后台管理员，挂载于 `/admin`）与 `web`（前台会员，基于 Laravel Fortify）会话、模型、路由与重定向完全解耦。
- **单一数据源的 RBAC 权限体系**：以 `App\Enums\AdminPermission` 枚举统一维护权限标识、中文名称与模块权限树；后端通过 `admin.permission` 中间件校验，前端通过 `useAdminAuth()` 与 `admin-menu.tsx` 实现菜单与按钮级权限控制。
- **现代化后台布局与主题引擎**：支持 **侧边（side）/ 顶部（top）/ 混合（mix）/ 双栏（columns）** 四种导航布局、亮/暗色模式、品牌主色、紧凑密度、圆角风格实时切换，以及移动端抽屉菜单与全局菜单检索。
- **统一表格查询与可复用业务组件**：后端提供 `AppliesTableQuery` Trait 统一处理筛选、搜索、排序与分页；前端配套 `useAdminTable`、`useDict`、`TableToolbar`、`TableActions`、`DictSelect`、`DictTag`、`AdminSelector`、`FileUploader`、`ImageUploader` 等高复用组件。
- **实时 WebSocket 通知公告**：集成 Laravel Reverb 与 `@laravel/echo-react`，通过私有频道 `admin.notices` 实时推送公告变更至顶栏通知铃铛；当本地未启动 Reverb 时自动优雅降级，不阻断业务保存。
- **前台会员安全能力开箱即用**：基于 Laravel Fortify 提供注册、邮箱验证、密码重置、TOTP 双因素认证（2FA）与 WebAuthn Passkeys 无密码登录。
- **AI 原生开发体验**：内置 Laravel Boost（`AGENTS.md`、`.ai/guidelines/`、`.agents/skills/`）及 Ant Design v6 MCP 自动同步（`BoostExtraMcpSync`），开箱提供高质量的 AI 编码上下文。

## 内置功能模块

### 管理后台（`/admin`）

| 模块               | 路由                             | 主要能力                                                                                                    |
| :----------------- | :------------------------------- | :---------------------------------------------------------------------------------------------------------- |
| **认证与个人中心** | `/admin/login`、`/admin/profile` | 管理员邮箱登录（限流保护）、登录日志记录、资料与密码修改、头像上传                                          |
| **仪表盘**         | `/admin/dashboard`               | 后台工作台与核心概览                                                                                        |
| **前台用户管理**   | `/admin/members`                 | 前台会员 CRUD、密码重置、关闭 2FA、Passkeys 数量查看                                                        |
| **管理员管理**     | `/admin/users`                   | 管理员 CRUD（支持软删除）、重置密码、多角色分配、部门归属                                                   |
| **部门管理**       | `/admin/depts`                   | 树形组织架构管理、部门成员查看                                                                              |
| **角色管理**       | `/admin/roles`                   | 角色 CRUD、启用/停用切换、树形权限分配、角色成员查看                                                        |
| **字典管理**       | `/admin/dicts`                   | 数据字典与字典项 CRUD、前端内存缓存与标签/选择器联动                                                        |
| **文件管理**       | `/admin/files`                   | 树形文件分组、多类型文件上传、移动/复制/重命名/下载、回收站恢复与彻底清理                                   |
| **站点设置**       | `/admin/configs`                 | 配置分组与动态配置项（支持 Input / TextArea / InputNumber / Switch / Radio / Checkbox）、批量保存与缓存刷新 |
| **通知公告**       | `/admin/notices`                 | 通知与公告 CRUD、批量删除、Reverb 实时推送与顶栏通知铃铛                                                    |
| **组件示例**       | `/admin/demo/components`         | 内置业务组件（表格工具栏、字典组件、上传器、选择器等）交互演示                                              |

### 前台会员端（`/`）

- **账号认证**：注册、登录、找回/重置密码、邮箱验证
- **安全设置**：个人资料更新、修改密码、TOTP 双因素认证（含恢复码）、WebAuthn Passkeys 管理、外观主题切换

## 技术栈

| 分类               | 技术 / 工具                                                    | 版本                              |
| :----------------- | :------------------------------------------------------------- | :-------------------------------- |
| **后端框架**       | PHP / Laravel                                                  | `^8.3` / `^13.17`                 |
| **全栈桥接**       | Inertia.js (`inertia-laravel` & `@inertiajs/react`)            | `^3.0`                            |
| **类型路由**       | Laravel Wayfinder                                              | `^0.1.14`                         |
| **认证与安全**     | Laravel Fortify / `@laravel/passkeys`                          | `^1.37` / `^0.2`                  |
| **实时通信**       | Laravel Reverb / `@laravel/echo-react`                         | `^1.14` / `^2.6`                  |
| **前端框架**       | React / TypeScript                                             | `^19.2` / `^5.7`                  |
| **UI 与样式**      | Ant Design / `@ant-design/icons` / `antd-style` / Tailwind CSS | `^6.7` / `^6.3` / `^4.1` / `^4.0` |
| **构建工具**       | Vite+ (`vite-plus`, 启用 React Compiler)                       | `1.8.0`                           |
| **代码质量与测试** | Pest 4 / Larastan (Level 5) / Laravel Pint / Vite+ Check       | `^4.7` / `^3.9` / `^1.27`         |

## 目录结构

```text
.
├── .ai/                              # 自定义 AI 规范与技能（经 Boost 同步至 AGENTS.md）
│   ├── guidelines/
│   │   ├── antd.md                   # Ant Design v6 开发规范
│   │   └── xinadmin.md               # XinAdmin V4 架构与约定规范
│   └── skills/                       # 项目自定义技能
├── .agents/skills/                   # Laravel Boost 同步的领域技能
├── app/
│   ├── Actions/Fortify/              # Fortify 前台认证 Action
│   ├── Enums/                        # AdminPermission / FileType / SiteConfigType 枚举
│   ├── Events/                       # 广播事件（如 AdminNoticeChanged）
│   ├── Http/
│   │   ├── Controllers/Admin/        # 后台控制器（含 Concerns/AppliesTableQuery）
│   │   ├── Controllers/Settings/     # 前台用户设置控制器
│   │   ├── Middleware/               # EnsureAdminHasPermission / HandleInertiaRequests / HandleAppearance
│   │   └── Requests/                 # Admin & Settings 表单请求验证
│   ├── Models/
│   │   ├── Admins/                   # Admin / Dept / Role / RolePermission / LoginRecord
│   │   ├── System/                   # Dict / DictItem / FileGroup / SysFile / SiteConfig* / Notice
│   │   └── User.php                  # 前台用户模型
│   ├── Services/                     # SysFileService / SiteConfigService / LoginRecordService
│   └── Support/                      # TreeBuilder / BoostExtraMcpSync
├── database/
│   ├── factories/                    # 模型工厂
│   ├── migrations/                   # 数据库迁移
│   └── seeders/                      # DatabaseSeeder / AdminSystemSeeder / SystemDataSeeder
├── resources/js/
│   ├── actions/ & routes/            # Wayfinder 自动生成的类型安全路由与 Action（勿手改）
│   ├── components/admin/             # 后台可复用组件（TableToolbar / TableActions / Dict* / Uploader 等）
│   ├── hooks/                        # useAdminAuth / useAdminTable / useDict / useAppearance 等
│   ├── layouts/                      # AdminLayout（含 4 种布局与主题抽屉）/ AppLayout / SettingsLayout
│   ├── lib/admin-http.ts             # 后台统一 HTTP 客户端（原生 fetch + CSRF + 错误处理）
│   ├── pages/admin/                  # 管理后台页面
│   ├── pages/app/                    # 前台用户与认证页面
│   └── types/                        # TypeScript 共享类型定义
├── routes/
│   ├── admin.php                     # 后台路由（前缀 /admin，名称 admin.*）
│   ├── web.php & settings.php        # 前台路由与设置路由
│   └── channels.php                  # Reverb 广播频道授权
├── tests/                            # Pest 4 功能测试与单元测试
├── AGENTS.md                         # AI 助手统一入口规范（由 php artisan boost:update 生成）
└── README.md / README.en.md          # 中英文项目文档
```

## 快速开始

### 环境要求

- PHP `>= 8.3`（已安装常见 Laravel 扩展）
- Composer `>= 2.x`
- Node.js `>= 20` 与 `pnpm`（或 `npm`）
- SQLite（默认开箱即用）或 MySQL / PostgreSQL

### 安装步骤

```bash
# 1. 安装后端与前端依赖
composer install
pnpm install

# 2. 初始化环境变量并生成应用密钥
cp .env.example .env
php artisan key:generate

# 3. 执行数据库迁移并填充初始演示数据（默认使用 SQLite）
php artisan migrate --seed

# 4. 创建存储软链接（文件管理与头像预览需要）
php artisan storage:link
```

### 启动开发服务

```bash
# 启动 Laravel 开发服务（含 Vite 热更新等）
composer dev

# （可选）如需体验通知公告的 WebSocket 实时推送，请先在 .env 中配置 BROADCAST_CONNECTION=reverb 与 REVERB_* 变量，再启动：
php artisan reverb:start
```

### 默认测试账号

运行 `php artisan migrate --seed` 后会自动初始化以下账号：

| 入口                    | 角色 / 说明                | 邮箱                  | 密码       |
| :---------------------- | :------------------------- | :-------------------- | :--------- |
| 管理后台 `/admin/login` | 超级管理员（拥有全部权限） | `admin@example.com`   | `password` |
| 管理后台 `/admin/login` | 财务角色（RBAC 权限演示）  | `finance@example.com` | `password` |
| 前台登录 `/login`       | 普通前台用户               | `test@example.com`    | `password` |

## 常用命令

```bash
# 前端开发与构建
pnpm run dev                 # 启动 Vite+ 开发服务器
pnpm run build               # 生产构建
pnpm run build:ssr           # 生产构建（含 SSR）

# 前端代码规范与类型检查
pnpm run check               # Vite+ Lint & Format 检查
pnpm run check:fix           # 自动修复格式与 Lint 问题
pnpm run types:check         # TypeScript 类型检查 (tsc --noEmit)

# 后端代码规范、静态分析与测试
composer lint                # Laravel Pint 代码格式化
composer types:check         # Larastan / PHPStan 静态分析 (Level 5)
php artisan test --compact   # 运行 Pest 测试套件
composer ci:check            # 一键执行前后端检查、类型校验与测试

# AI 规范同步
php artisan boost:update     # 将 .ai/guidelines/*.md 同步至 AGENTS.md 并更新 MCP 配置
```

## AI 辅助开发指南

本项目已针对 AI 编程助手（Antigravity、Claude Code、Cursor 等）做好工程化配置：

- **规范源目录**：项目自定义规范维护在 [.ai/guidelines/xinadmin.md](./.ai/guidelines/xinadmin.md) 与 [.ai/guidelines/antd.md](./.ai/guidelines/antd.md)。
- **统一入口**：修改规范后运行 `php artisan boost:update`，自动编译更新根目录的 [AGENTS.md](./AGENTS.md)，并自动同步 `antd` MCP Server。
- **领域技能**：`.agents/skills/` 中预置了 Laravel、Inertia React、Ant Design v6、Fortify、Echo、Wayfinder、Tailwind CSS 与 Pest 测试等专属技能。

## 开源协议

本项目基于 [MIT License](https://opensource.org/licenses/MIT) 开源，可免费用于个人与商业项目。
