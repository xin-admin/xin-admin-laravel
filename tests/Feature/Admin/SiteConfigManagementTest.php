<?php

use App\Enums\SiteConfigType;
use App\Models\Admins\Admin;
use App\Models\System\SiteConfigGroup;
use App\Models\System\SiteConfigItem;
use App\Services\SiteConfigService;
use Inertia\Testing\AssertableInertia as Assert;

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

    $logoItemId = (int) $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.config.items.store'), [
            'group_id' => $groupId,
            'key' => 'logo',
            'title' => '网站 Logo',
            'type' => SiteConfigType::Image->value,
            'values' => 'https://example.com/logo.png',
            'sort' => 9,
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

    // Group list includes configs_count
    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.config.group.index'))
        ->assertOk()
        ->assertJsonPath('data.0.configs_count', 3);

    // Batch save updates values and refreshes cache
    $this->actingAs($superAdmin, 'admin')
        ->putJson(route('admin.system.config.items.save'), [
            'configs' => [
                ['id' => $titleItemId, 'value' => 'Xin Admin Pro'],
                ['id' => $logoItemId, 'value' => 'https://example.com/new-logo.svg'],
                ['id' => $switchItemId, 'value' => true],
            ],
        ])
        ->assertOk();

    // Public site-config endpoint returns casted cached values
    $this->getJson(route('admin.site-config'))
        ->assertOk()
        ->assertJsonPath('data.title', 'Xin Admin Pro')
        ->assertJsonPath('data.logo', 'https://example.com/new-logo.svg')
        ->assertJsonPath('data.maintenance', true);

    // Group cannot be deleted while items exist
    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.config.group.destroy', $groupId))
        ->assertStatus(422);

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.config.items.destroy', $titleItemId))
        ->assertOk();

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.config.items.destroy', $logoItemId))
        ->assertOk();

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.config.items.destroy', $switchItemId))
        ->assertOk();

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.config.group.destroy', $groupId))
        ->assertOk();
});

test('web site settings are shared with Inertia pages and rendered in root HTML head', function () {
    $webGroup = SiteConfigGroup::query()->create([
        'key' => 'web',
        'title' => '网站设置',
        'remark' => '网站基础信息配置',
    ]);

    SiteConfigItem::query()->create([
        'group_id' => $webGroup->id,
        'key' => 'title',
        'title' => '网站标题',
        'values' => 'Acme Portal',
        'type' => SiteConfigType::Input->value,
        'sort' => 10,
    ]);
    SiteConfigItem::query()->create([
        'group_id' => $webGroup->id,
        'key' => 'logo',
        'title' => '网站 Logo',
        'values' => 'https://cdn.example.com/brand-logo.png',
        'type' => SiteConfigType::Image->value,
        'sort' => 9,
    ]);
    SiteConfigItem::query()->create([
        'group_id' => $webGroup->id,
        'key' => 'subtitle',
        'title' => '网站副标题',
        'values' => '企业级统一管理平台',
        'type' => SiteConfigType::Input->value,
        'sort' => 8,
    ]);
    SiteConfigItem::query()->create([
        'group_id' => $webGroup->id,
        'key' => 'describe',
        'title' => '网站描述',
        'values' => '提供高效、安全、可扩展的数字化运营能力。',
        'type' => SiteConfigType::TextArea->value,
        'sort' => 7,
    ]);

    SiteConfigService::refresh();

    $response = $this->get(route('home'));

    $response
        ->assertOk()
        ->assertSee('Acme Portal</title>', false)
        ->assertSee('<link rel="icon" href="https://cdn.example.com/brand-logo.png">', false)
        ->assertSee('<meta name="description" content="提供高效、安全、可扩展的数字化运营能力。">', false)
        ->assertInertia(fn (Assert $page) => $page
            ->where('name', 'Acme Portal')
            ->where('siteConfig.title', 'Acme Portal')
            ->where('siteConfig.logo', 'https://cdn.example.com/brand-logo.png')
            ->where('siteConfig.subtitle', '企业级统一管理平台')
            ->where('siteConfig.describe', '提供高效、安全、可扩展的数字化运营能力。'));
});

test('webConfig falls back to app name when web group is not configured', function () {
    config()->set('app.name', 'Fallback App');
    SiteConfigService::refresh();

    expect(SiteConfigService::webConfig())->toMatchArray([
        'title' => 'Fallback App',
        'logo' => '',
        'subtitle' => '',
        'describe' => '',
    ]);
});
