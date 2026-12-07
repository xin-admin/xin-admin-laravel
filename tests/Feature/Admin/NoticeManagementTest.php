<?php

use App\Enums\AdminPermission;
use App\Events\AdminNoticeChanged;
use App\Models\Admins\Admin;
use App\Models\Admins\Role;
use App\Models\System\Notice;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Event;

test('guests are rejected from notice endpoints', function () {
    $this->get(route('admin.notices'))
        ->assertRedirect(route('admin.login'));

    $this->getJson(route('admin.system.notice.index'))
        ->assertUnauthorized();

    $this->getJson(route('admin.system.notice.latest'))
        ->assertUnauthorized();
});

test('notice management enforces rbac while latest active notices are readable by any authenticated admin', function () {
    $regularAdmin = Admin::factory()->create(['id' => 2]);
    $activeNotice = Notice::factory()->create(['status' => Notice::STATUS_NORMAL, 'title' => '有效公告']);
    Notice::factory()->closed()->create(['title' => '已关闭公告']);

    // Any authenticated admin can read latest active notices in header bell
    $this->actingAs($regularAdmin, 'admin')
        ->getJson(route('admin.system.notice.latest'))
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $activeNotice->id);

    // Management endpoints require RBAC permission
    $this->actingAs($regularAdmin, 'admin')
        ->getJson(route('admin.system.notice.index'))
        ->assertForbidden();

    $this->actingAs($regularAdmin, 'admin')
        ->postJson(route('admin.system.notice.store'), [
            'title' => '无权限发布',
            'type' => Notice::TYPE_NOTICE,
            'status' => Notice::STATUS_NORMAL,
        ])
        ->assertForbidden();

    $role = Role::query()->create([
        'name' => '公告管理员',
        'sort' => 1,
        'description' => '管理通知公告',
        'status' => 1,
    ]);
    $role->syncPermissions([AdminPermission::NoticeQuery->value]);
    $regularAdmin->roles()->attach($role->id);

    $this->actingAs($regularAdmin, 'admin')
        ->getJson(route('admin.system.notice.index'))
        ->assertOk()
        ->assertJsonPath('total', 2);

    $this->actingAs($regularAdmin, 'admin')
        ->get(route('admin.notices'))
        ->assertOk();
});

test('super admin can search, filter, sort, create, update, and delete notices', function () {
    $superAdmin = Admin::factory()->create(['id' => 1, 'nickname' => '超管一号']);
    $otherAdmin = Admin::factory()->create(['id' => 2, 'nickname' => '运维同学']);

    // Validation errors on empty payload
    $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.notice.store'), [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['title', 'type', 'status']);

    // Invalid type and status rejected
    $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.notice.store'), [
            'title' => '非法类型测试',
            'type' => 9,
            'status' => 5,
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['type', 'status']);

    // Create notice
    $createResponse = $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.notice.store'), [
            'title' => '系统升级公告',
            'type' => Notice::TYPE_ANNOUNCEMENT,
            'status' => Notice::STATUS_NORMAL,
            'content' => '本周五晚 22:00 进行版本升级。',
            'remark' => '重要发布',
        ])
        ->assertCreated()
        ->assertJsonPath('data.title', '系统升级公告')
        ->assertJsonPath('data.creator_name', '超管一号');

    $noticeId = (int) $createResponse->json('data.id');

    $secondNotice = Notice::factory()->closed()->create([
        'title' => '临时维护通知',
        'type' => Notice::TYPE_NOTICE,
        'creator_id' => $otherAdmin->id,
    ]);

    // Filter by type, status, keyword, and creator
    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.notice.index', ['type' => Notice::TYPE_ANNOUNCEMENT]))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $noticeId);

    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.notice.index', ['status' => Notice::STATUS_CLOSED]))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $secondNotice->id);

    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.notice.index', ['creator' => '运维同学']))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $secondNotice->id);

    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.notice.index', [
            'sorter' => json_encode(['id' => 'ascend']),
        ]))
        ->assertOk()
        ->assertJsonPath('data.0.id', $noticeId);

    // Non-whitelisted sorter safely ignored
    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.notice.index', [
            'sorter' => json_encode(['invalid_col' => 'ascend']),
        ]))
        ->assertOk()
        ->assertJsonPath('total', 2);

    // Show detail
    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.notice.show', $noticeId))
        ->assertOk()
        ->assertJsonPath('data.title', '系统升级公告');

    // Update notice
    $this->actingAs($superAdmin, 'admin')
        ->putJson(route('admin.system.notice.update', $noticeId), [
            'title' => '系统升级公告（已修订）',
            'type' => Notice::TYPE_NOTICE,
            'status' => Notice::STATUS_CLOSED,
            'content' => '升级时间顺延至周六。',
            'remark' => '已修改',
        ])
        ->assertOk()
        ->assertJsonPath('data.title', '系统升级公告（已修订）')
        ->assertJsonPath('data.status', Notice::STATUS_CLOSED);

    // Single delete
    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.notice.destroy', $noticeId))
        ->assertOk();

    $this->assertDatabaseMissing('sys_notice', ['id' => $noticeId]);

    // Batch delete
    $thirdNotice = Notice::factory()->create();

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.notice.batch-destroy'), [
            'ids' => [$secondNotice->id, $thirdNotice->id],
        ])
        ->assertOk();

    $this->assertDatabaseMissing('sys_notice', ['id' => $secondNotice->id]);
    $this->assertDatabaseMissing('sys_notice', ['id' => $thirdNotice->id]);
});

test('notice lifecycle dispatches real-time broadcast events on private admin channel', function () {
    Event::fake([AdminNoticeChanged::class]);

    $superAdmin = Admin::factory()->create(['id' => 1, 'nickname' => '广播超管']);

    // Creating a closed notice should not broadcast
    $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.notice.store'), [
            'title' => '草稿关闭公告',
            'type' => Notice::TYPE_NOTICE,
            'status' => Notice::STATUS_CLOSED,
        ])
        ->assertCreated();

    Event::assertNotDispatched(AdminNoticeChanged::class);

    // Creating an active notice broadcasts 'created'
    $response = $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.notice.store'), [
            'title' => '实时上线通知',
            'type' => Notice::TYPE_ANNOUNCEMENT,
            'status' => Notice::STATUS_NORMAL,
            'content' => 'Reverb 实时通知已开启',
        ])
        ->assertCreated();

    $noticeId = (int) $response->json('data.id');

    Event::assertDispatched(AdminNoticeChanged::class, function (AdminNoticeChanged $event) use ($noticeId): bool {
        $channels = $event->broadcastOn();

        return $event->action === 'created'
            && $event->broadcastAs() === 'notice.changed'
            && count($channels) === 1
            && $channels[0]->name === 'private-admin.notices'
            && ($event->notice['id'] ?? null) === $noticeId
            && ($event->notice['creator_name'] ?? null) === '广播超管';
    });

    // Closing the notice broadcasts 'closed' with deleted_ids
    $this->actingAs($superAdmin, 'admin')
        ->putJson(route('admin.system.notice.update', $noticeId), [
            'title' => '实时上线通知',
            'type' => Notice::TYPE_ANNOUNCEMENT,
            'status' => Notice::STATUS_CLOSED,
            'content' => '已关闭',
        ])
        ->assertOk();

    Event::assertDispatched(AdminNoticeChanged::class, function (AdminNoticeChanged $event) use ($noticeId): bool {
        return $event->action === 'closed' && $event->deletedIds === [$noticeId];
    });

    // Deleting the notice broadcasts 'deleted'
    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.notice.destroy', $noticeId))
        ->assertOk();

    Event::assertDispatched(AdminNoticeChanged::class, function (AdminNoticeChanged $event) use ($noticeId): bool {
        return $event->action === 'deleted' && $event->deletedIds === [$noticeId];
    });
});

test('private admin notices broadcast channel authorizes active admins and rejects guests or disabled admins', function () {
    config()->set('broadcasting.default', 'reverb');
    config()->set('broadcasting.connections.reverb.key', 'test-key');
    config()->set('broadcasting.connections.reverb.secret', 'test-secret');
    config()->set('broadcasting.connections.reverb.app_id', '123456');

    Broadcast::purge('reverb');
    require base_path('routes/channels.php');

    $activeAdmin = Admin::factory()->create(['status' => 1]);
    $disabledAdmin = Admin::factory()->create(['status' => 0]);

    $payload = [
        'channel_name' => 'private-admin.notices',
        'socket_id' => '1234.5678',
    ];

    $this->postJson('/broadcasting/auth', $payload)
        ->assertForbidden();

    $this->actingAs($disabledAdmin, 'admin')
        ->postJson('/broadcasting/auth', $payload)
        ->assertForbidden();

    $this->actingAs($activeAdmin, 'admin')
        ->postJson('/broadcasting/auth', $payload)
        ->assertOk()
        ->assertJsonStructure(['auth']);
});
