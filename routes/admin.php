<?php

use App\Enums\AdminPermission;
use App\Http\Controllers\Admin\AdminUserController;
use App\Http\Controllers\Admin\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Admin\DeptController;
use App\Http\Controllers\Admin\DictController;
use App\Http\Controllers\Admin\DictItemController;
use App\Http\Controllers\Admin\FileGroupController;
use App\Http\Controllers\Admin\LoginLogController;
use App\Http\Controllers\Admin\MemberController;
use App\Http\Controllers\Admin\NoticeController;
use App\Http\Controllers\Admin\OperationLogController;
use App\Http\Controllers\Admin\ProfileController;
use App\Http\Controllers\Admin\RoleController;
use App\Http\Controllers\Admin\SiteConfigController;
use App\Http\Controllers\Admin\SiteConfigGroupController;
use App\Http\Controllers\Admin\SiteConfigItemController;
use App\Http\Controllers\Admin\SysFileController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Admin Endpoints
|--------------------------------------------------------------------------
*/
Route::get('site-config', [SiteConfigController::class, 'index'])->name('site-config');
Route::get('system/dict/list/all', [DictController::class, 'all'])->name('system.dict.all');
Route::get('system/file/list/download/{file}', [SysFileController::class, 'download'])->name('system.file.download');

/*
|--------------------------------------------------------------------------
| Admin Guest Routes
|--------------------------------------------------------------------------
*/
Route::middleware('guest:admin')->group(function () {
    Route::get('login', [AuthenticatedSessionController::class, 'create'])->name('login');

    Route::post('login', [AuthenticatedSessionController::class, 'store'])
        ->middleware('throttle:admin-login')
        ->name('login.store');
});

/*
|--------------------------------------------------------------------------
| Authenticated Admin Routes
|--------------------------------------------------------------------------
*/
Route::middleware(['auth:admin', 'admin.operation-log'])->group(function () {
    Route::inertia('dashboard', 'admin/dashboard')->name('dashboard');
    Route::inertia('profile', 'admin/profile')->name('profile');
    Route::inertia('demo/components', 'admin/demo/components')->name('demo.components');
    Route::inertia('members', 'admin/member/index')
        ->middleware('admin.permission:'.AdminPermission::MemberQuery->value)
        ->name('members');
    Route::inertia('users', 'admin/system/user')
        ->middleware('admin.permission:'.AdminPermission::UserQuery->value)
        ->name('users');
    Route::inertia('depts', 'admin/system/dept')
        ->middleware('admin.permission:'.AdminPermission::DeptQuery->value)
        ->name('depts');
    Route::inertia('roles', 'admin/system/role')
        ->middleware('admin.permission:'.AdminPermission::RoleQuery->value)
        ->name('roles');
    Route::inertia('dicts', 'admin/system/dict')
        ->middleware('admin.permission:'.AdminPermission::DictQuery->value)
        ->name('dicts');
    Route::inertia('files', 'admin/system/file')
        ->middleware('admin.permission:'.AdminPermission::FileQuery->value)
        ->name('files');
    Route::inertia('configs', 'admin/system/config')
        ->middleware('admin.permission:'.AdminPermission::ConfigGroupQuery->value)
        ->name('configs');
    Route::inertia('notices', 'admin/system/notice')
        ->middleware('admin.permission:'.AdminPermission::NoticeQuery->value)
        ->name('notices');
    Route::inertia('logs/operations', 'admin/system/operation-log')
        ->middleware('admin.permission:' . AdminPermission::OperationLogQuery->value)
        ->name('operation-logs');
    Route::inertia('logs/logins', 'admin/system/login-log')
        ->middleware('admin.permission:' . AdminPermission::LoginLogQuery->value)
        ->name('login-logs');
    Route::post('logout', [AuthenticatedSessionController::class, 'destroy'])->name('logout');

    // 前台用户管理
    Route::prefix('member')->name('member.')->group(function () {
        Route::get('/', [MemberController::class, 'index'])
            ->middleware('admin.permission:'.AdminPermission::MemberQuery->value)
            ->name('index');
        Route::post('/', [MemberController::class, 'store'])
            ->middleware('admin.permission:'.AdminPermission::MemberCreate->value)
            ->name('store');
        Route::put('reset-password', [MemberController::class, 'resetPassword'])
            ->middleware('admin.permission:'.AdminPermission::MemberResetPassword->value)
            ->name('reset-password');
        Route::put('{user}/disable-two-factor', [MemberController::class, 'disableTwoFactor'])
            ->whereNumber('user')
            ->middleware('admin.permission:'.AdminPermission::MemberUpdate->value)
            ->name('disable-two-factor');
        Route::put('{user}', [MemberController::class, 'update'])
            ->whereNumber('user')
            ->middleware('admin.permission:'.AdminPermission::MemberUpdate->value)
            ->name('update');
        Route::delete('{user}', [MemberController::class, 'destroy'])
            ->whereNumber('user')
            ->middleware('admin.permission:'.AdminPermission::MemberDelete->value)
            ->name('destroy');
    });

    // 当前管理员个人中心与登录状态接口
    Route::prefix('system')->name('system.')->group(function () {
        Route::get('info', [ProfileController::class, 'info'])->name('info');
        Route::put('update-info', [ProfileController::class, 'updateInfo'])->name('update-info');
        Route::put('update-password', [ProfileController::class, 'updatePassword'])->name('update-password');
        Route::post('upload-avatar', [ProfileController::class, 'uploadAvatar'])->name('upload-avatar');
        Route::get('login-record', [ProfileController::class, 'loginRecords'])->name('login-record');

        // 管理员管理
        Route::prefix('user')->name('user.')->group(function () {
            Route::get('/', [AdminUserController::class, 'index'])
                ->middleware('admin.permission:'.AdminPermission::UserQuery->value)
                ->name('index');
            Route::post('/', [AdminUserController::class, 'store'])
                ->middleware('admin.permission:'.AdminPermission::UserCreate->value)
                ->name('store');
            Route::put('reset-password', [AdminUserController::class, 'resetPassword'])
                ->middleware('admin.permission:'.AdminPermission::UserResetPassword->value)
                ->name('reset-password');
            Route::get('role', [AdminUserController::class, 'roles'])
                ->middleware('admin.permission:'.AdminPermission::UserRole->value)
                ->name('roles');
            Route::get('dept', [AdminUserController::class, 'depts'])
                ->middleware('admin.permission:'.AdminPermission::UserDept->value)
                ->name('depts');
            Route::put('{admin}', [AdminUserController::class, 'update'])
                ->whereNumber('admin')
                ->middleware('admin.permission:'.AdminPermission::UserUpdate->value)
                ->name('update');
            Route::delete('{admin}', [AdminUserController::class, 'destroy'])
                ->whereNumber('admin')
                ->middleware('admin.permission:'.AdminPermission::UserDelete->value)
                ->name('destroy');
        });

        // 部门管理
        Route::prefix('dept')->name('dept.')->group(function () {
            Route::get('/', [DeptController::class, 'index'])
                ->middleware('admin.permission:'.AdminPermission::DeptQuery->value)
                ->name('index');
            Route::post('/', [DeptController::class, 'store'])
                ->middleware('admin.permission:'.AdminPermission::DeptCreate->value)
                ->name('store');
            Route::delete('/', [DeptController::class, 'destroy'])
                ->middleware('admin.permission:'.AdminPermission::DeptDelete->value)
                ->name('destroy');
            Route::get('users/{dept}', [DeptController::class, 'users'])
                ->whereNumber('dept')
                ->middleware('admin.permission:'.AdminPermission::DeptUsers->value)
                ->name('users');
            Route::put('{dept}', [DeptController::class, 'update'])
                ->whereNumber('dept')
                ->middleware('admin.permission:'.AdminPermission::DeptUpdate->value)
                ->name('update');
        });

        // 角色管理
        Route::prefix('role')->name('role.')->group(function () {
            Route::get('/', [RoleController::class, 'index'])
                ->middleware('admin.permission:'.AdminPermission::RoleQuery->value)
                ->name('index');
            Route::post('/', [RoleController::class, 'store'])
                ->middleware('admin.permission:'.AdminPermission::RoleCreate->value)
                ->name('store');
            Route::get('permission-tree', [RoleController::class, 'permissionTree'])
                ->middleware('admin.permission:'.AdminPermission::RolePermissionList->value)
                ->name('permission-tree');
            Route::post('set-permissions', [RoleController::class, 'setPermissions'])
                ->middleware('admin.permission:'.AdminPermission::RoleSetPermission->value)
                ->name('set-permissions');
            Route::get('users/{role}', [RoleController::class, 'users'])
                ->whereNumber('role')
                ->middleware('admin.permission:'.AdminPermission::RoleUsers->value)
                ->name('users');
            Route::put('status/{role}', [RoleController::class, 'toggleStatus'])
                ->whereNumber('role')
                ->middleware('admin.permission:'.AdminPermission::RoleStatus->value)
                ->name('toggle-status');
            Route::put('{role}', [RoleController::class, 'update'])
                ->whereNumber('role')
                ->middleware('admin.permission:'.AdminPermission::RoleUpdate->value)
                ->name('update');
            Route::delete('{role}', [RoleController::class, 'destroy'])
                ->whereNumber('role')
                ->middleware('admin.permission:'.AdminPermission::RoleDelete->value)
                ->name('destroy');
        });

        // 字典管理
        Route::prefix('dict')->name('dict.')->group(function () {
            Route::prefix('list')->name('list.')->group(function () {
                Route::get('/', [DictController::class, 'index'])
                    ->middleware('admin.permission:'.AdminPermission::DictQuery->value)
                    ->name('index');
                Route::post('/', [DictController::class, 'store'])
                    ->middleware('admin.permission:'.AdminPermission::DictCreate->value)
                    ->name('store');
                Route::put('{dict}', [DictController::class, 'update'])
                    ->whereNumber('dict')
                    ->middleware('admin.permission:'.AdminPermission::DictUpdate->value)
                    ->name('update');
                Route::delete('{dict}', [DictController::class, 'destroy'])
                    ->whereNumber('dict')
                    ->middleware('admin.permission:'.AdminPermission::DictDelete->value)
                    ->name('destroy');
            });

            Route::prefix('item')->name('item.')->group(function () {
                Route::get('/', [DictItemController::class, 'index'])
                    ->middleware('admin.permission:'.AdminPermission::DictItemQuery->value)
                    ->name('index');
                Route::post('/', [DictItemController::class, 'store'])
                    ->middleware('admin.permission:'.AdminPermission::DictItemCreate->value)
                    ->name('store');
                Route::put('{item}', [DictItemController::class, 'update'])
                    ->whereNumber('item')
                    ->middleware('admin.permission:'.AdminPermission::DictItemUpdate->value)
                    ->name('update');
                Route::delete('{item}', [DictItemController::class, 'destroy'])
                    ->whereNumber('item')
                    ->middleware('admin.permission:'.AdminPermission::DictItemDelete->value)
                    ->name('destroy');
            });
        });

        // 文件管理
        Route::prefix('file')->name('file.')->group(function () {
            Route::prefix('group')->name('group.')->group(function () {
                Route::get('/', [FileGroupController::class, 'index'])
                    ->middleware('admin.permission:'.AdminPermission::FileGroupQuery->value)
                    ->name('index');
                Route::post('/', [FileGroupController::class, 'store'])
                    ->middleware('admin.permission:'.AdminPermission::FileGroupCreate->value)
                    ->name('store');
                Route::put('{group}', [FileGroupController::class, 'update'])
                    ->whereNumber('group')
                    ->middleware('admin.permission:'.AdminPermission::FileGroupUpdate->value)
                    ->name('update');
                Route::delete('{group}', [FileGroupController::class, 'destroy'])
                    ->whereNumber('group')
                    ->middleware('admin.permission:'.AdminPermission::FileGroupDelete->value)
                    ->name('destroy');
            });

            Route::prefix('list')->name('list.')->group(function () {
                Route::get('/', [SysFileController::class, 'index'])
                    ->middleware('admin.permission:'.AdminPermission::FileQuery->value)
                    ->name('index');
                Route::post('upload', [SysFileController::class, 'upload'])
                    ->middleware('admin.permission:'.AdminPermission::FileUpload->value)
                    ->name('upload');
                Route::get('trashed', [SysFileController::class, 'trashed'])
                    ->middleware('admin.permission:'.AdminPermission::FileTrashed->value)
                    ->name('trashed');
                Route::delete('batch/delete', [SysFileController::class, 'batchDestroy'])
                    ->middleware('admin.permission:'.AdminPermission::FileDelete->value)
                    ->name('batch-destroy');
                Route::delete('batch/force-delete', [SysFileController::class, 'batchForceDestroy'])
                    ->middleware('admin.permission:'.AdminPermission::FileForceDelete->value)
                    ->name('batch-force-destroy');
                Route::post('batch/restore', [SysFileController::class, 'batchRestore'])
                    ->middleware('admin.permission:'.AdminPermission::FileRestore->value)
                    ->name('batch-restore');
                Route::delete('clean/trashed', [SysFileController::class, 'cleanTrashed'])
                    ->middleware('admin.permission:'.AdminPermission::FileCleanTrashed->value)
                    ->name('clean-trashed');
                Route::post('copy', [SysFileController::class, 'copy'])
                    ->middleware('admin.permission:'.AdminPermission::FileCopy->value)
                    ->name('copy');
                Route::post('move', [SysFileController::class, 'move'])
                    ->middleware('admin.permission:'.AdminPermission::FileMove->value)
                    ->name('move');
                Route::delete('force-delete/{file}', [SysFileController::class, 'forceDestroy'])
                    ->whereNumber('file')
                    ->middleware('admin.permission:'.AdminPermission::FileForceDelete->value)
                    ->name('force-destroy');
                Route::post('restore/{file}', [SysFileController::class, 'restore'])
                    ->whereNumber('file')
                    ->middleware('admin.permission:'.AdminPermission::FileRestore->value)
                    ->name('restore');
                Route::put('rename/{file}', [SysFileController::class, 'rename'])
                    ->whereNumber('file')
                    ->middleware('admin.permission:'.AdminPermission::FileRename->value)
                    ->name('rename');
                Route::delete('{file}', [SysFileController::class, 'destroy'])
                    ->whereNumber('file')
                    ->middleware('admin.permission:'.AdminPermission::FileDelete->value)
                    ->name('destroy');
            });
        });

        // 站点配置管理
        Route::prefix('config')->name('config.')->group(function () {
            Route::prefix('group')->name('group.')->group(function () {
                Route::get('/', [SiteConfigGroupController::class, 'index'])
                    ->middleware('admin.permission:'.AdminPermission::ConfigGroupQuery->value)
                    ->name('index');
                Route::post('/', [SiteConfigGroupController::class, 'store'])
                    ->middleware('admin.permission:'.AdminPermission::ConfigGroupCreate->value)
                    ->name('store');
                Route::put('{group}', [SiteConfigGroupController::class, 'update'])
                    ->whereNumber('group')
                    ->middleware('admin.permission:'.AdminPermission::ConfigGroupUpdate->value)
                    ->name('update');
                Route::delete('{group}', [SiteConfigGroupController::class, 'destroy'])
                    ->whereNumber('group')
                    ->middleware('admin.permission:'.AdminPermission::ConfigGroupDelete->value)
                    ->name('destroy');
            });

            Route::prefix('items')->name('items.')->group(function () {
                Route::get('/', [SiteConfigItemController::class, 'index'])
                    ->middleware('admin.permission:'.AdminPermission::ConfigItemQuery->value)
                    ->name('index');
                Route::post('/', [SiteConfigItemController::class, 'store'])
                    ->middleware('admin.permission:'.AdminPermission::ConfigItemCreate->value)
                    ->name('store');
                Route::put('save', [SiteConfigItemController::class, 'save'])
                    ->middleware('admin.permission:'.AdminPermission::ConfigItemSave->value)
                    ->name('save');
                Route::post('refresh-cache', [SiteConfigItemController::class, 'refreshCache'])
                    ->middleware('admin.permission:'.AdminPermission::ConfigItemRefresh->value)
                    ->name('refresh-cache');
                Route::put('{item}', [SiteConfigItemController::class, 'update'])
                    ->whereNumber('item')
                    ->middleware('admin.permission:'.AdminPermission::ConfigItemUpdate->value)
                    ->name('update');
                Route::delete('{item}', [SiteConfigItemController::class, 'destroy'])
                    ->whereNumber('item')
                    ->middleware('admin.permission:'.AdminPermission::ConfigItemDelete->value)
                    ->name('destroy');
            });
        });

        // 通知公告管理
        Route::prefix('notice')->name('notice.')->group(function () {
            Route::get('latest', [NoticeController::class, 'latest'])->name('latest');
            Route::get('/', [NoticeController::class, 'index'])
                ->middleware('admin.permission:'.AdminPermission::NoticeQuery->value)
                ->name('index');
            Route::post('/', [NoticeController::class, 'store'])
                ->middleware('admin.permission:'.AdminPermission::NoticeCreate->value)
                ->name('store');
            Route::delete('batch', [NoticeController::class, 'batchDestroy'])
                ->middleware('admin.permission:'.AdminPermission::NoticeDelete->value)
                ->name('batch-destroy');
            Route::get('{notice}', [NoticeController::class, 'show'])
                ->whereNumber('notice')
                ->middleware('admin.permission:'.AdminPermission::NoticeQuery->value)
                ->name('show');
            Route::put('{notice}', [NoticeController::class, 'update'])
                ->whereNumber('notice')
                ->middleware('admin.permission:'.AdminPermission::NoticeUpdate->value)
                ->name('update');
            Route::delete('{notice}', [NoticeController::class, 'destroy'])
                ->whereNumber('notice')
                ->middleware('admin.permission:'.AdminPermission::NoticeDelete->value)
                ->name('destroy');
        });

        // 日志管理
        Route::prefix('log')->name('log.')->group(function () {
            Route::prefix('operation')->name('operation.')->group(function () {
                Route::get('/', [OperationLogController::class, 'index'])
                    ->middleware('admin.permission:' . AdminPermission::OperationLogQuery->value)
                    ->name('index');
                Route::get('modules', [OperationLogController::class, 'modules'])
                    ->middleware('admin.permission:' . AdminPermission::OperationLogQuery->value)
                    ->name('modules');
                Route::delete('batch', [OperationLogController::class, 'batchDestroy'])
                    ->middleware('admin.permission:' . AdminPermission::OperationLogDelete->value)
                    ->name('batch-destroy');
                Route::delete('clean', [OperationLogController::class, 'clean'])
                    ->middleware('admin.permission:' . AdminPermission::OperationLogDelete->value)
                    ->name('clean');
                Route::get('{operationLog}', [OperationLogController::class, 'show'])
                    ->whereNumber('operationLog')
                    ->middleware('admin.permission:' . AdminPermission::OperationLogQuery->value)
                    ->name('show');
                Route::delete('{operationLog}', [OperationLogController::class, 'destroy'])
                    ->whereNumber('operationLog')
                    ->middleware('admin.permission:' . AdminPermission::OperationLogDelete->value)
                    ->name('destroy');
            });

            Route::prefix('login')->name('login.')->group(function () {
                Route::get('/', [LoginLogController::class, 'index'])
                    ->middleware('admin.permission:' . AdminPermission::LoginLogQuery->value)
                    ->name('index');
                Route::delete('batch', [LoginLogController::class, 'batchDestroy'])
                    ->middleware('admin.permission:' . AdminPermission::LoginLogDelete->value)
                    ->name('batch-destroy');
                Route::delete('clean', [LoginLogController::class, 'clean'])
                    ->middleware('admin.permission:' . AdminPermission::LoginLogDelete->value)
                    ->name('clean');
                Route::delete('{loginRecord}', [LoginLogController::class, 'destroy'])
                    ->whereNumber('loginRecord')
                    ->middleware('admin.permission:' . AdminPermission::LoginLogDelete->value)
                    ->name('destroy');
            });
        });
    });
});
