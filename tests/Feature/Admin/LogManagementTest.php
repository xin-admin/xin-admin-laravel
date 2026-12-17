<?php

use App\Enums\AdminPermission;
use App\Models\Admins\Admin;
use App\Models\Admins\LoginRecord;
use App\Models\Admins\OperationLog;
use App\Models\Admins\Role;
use App\Models\System\Notice;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('guests are rejected from log pages and endpoints', function () {
    $this->get(route('admin.operation-logs'))
        ->assertRedirect(route('admin.login'));

    $this->get(route('admin.login-logs'))
        ->assertRedirect(route('admin.login'));

    $this->getJson(route('admin.system.log.operation.index'))
        ->assertUnauthorized();

    $this->getJson(route('admin.system.log.login.index'))
        ->assertUnauthorized();
});

test('log management enforces granular rbac permissions for operation and login logs', function () {
    $regularAdmin = Admin::factory()->create(['id' => 2]);
    $operationLog = OperationLog::factory()->create();
    $loginRecord = LoginRecord::factory()->create();

    $this->actingAs($regularAdmin, 'admin')
        ->getJson(route('admin.system.log.operation.index'))
        ->assertForbidden();

    $this->actingAs($regularAdmin, 'admin')
        ->getJson(route('admin.system.log.login.index'))
        ->assertForbidden();

    $operationViewerRole = Role::query()->create([
        'name' => '操作日志审计员',
        'sort' => 1,
        'description' => '只读查看操作日志',
        'status' => 1,
    ]);
    $operationViewerRole->syncPermissions([AdminPermission::OperationLogQuery->value]);
    $regularAdmin->roles()->attach($operationViewerRole->id);

    $this->actingAs($regularAdmin, 'admin')
        ->get(route('admin.operation-logs'))
        ->assertOk();

    $this->actingAs($regularAdmin, 'admin')
        ->getJson(route('admin.system.log.operation.index'))
        ->assertOk()
        ->assertJsonPath('total', 1);

    $this->actingAs($regularAdmin, 'admin')
        ->getJson(route('admin.system.log.operation.show', $operationLog->id))
        ->assertOk()
        ->assertJsonPath('data.id', $operationLog->id);

    $this->actingAs($regularAdmin, 'admin')
        ->deleteJson(route('admin.system.log.operation.destroy', $operationLog->id))
        ->assertForbidden();

    $this->actingAs($regularAdmin, 'admin')
        ->deleteJson(route('admin.system.log.operation.clean'))
        ->assertForbidden();

    $this->actingAs($regularAdmin, 'admin')
        ->getJson(route('admin.system.log.login.index'))
        ->assertForbidden();

    $operationViewerRole->syncPermissions([AdminPermission::LoginLogQuery->value]);

    $this->actingAs($regularAdmin, 'admin')
        ->get(route('admin.login-logs'))
        ->assertOk();

    $this->actingAs($regularAdmin, 'admin')
        ->getJson(route('admin.system.log.login.index'))
        ->assertOk()
        ->assertJsonPath('total', 1);

    $this->actingAs($regularAdmin, 'admin')
        ->deleteJson(route('admin.system.log.login.destroy', $loginRecord->id))
        ->assertForbidden();

    $this->actingAs($regularAdmin, 'admin')
        ->deleteJson(route('admin.system.log.login.clean'))
        ->assertForbidden();
});

test('admin write requests automatically record operation logs with redaction, failure capture, and logout attribution', function () {
    Storage::fake('local');

    $superAdmin = Admin::factory()->create([
        'id' => 1,
        'username' => 'superadmin',
        'nickname' => '系统超管',
    ]);

    // Read-only GET requests are not recorded as operation logs
    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.info'))
        ->assertOk();

    expect(OperationLog::query()->count())->toBe(0);

    // Successful POST records module, action, params, status, and client info
    $this->actingAs($superAdmin, 'admin')
        ->withHeaders([
            'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
        ])
        ->postJson(route('admin.system.notice.store'), [
            'title' => '审计测试公告',
            'type' => Notice::TYPE_ANNOUNCEMENT,
            'status' => Notice::STATUS_NORMAL,
            'content' => '测试操作日志记录',
        ])
        ->assertCreated();

    $createdLog = OperationLog::query()->latest('id')->first();
    expect($createdLog)->not->toBeNull()
        ->and($createdLog->admin_id)->toBe($superAdmin->id)
        ->and($createdLog->username)->toBe('superadmin')
        ->and($createdLog->nickname)->toBe('系统超管')
        ->and($createdLog->module)->toBe('通知公告')
        ->and($createdLog->action)->toBe('新增通知公告')
        ->and($createdLog->method)->toBe('POST')
        ->and($createdLog->route_name)->toBe('admin.system.notice.store')
        ->and($createdLog->path)->toBe('/admin/system/notice')
        ->and($createdLog->browser)->toBe('Chrome')
        ->and($createdLog->os)->toBe('Windows')
        ->and($createdLog->response_code)->toBe(201)
        ->and($createdLog->status)->toBe(OperationLog::STATUS_SUCCESS)
        ->and($createdLog->error_message)->toBeNull()
        ->and($createdLog->request_params)->toMatchArray(['title' => '审计测试公告']);

    // Password fields are redacted on both success and failure
    $this->actingAs($superAdmin, 'admin')
        ->putJson(route('admin.system.update-password'), [
            'oldPassword' => 'wrong-secret',
            'newPassword' => 'new-secret-123',
            'rePassword' => 'new-secret-123',
        ])
        ->assertUnprocessable();

    $failedPasswordLog = OperationLog::query()->latest('id')->first();
    expect($failedPasswordLog)->not->toBeNull()
        ->and($failedPasswordLog->module)->toBe('个人中心')
        ->and($failedPasswordLog->action)->toBe('修改登录密码')
        ->and($failedPasswordLog->response_code)->toBe(422)
        ->and($failedPasswordLog->status)->toBe(OperationLog::STATUS_FAILED)
        ->and($failedPasswordLog->error_message)->toBe('旧密码不正确')
        ->and($failedPasswordLog->request_params)->toBe([
            'oldPassword' => '******',
            'newPassword' => '******',
            'rePassword' => '******',
        ]);

    // File uploads serialize metadata safely
    $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.upload-avatar'), [
            'file' => UploadedFile::fake()->image('audit-avatar.png'),
        ])
        ->assertOk();

    $uploadLog = OperationLog::query()->latest('id')->first();
    expect($uploadLog)->not->toBeNull()
        ->and($uploadLog->module)->toBe('个人中心')
        ->and($uploadLog->action)->toBe('上传个人头像')
        ->and($uploadLog->status)->toBe(OperationLog::STATUS_SUCCESS)
        ->and($uploadLog->request_params['file']['file_name'] ?? null)->toBe('audit-avatar.png');

    // Unauthorized write attempts by non-super admins are captured as failed logs
    $regularAdmin = Admin::factory()->create(['id' => 2, 'username' => 'auditee']);
    $this->actingAs($regularAdmin, 'admin')
        ->postJson(route('admin.system.notice.store'), [
            'title' => '越权创建',
            'type' => Notice::TYPE_NOTICE,
            'status' => Notice::STATUS_NORMAL,
        ])
        ->assertForbidden();

    $forbiddenLog = OperationLog::query()->latest('id')->first();
    expect($forbiddenLog)->not->toBeNull()
        ->and($forbiddenLog->admin_id)->toBe($regularAdmin->id)
        ->and($forbiddenLog->response_code)->toBe(403)
        ->and($forbiddenLog->status)->toBe(OperationLog::STATUS_FAILED)
        ->and($forbiddenLog->error_message)->toBe('没有操作权限。');

    // Logout captures the authenticated admin before session logout clears the guard
    $this->actingAs($superAdmin, 'admin')
        ->post(route('admin.logout'))
        ->assertRedirect(route('admin.login'));

    $logoutLog = OperationLog::query()->latest('id')->first();
    expect($logoutLog)->not->toBeNull()
        ->and($logoutLog->admin_id)->toBe($superAdmin->id)
        ->and($logoutLog->module)->toBe('认证管理')
        ->and($logoutLog->action)->toBe('退出登录')
        ->and($logoutLog->status)->toBe(OperationLog::STATUS_SUCCESS);
});

test('super admin can filter, inspect, delete, batch delete, and clean operation logs without self-logging', function () {
    $superAdmin = Admin::factory()->create(['id' => 1]);

    $firstLog = OperationLog::factory()->create([
        'username' => 'alice',
        'nickname' => '爱丽丝',
        'module' => '角色管理',
        'action' => '新增角色',
        'method' => 'POST',
        'ip' => '10.0.0.10',
        'status' => OperationLog::STATUS_SUCCESS,
        'duration_ms' => 15,
        'operated_at' => now()->subDays(3),
    ]);

    $secondLog = OperationLog::factory()->failed(422, '角色名称已存在')->create([
        'username' => 'bob',
        'nickname' => '鲍勃',
        'module' => '管理员管理',
        'action' => '编辑管理员',
        'method' => 'PUT',
        'ip' => '192.168.1.25',
        'duration_ms' => 45,
        'operated_at' => now(),
    ]);

    $thirdLog = OperationLog::factory()->create([
        'username' => 'charlie',
        'nickname' => '查理',
        'module' => '通知公告',
        'action' => '删除通知公告',
        'method' => 'DELETE',
        'ip' => '127.0.0.1',
        'duration_ms' => 8,
        'operated_at' => now(),
    ]);

    // Modules endpoint includes known modules and database modules
    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.log.operation.modules'))
        ->assertOk()
        ->assertJsonFragment(['角色管理'])
        ->assertJsonFragment(['管理员管理']);

    // Filter by module, method, status, operator nickname, and date range
    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.log.operation.index', [
            'module' => '管理员管理',
            'method' => 'PUT',
            'status' => 0,
            'username' => '鲍勃',
        ]))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $secondLog->id)
        ->assertJsonMissingPath('data.0.request_params');

    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.log.operation.index', [
            'start_date' => now()->subDays(4)->toDateString(),
            'end_date' => now()->subDays(2)->toDateString(),
        ]))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $firstLog->id);

    // Whitelisted sorter works and non-whitelisted sorter is safely ignored
    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.log.operation.index', [
            'sorter' => json_encode(['duration_ms' => 'descend']),
        ]))
        ->assertOk()
        ->assertJsonPath('data.0.id', $secondLog->id);

    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.log.operation.index', [
            'sorter' => json_encode(['nonexistent_column' => 'ascend']),
        ]))
        ->assertOk()
        ->assertJsonPath('total', 3);

    // Detail endpoint includes sanitized request_params and user_agent
    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.log.operation.show', $firstLog->id))
        ->assertOk()
        ->assertJsonPath('data.id', $firstLog->id)
        ->assertJsonPath('data.request_params.username', 'tester');

    // Deleting operation logs must not generate new operation log rows
    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.log.operation.destroy', $firstLog->id))
        ->assertOk();

    $this->assertDatabaseMissing('admins_operation_log', ['id' => $firstLog->id]);
    expect(OperationLog::query()->count())->toBe(2);

    // Batch delete validation
    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.log.operation.batch-destroy'), ['ids' => []])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['ids']);

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.log.operation.batch-destroy'), ['ids' => [$secondLog->id]])
        ->assertOk();

    expect(OperationLog::query()->count())->toBe(1);

    // Clean removes remaining operation logs cleanly without recreating one
    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.log.operation.clean'))
        ->assertOk();

    expect(OperationLog::query()->count())->toBe(0);
    $this->assertDatabaseMissing('admins_operation_log', ['id' => $thirdLog->id]);
});

test('super admin can filter, sort, delete, batch delete, and clean login logs while recording audit logs', function () {
    $superAdmin = Admin::factory()->create(['id' => 1, 'username' => 'admin', 'nickname' => '总管理员']);
    $otherAdmin = Admin::factory()->create(['id' => 2, 'username' => 'opsuser', 'nickname' => '运维小王']);

    $firstRecord = LoginRecord::factory()->create([
        'username' => $superAdmin->username,
        'user_id' => $superAdmin->id,
        'ipaddr' => '127.0.0.1',
        'login_location' => '本地',
        'status' => LoginRecord::STATUS_SUCCESS,
        'msg' => '登录成功',
        'login_time' => now()->subDays(2),
    ]);

    $secondRecord = LoginRecord::factory()->failed('账号或密码错误')->create([
        'username' => $otherAdmin->username,
        'user_id' => $otherAdmin->id,
        'ipaddr' => '10.1.2.3',
        'login_location' => '内网',
        'login_time' => now(),
    ]);

    $thirdRecord = LoginRecord::factory()->create([
        'username' => 'guesttry',
        'user_id' => 0,
        'ipaddr' => '203.0.113.10',
        'login_location' => '未知',
        'status' => LoginRecord::STATUS_FAILED,
        'msg' => '账号或密码错误',
        'login_time' => now(),
    ]);

    // Filter by admin nickname, IP, and status
    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.log.login.index', [
            'username' => '运维小王',
            'ipaddr' => '10.1.2',
            'status' => LoginRecord::STATUS_FAILED,
        ]))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $secondRecord->id)
        ->assertJsonPath('data.0.admin.nickname', '运维小王');

    // Filter by date range
    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.log.login.index', [
            'start_date' => now()->subDays(3)->toDateString(),
            'end_date' => now()->subDay()->toDateString(),
        ]))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $firstRecord->id);

    // Sorter whitelist
    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.log.login.index', [
            'sorter' => json_encode(['id' => 'ascend']),
        ]))
        ->assertOk()
        ->assertJsonPath('data.0.id', $firstRecord->id);

    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.log.login.index', [
            'sorter' => json_encode(['invalid_col' => 'descend']),
        ]))
        ->assertOk()
        ->assertJsonPath('total', 3);

    // Delete single login record and confirm audit log created
    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.log.login.destroy', $firstRecord->id))
        ->assertOk();

    $this->assertDatabaseMissing('admins_login_record', ['id' => $firstRecord->id]);
    expect(OperationLog::query()->where('route_name', 'admin.system.log.login.destroy')->count())->toBe(1);

    // Batch delete validation and execution
    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.log.login.batch-destroy'), ['ids' => []])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['ids']);

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.log.login.batch-destroy'), ['ids' => [$secondRecord->id]])
        ->assertOk();

    $this->assertDatabaseMissing('admins_login_record', ['id' => $secondRecord->id]);

    // Clean remaining login records
    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.log.login.clean'))
        ->assertOk();

    expect(LoginRecord::query()->count())->toBe(0);
    $this->assertDatabaseMissing('admins_login_record', ['id' => $thirdRecord->id]);
    expect(OperationLog::query()->where('route_name', 'admin.system.log.login.clean')->count())->toBe(1);
});
