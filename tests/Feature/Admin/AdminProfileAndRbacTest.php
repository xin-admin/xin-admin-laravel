<?php

use App\Enums\AdminPermission;
use App\Models\Admins\Admin;
use App\Models\Admins\LoginRecord;
use App\Models\Admins\Role;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

test('admin login records success and failure attempts and blocks disabled admins', function () {
    $admin = Admin::factory()->create(['status' => 1]);

    $this->post(route('admin.login.store'), [
        'email' => $admin->email,
        'password' => 'wrong-password',
    ])->assertSessionHasErrors('email');

    expect(LoginRecord::query()->where('user_id', $admin->id)->where('status', '1')->count())->toBe(1);

    $this->post(route('admin.login.store'), [
        'email' => $admin->email,
        'password' => 'password',
    ])->assertRedirect(route('admin.dashboard', absolute: false));

    expect(LoginRecord::query()->where('user_id', $admin->id)->where('status', '0')->count())->toBe(1);
    expect($admin->fresh()->login_time)->not->toBeNull();

    $this->post(route('admin.logout'));

    $disabled = Admin::factory()->create(['status' => 0]);

    $this->post(route('admin.login.store'), [
        'email' => $disabled->email,
        'password' => 'password',
    ])->assertSessionHasErrors('email');

    $this->assertGuest('admin');
});

test('rbac middleware enforces enum permissions for non-super admins and grants access via roles', function () {
    $superAdmin = Admin::factory()->create(['id' => 1]);
    $regularAdmin = Admin::factory()->create(['id' => 2]);

    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.user.index'))
        ->assertOk();

    $this->actingAs($regularAdmin, 'admin')
        ->getJson(route('admin.system.user.index'))
        ->assertForbidden();

    $role = Role::query()->create(['name' => '审计员', 'sort' => 1, 'description' => '', 'status' => 1]);
    $role->syncPermissions([AdminPermission::UserQuery->value]);
    $regularAdmin->roles()->attach($role->id);

    $this->actingAs($regularAdmin, 'admin')
        ->getJson(route('admin.system.user.index'))
        ->assertOk();
});

test('authenticated admin can query info, login records, update profile, password, and avatar', function () {
    Storage::fake('local');

    $admin = Admin::factory()->create(['id' => 1]);

    $this->actingAs($admin, 'admin')
        ->getJson(route('admin.system.info'))
        ->assertOk()
        ->assertJsonPath('data.info.id', $admin->id)
        ->assertJsonPath('data.access', AdminPermission::allValues());

    $this->actingAs($admin, 'admin')
        ->putJson(route('admin.system.update-info'), [
            'nickname' => '新昵称',
            'sex' => 1,
            'bio' => '简介',
            'mobile' => '13800138000',
            'email' => $admin->email,
        ])
        ->assertOk()
        ->assertJsonPath('data.nickname', '新昵称');

    $this->actingAs($admin, 'admin')
        ->putJson(route('admin.system.update-password'), [
            'oldPassword' => 'wrong-old',
            'newPassword' => 'newpass123',
            'rePassword' => 'newpass123',
        ])
        ->assertStatus(422);

    $this->actingAs($admin, 'admin')
        ->putJson(route('admin.system.update-password'), [
            'oldPassword' => 'password',
            'newPassword' => 'newpass123',
            'rePassword' => 'newpass123',
        ])
        ->assertOk();

    expect(Hash::check('newpass123', $admin->fresh()->password))->toBeTrue();

    $this->actingAs($admin, 'admin')
        ->postJson(route('admin.system.upload-avatar'), [
            'file' => UploadedFile::fake()->image('avatar.png'),
        ])
        ->assertOk();

    expect($admin->fresh()->avatar_id)->not->toBeNull();

    LoginRecord::query()->create([
        'username' => $admin->username,
        'user_id' => $admin->id,
        'ipaddr' => '127.0.0.1',
        'login_location' => '本地',
        'browser' => 'Chrome',
        'os' => 'Windows',
        'status' => '0',
        'msg' => '登录成功',
        'login_time' => now(),
    ]);

    $this->actingAs($admin, 'admin')
        ->getJson(route('admin.system.login-record'))
        ->assertOk()
        ->assertJsonCount(1, 'data');
});

test('all migrated admin inertia pages render for super admin and block unauthorized admins', function () {
    $superAdmin = Admin::factory()->create(['id' => 1]);
    $regularAdmin = Admin::factory()->create(['id' => 2]);

    $protectedRoutes = [
        'admin.members',
        'admin.users',
        'admin.depts',
        'admin.roles',
        'admin.dicts',
        'admin.files',
        'admin.configs',
        'admin.notices',
        'admin.operation-logs',
        'admin.login-logs',
    ];

    foreach ($protectedRoutes as $routeName) {
        $this->actingAs($superAdmin, 'admin')
            ->get(route($routeName))
            ->assertOk();

        $this->actingAs($regularAdmin, 'admin')
            ->get(route($routeName))
            ->assertForbidden();
    }

    $this->actingAs($regularAdmin, 'admin')
        ->get(route('admin.profile'))
        ->assertOk();

    $this->actingAs($regularAdmin, 'admin')
        ->get(route('admin.demo.components'))
        ->assertOk();
});
