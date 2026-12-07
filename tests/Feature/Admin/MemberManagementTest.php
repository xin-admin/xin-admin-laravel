<?php

use App\Enums\AdminPermission;
use App\Models\Admins\Admin;
use App\Models\Admins\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

test('guests are rejected from member management endpoints', function () {
    $this->get(route('admin.members'))
        ->assertRedirect(route('admin.login'));

    $this->getJson(route('admin.member.index'))
        ->assertUnauthorized();
});

test('member management enforces rbac permissions for non-super admins', function () {
    $regularAdmin = Admin::factory()->create(['id' => 2]);
    $member = User::factory()->create();

    $this->actingAs($regularAdmin, 'admin')
        ->getJson(route('admin.member.index'))
        ->assertForbidden();

    $this->actingAs($regularAdmin, 'admin')
        ->postJson(route('admin.member.store'), [
            'name' => 'Unauthorized User',
            'email' => 'unauth@example.com',
            'password' => 'secret123',
            'rePassword' => 'secret123',
        ])
        ->assertForbidden();

    $this->actingAs($regularAdmin, 'admin')
        ->deleteJson(route('admin.member.destroy', $member))
        ->assertForbidden();

    $role = Role::query()->create([
        'name' => '用户专员',
        'sort' => 1,
        'description' => '管理前台用户',
        'status' => 1,
    ]);
    $role->syncPermissions([AdminPermission::MemberQuery->value]);
    $regularAdmin->roles()->attach($role->id);

    $this->actingAs($regularAdmin, 'admin')
        ->getJson(route('admin.member.index'))
        ->assertOk()
        ->assertJsonPath('total', 1);

    $this->actingAs($regularAdmin, 'admin')
        ->get(route('admin.members'))
        ->assertOk();
});

test('super admin can filter, search, and sort frontend users', function () {
    $superAdmin = Admin::factory()->create(['id' => 1]);

    $verifiedWith2fa = User::factory()->withTwoFactor()->create([
        'name' => 'Alice Chen',
        'email' => 'alice@example.com',
    ]);
    $unverified = User::factory()->unverified()->create([
        'name' => 'Bob Zhang',
        'email' => 'bob@example.com',
    ]);

    DB::table('passkeys')->insert([
        'user_id' => $verifiedWith2fa->id,
        'name' => 'MacBook Touch ID',
        'credential_id' => 'cred-alice-1',
        'credential' => json_encode(['id' => 'cred-alice-1']),
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.member.index', ['keywordSearch' => 'Alice']))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.email', 'alice@example.com')
        ->assertJsonPath('data.0.passkeys_count', 1);

    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.member.index', ['email_verified' => '0']))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $unverified->id);

    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.member.index', ['two_factor' => '1']))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.id', $verifiedWith2fa->id);

    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.member.index', [
            'sorter' => json_encode(['id' => 'ascend']),
        ]))
        ->assertOk()
        ->assertJsonPath('data.0.id', $verifiedWith2fa->id);

    // Non-whitelisted sorter columns are safely ignored
    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.member.index', [
            'sorter' => json_encode(['nonexistent_column' => 'ascend']),
        ]))
        ->assertOk()
        ->assertJsonPath('total', 2);
});

test('super admin can create, update, reset password, disable 2fa, and delete frontend users', function () {
    $superAdmin = Admin::factory()->create(['id' => 1]);

    // Validation errors on empty payload
    $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.member.store'), [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['name', 'email', 'password', 'rePassword']);

    // Create verified user
    $createResponse = $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.member.store'), [
            'name' => '前台测试用户',
            'email' => 'member01@example.com',
            'password' => 'secret123',
            'rePassword' => 'secret123',
            'email_verified' => true,
        ])
        ->assertCreated()
        ->assertJsonPath('data.name', '前台测试用户')
        ->assertJsonPath('data.email', 'member01@example.com');

    $memberId = (int) $createResponse->json('data.id');
    $member = User::query()->findOrFail($memberId);

    expect($member->email_verified_at)->not->toBeNull();
    expect(Hash::check('secret123', $member->password))->toBeTrue();

    // Duplicate email rejected
    $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.member.store'), [
            'name' => '重复邮箱用户',
            'email' => 'member01@example.com',
            'password' => 'secret123',
            'rePassword' => 'secret123',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email']);

    // Update user and clear email verification
    $this->actingAs($superAdmin, 'admin')
        ->putJson(route('admin.member.update', $member), [
            'name' => '已更新用户',
            'email' => 'member01@example.com',
            'email_verified' => false,
        ])
        ->assertOk()
        ->assertJsonPath('data.name', '已更新用户');

    expect($member->fresh()->email_verified_at)->toBeNull();

    // Reset password
    $this->actingAs($superAdmin, 'admin')
        ->putJson(route('admin.member.reset-password'), [
            'id' => $member->id,
            'password' => 'newpass456',
            'rePassword' => 'mismatch',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['rePassword']);

    $this->actingAs($superAdmin, 'admin')
        ->putJson(route('admin.member.reset-password'), [
            'id' => $member->id,
            'password' => 'newpass456',
            'rePassword' => 'newpass456',
        ])
        ->assertOk();

    expect(Hash::check('newpass456', $member->fresh()->password))->toBeTrue();

    // Disable 2FA
    $member->forceFill([
        'two_factor_secret' => encrypt('secret'),
        'two_factor_recovery_codes' => encrypt(json_encode(['code-1'])),
        'two_factor_confirmed_at' => now(),
    ])->save();

    $this->actingAs($superAdmin, 'admin')
        ->putJson(route('admin.member.disable-two-factor', $member))
        ->assertOk();

    $member->refresh();
    expect($member->two_factor_secret)->toBeNull();
    expect($member->two_factor_recovery_codes)->toBeNull();
    expect($member->two_factor_confirmed_at)->toBeNull();

    // Delete user and clear database sessions
    DB::table('sessions')->insert([
        'id' => 'test-session-id',
        'user_id' => $member->id,
        'ip_address' => '127.0.0.1',
        'user_agent' => 'Pest',
        'payload' => 'payload',
        'last_activity' => time(),
    ]);

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.member.destroy', $member))
        ->assertOk();

    $this->assertDatabaseMissing('users', ['id' => $member->id]);
    $this->assertDatabaseMissing('sessions', ['id' => 'test-session-id']);
});
