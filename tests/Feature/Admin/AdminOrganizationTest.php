<?php

use App\Enums\AdminPermission;
use App\Models\Admins\Admin;
use App\Models\Admins\Dept;
use App\Models\Admins\Role;
use Illuminate\Support\Facades\Hash;

test('super admin can manage departments including tree view and child deletion guard', function () {
    $superAdmin = Admin::factory()->create(['id' => 1]);

    $parentResponse = $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.dept.store'), [
            'parent_id' => 0,
            'name' => '总公司',
            'code' => 'HQ01',
            'type' => 0,
            'sort' => 10,
            'status' => 0,
        ])
        ->assertCreated();

    $parentId = (int) $parentResponse->json('data.id');

    $childResponse = $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.dept.store'), [
            'parent_id' => $parentId,
            'name' => '技术部',
            'code' => 'HQ01-TECH',
            'type' => 1,
            'sort' => 5,
            'status' => 0,
        ])
        ->assertCreated();

    $childId = (int) $childResponse->json('data.id');

    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.dept.index'))
        ->assertOk()
        ->assertJsonPath('data.0.code', 'HQ01')
        ->assertJsonPath('data.0.children.0.code', 'HQ01-TECH');

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.dept.destroy'), ['ids' => [$parentId]])
        ->assertStatus(422);

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.dept.destroy'), ['ids' => [$childId]])
        ->assertOk();

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.dept.destroy'), ['ids' => [$parentId]])
        ->assertOk();
});

test('super admin can manage roles, enum permissions, and admin users', function () {
    $superAdmin = Admin::factory()->create(['id' => 1]);
    $dept = Dept::query()->create(['parent_id' => 0, 'name' => '研发部', 'code' => 'DEV', 'type' => 1, 'sort' => 1, 'status' => 0]);

    $superRole = Role::query()->create(['id' => 1, 'name' => '超级管理员', 'sort' => 0, 'description' => '', 'status' => 1]);

    $roleResponse = $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.role.store'), [
            'name' => '运营经理',
            'sort' => 2,
            'description' => '运营权限',
            'status' => 1,
        ])
        ->assertCreated();

    $roleId = (int) $roleResponse->json('data.id');

    // Permission tree returns enum-defined grouped permissions
    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.role.permission-tree'))
        ->assertOk()
        ->assertJsonPath('data.0.key', 'group:system.user');

    // Invalid permission enum rejected
    $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.role.set-permissions'), [
            'role_id' => $roleId,
            'permissions' => ['invalid.permission.key'],
        ])
        ->assertUnprocessable();

    // Super admin role permissions cannot be modified
    $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.role.set-permissions'), [
            'role_id' => $superRole->id,
            'permissions' => [AdminPermission::UserQuery->value],
        ])
        ->assertStatus(422);

    // Valid enum permissions assigned to regular role
    $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.role.set-permissions'), [
            'role_id' => $roleId,
            'permissions' => [
                AdminPermission::UserQuery->value,
                AdminPermission::DeptQuery->value,
            ],
        ])
        ->assertOk();

    expect(Role::query()->findOrFail($roleId)->permissions)->toEqualCanonicalizing([
        AdminPermission::UserQuery->value,
        AdminPermission::DeptQuery->value,
    ]);

    $userResponse = $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.user.store'), [
            'username' => 'opsuser01',
            'nickname' => '运营一号',
            'sex' => 0,
            'mobile' => '13900001111',
            'email' => 'ops01@example.com',
            'dept_id' => $dept->id,
            'role_id' => [$roleId],
            'status' => 1,
            'password' => 'secret123',
            'rePassword' => 'secret123',
        ])
        ->assertCreated();

    $createdUserId = (int) $userResponse->json('data.id');

    // Cannot delete role while users are assigned
    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.role.destroy', $roleId))
        ->assertStatus(422);

    // Reset password
    $this->actingAs($superAdmin, 'admin')
        ->putJson(route('admin.system.user.reset-password'), [
            'id' => $createdUserId,
            'password' => 'reset456',
            'rePassword' => 'reset456',
        ])
        ->assertOk();

    expect(Hash::check('reset456', Admin::query()->findOrFail($createdUserId)->password))->toBeTrue();

    // Cannot delete super admin
    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.user.destroy', 1))
        ->assertStatus(422);

    // Delete regular user, then role can be deleted
    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.user.destroy', $createdUserId))
        ->assertOk();

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.role.destroy', $roleId))
        ->assertOk();
});

test('admin user list filters by department including descendant departments', function () {
    $superAdmin = Admin::factory()->create(['id' => 1, 'dept_id' => 0]);

    $rootDept = Dept::query()->create([
        'parent_id' => 0,
        'name' => '总公司',
        'code' => 'ROOT',
        'type' => 0,
        'sort' => 0,
        'status' => 0,
    ]);
    $childDept = Dept::query()->create([
        'parent_id' => $rootDept->id,
        'name' => '研发部',
        'code' => 'ROOT-DEV',
        'type' => 1,
        'sort' => 1,
        'status' => 0,
    ]);
    $otherDept = Dept::query()->create([
        'parent_id' => 0,
        'name' => '分公司',
        'code' => 'BRANCH',
        'type' => 0,
        'sort' => 2,
        'status' => 0,
    ]);

    $rootAdmin = Admin::factory()->create(['dept_id' => $rootDept->id]);
    $childAdmin = Admin::factory()->create(['dept_id' => $childDept->id]);
    $otherAdmin = Admin::factory()->create(['dept_id' => $otherDept->id]);

    $rootFiltered = $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.user.index', ['dept_id' => $rootDept->id]))
        ->assertOk();

    expect(collect($rootFiltered->json('data'))->pluck('id')->all())
        ->toEqualCanonicalizing([$rootAdmin->id, $childAdmin->id]);

    $childFiltered = $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.user.index', ['dept_id' => $childDept->id]))
        ->assertOk();

    expect(collect($childFiltered->json('data'))->pluck('id')->all())
        ->toBe([$childAdmin->id]);

    $otherFiltered = $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.user.index', ['dept_id' => $otherDept->id]))
        ->assertOk();

    expect(collect($otherFiltered->json('data'))->pluck('id')->all())
        ->toBe([$otherAdmin->id]);
});
