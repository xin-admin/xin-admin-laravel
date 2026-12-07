<?php

namespace Database\Seeders;

use App\Enums\AdminPermission;
use App\Models\Admins\Admin;
use App\Models\Admins\Dept;
use App\Models\Admins\Role;
use Illuminate\Database\Seeder;

class AdminSystemSeeder extends Seeder
{
    /**
     * Seed the admin users, roles, departments, and default role permissions.
     */
    public function run(): void
    {
        $this->seedDepts();
        $this->seedRoles();
        $this->seedAdmins();
    }

    protected function seedDepts(): void
    {
        $headquarters = Dept::query()->firstOrCreate(
            ['code' => 'A01'],
            [
                'parent_id' => 0,
                'name' => 'Xin Admin 总公司',
                'type' => 0,
                'sort' => 0,
                'status' => 0,
            ],
        );

        $children = [
            ['code' => 'A01-B01', 'name' => '研发部', 'type' => 1, 'sort' => 1],
            ['code' => 'A01-B02', 'name' => '财务部', 'type' => 1, 'sort' => 2],
            ['code' => 'A01-B03', 'name' => '运营部', 'type' => 1, 'sort' => 3],
        ];

        foreach ($children as $child) {
            Dept::query()->firstOrCreate(
                ['code' => $child['code']],
                [
                    'parent_id' => $headquarters->id,
                    'name' => $child['name'],
                    'type' => $child['type'],
                    'sort' => $child['sort'],
                    'status' => 0,
                ],
            );
        }

        Dept::query()->firstOrCreate(
            ['code' => 'B01'],
            [
                'parent_id' => 0,
                'name' => '分公司',
                'type' => 0,
                'sort' => 1,
                'status' => 0,
            ],
        );
    }

    protected function seedRoles(): void
    {
        $roles = [
            ['name' => '超级管理员', 'sort' => 0, 'description' => '拥有系统全部权限', 'status' => 1],
            ['name' => '财务', 'sort' => 1, 'description' => '财务人员角色', 'status' => 1],
            ['name' => '电商总监', 'sort' => 2, 'description' => '电商业务管理角色', 'status' => 1],
            ['name' => '市场运营', 'sort' => 3, 'description' => '市场与运营角色', 'status' => 1],
        ];

        foreach ($roles as $roleData) {
            Role::query()->firstOrCreate(
                ['name' => $roleData['name']],
                [
                    'sort' => $roleData['sort'],
                    'description' => $roleData['description'],
                    'status' => $roleData['status'],
                ],
            );
        }

        $superRole = Role::query()->where('name', '超级管理员')->first();

        if ($superRole !== null) {
            $superRole->syncPermissions(AdminPermission::allValues());
        }

        $financeRole = Role::query()->where('name', '财务')->first();

        if ($financeRole !== null && $financeRole->rolePermissions()->doesntExist()) {
            $financeRole->syncPermissions([
                AdminPermission::UserQuery->value,
                AdminPermission::DeptQuery->value,
                AdminPermission::DeptUsers->value,
            ]);
        }
    }

    protected function seedAdmins(): void
    {
        $defaultDept = Dept::query()->where('code', 'A01')->first();
        $financeDept = Dept::query()->where('code', 'A01-B02')->first();

        $superAdmin = Admin::query()->firstOrCreate(
            ['email' => 'admin@example.com'],
            [
                'username' => 'admin',
                'nickname' => '管理员',
                'password' => 'password',
                'dept_id' => $defaultDept !== null ? $defaultDept->id : 0,
                'status' => 1,
            ],
        );

        $superRole = Role::query()->where('name', '超级管理员')->first();

        if ($superRole !== null) {
            $superAdmin->roles()->syncWithoutDetaching([$superRole->id]);
        }

        $financeAdmin = Admin::query()->firstOrCreate(
            ['email' => 'finance@example.com'],
            [
                'username' => 'finance',
                'nickname' => '财务',
                'password' => 'password',
                'dept_id' => $financeDept !== null ? $financeDept->id : 0,
                'status' => 1,
            ],
        );

        $financeRole = Role::query()->where('name', '财务')->first();

        if ($financeRole !== null) {
            $financeAdmin->roles()->syncWithoutDetaching([$financeRole->id]);
        }
    }
}
