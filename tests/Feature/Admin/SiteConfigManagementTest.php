<?php

use App\Enums\SiteConfigType;
use App\Models\Admins\Admin;
use App\Services\SiteConfigService;

beforeEach(function () {
    SiteConfigService::flushMemoized();
});

test('super admin can manage site config groups, typed items, batch save, and cache refresh', function () {
    $superAdmin = Admin::factory()->create(['id' => 1]);

    $groupId = (int) $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.config.group.store'), [
            'key' => 'web',
            'title' => '网站设置',
            'remark' => '基础信息',
        ])
        ->assertCreated()
        ->json('data.id');

    $titleItemId = (int) $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.config.items.store'), [
            'group_id' => $groupId,
            'key' => 'title',
            'title' => '站点名称',
            'type' => SiteConfigType::Input->value,
            'values' => 'Xin Admin',
            'sort' => 10,
        ])
        ->assertCreated()
        ->json('data.id');

    $switchItemId = (int) $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.config.items.store'), [
            'group_id' => $groupId,
            'key' => 'maintenance',
            'title' => '维护模式',
            'type' => SiteConfigType::Switch->value,
            'values' => '0',
            'options' => "0=关闭\n1=开启",
            'props' => "disabled=false\nsize=small",
            'sort' => 5,
        ])
        ->assertCreated()
        ->json('data.id');

    // Batch save updates values and refreshes cache
    $this->actingAs($superAdmin, 'admin')
        ->putJson(route('admin.system.config.items.save'), [
            'configs' => [
                ['id' => $titleItemId, 'value' => 'Xin Admin Pro'],
                ['id' => $switchItemId, 'value' => true],
            ],
        ])
        ->assertOk();

    // Public site-config endpoint returns casted cached values
    $this->getJson(route('admin.site-config'))
        ->assertOk()
        ->assertJsonPath('data.title', 'Xin Admin Pro')
        ->assertJsonPath('data.maintenance', true);

    // Group cannot be deleted while items exist
    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.config.group.destroy', $groupId))
        ->assertStatus(422);

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.config.items.destroy', $titleItemId))
        ->assertOk();

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.config.items.destroy', $switchItemId))
        ->assertOk();

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.config.group.destroy', $groupId))
        ->assertOk();
});
