<?php

namespace App\Enums;

enum AdminPermission: string
{
    // 管理员管理
    case UserQuery = 'system.user.query';
    case UserCreate = 'system.user.create';
    case UserUpdate = 'system.user.update';
    case UserDelete = 'system.user.delete';
    case UserResetPassword = 'system.user.resetPassword';
    case UserRole = 'system.user.role';
    case UserDept = 'system.user.dept';

    // 部门管理
    case DeptQuery = 'system.dept.query';
    case DeptCreate = 'system.dept.create';
    case DeptUpdate = 'system.dept.update';
    case DeptDelete = 'system.dept.delete';
    case DeptUsers = 'system.dept.users';

    // 角色管理
    case RoleQuery = 'system.role.query';
    case RoleCreate = 'system.role.create';
    case RoleUpdate = 'system.role.update';
    case RoleDelete = 'system.role.delete';
    case RoleUsers = 'system.role.users';
    case RoleStatus = 'system.role.status';
    case RolePermissionList = 'system.role.permissionList';
    case RoleSetPermission = 'system.role.setPermission';

    // 字典管理
    case DictQuery = 'system.dict.list.query';
    case DictCreate = 'system.dict.list.create';
    case DictUpdate = 'system.dict.list.update';
    case DictDelete = 'system.dict.list.delete';
    case DictItemQuery = 'system.dict.item.query';
    case DictItemCreate = 'system.dict.item.create';
    case DictItemUpdate = 'system.dict.item.update';
    case DictItemDelete = 'system.dict.item.delete';

    // 文件管理
    case FileGroupQuery = 'system.file.group.query';
    case FileGroupCreate = 'system.file.group.create';
    case FileGroupUpdate = 'system.file.group.update';
    case FileGroupDelete = 'system.file.group.delete';
    case FileQuery = 'system.file.list.query';
    case FileUpload = 'system.file.list.upload';
    case FileTrashed = 'system.file.list.trashed';
    case FileDelete = 'system.file.list.delete';
    case FileForceDelete = 'system.file.list.force-delete';
    case FileRestore = 'system.file.list.restore';
    case FileCopy = 'system.file.list.copy';
    case FileMove = 'system.file.list.move';
    case FileRename = 'system.file.list.rename';
    case FileCleanTrashed = 'system.file.list.clean-trashed';

    // 站点设置
    case ConfigGroupQuery = 'system.config.group.query';
    case ConfigGroupCreate = 'system.config.group.create';
    case ConfigGroupUpdate = 'system.config.group.update';
    case ConfigGroupDelete = 'system.config.group.delete';
    case ConfigItemQuery = 'system.config.items.query';
    case ConfigItemCreate = 'system.config.items.create';
    case ConfigItemUpdate = 'system.config.items.update';
    case ConfigItemDelete = 'system.config.items.delete';
    case ConfigItemSave = 'system.config.items.save';
    case ConfigItemRefresh = 'system.config.items.refresh';

    // 前台用户管理
    case MemberQuery = 'member.query';
    case MemberCreate = 'member.create';
    case MemberUpdate = 'member.update';
    case MemberDelete = 'member.delete';
    case MemberResetPassword = 'member.resetPassword';

    // 通知公告
    case NoticeQuery = 'system.notice.query';
    case NoticeCreate = 'system.notice.create';
    case NoticeUpdate = 'system.notice.update';
    case NoticeDelete = 'system.notice.delete';

    // 日志管理
    case OperationLogQuery = 'system.log.operation.query';
    case OperationLogDelete = 'system.log.operation.delete';
    case LoginLogQuery = 'system.log.login.query';
    case LoginLogDelete = 'system.log.login.delete';

    public function label(): string
    {
        return match ($this) {
            self::UserQuery => '查询管理员',
            self::UserCreate => '新增管理员',
            self::UserUpdate => '编辑管理员',
            self::UserDelete => '删除管理员',
            self::UserResetPassword => '重置密码',
            self::UserRole => '查询角色选项',
            self::UserDept => '查询部门选项',

            self::DeptQuery => '查询部门',
            self::DeptCreate => '新增部门',
            self::DeptUpdate => '编辑部门',
            self::DeptDelete => '删除部门',
            self::DeptUsers => '查看部门成员',

            self::RoleQuery => '查询角色',
            self::RoleCreate => '新增角色',
            self::RoleUpdate => '编辑角色',
            self::RoleDelete => '删除角色',
            self::RoleUsers => '查看角色成员',
            self::RoleStatus => '切换角色状态',
            self::RolePermissionList => '查看权限树',
            self::RoleSetPermission => '分配角色权限',

            self::DictQuery => '查询字典',
            self::DictCreate => '新增字典',
            self::DictUpdate => '编辑字典',
            self::DictDelete => '删除字典',
            self::DictItemQuery => '查询字典项',
            self::DictItemCreate => '新增字典项',
            self::DictItemUpdate => '编辑字典项',
            self::DictItemDelete => '删除字典项',

            self::FileGroupQuery => '查询文件分组',
            self::FileGroupCreate => '新增文件分组',
            self::FileGroupUpdate => '编辑文件分组',
            self::FileGroupDelete => '删除文件分组',
            self::FileQuery => '查询文件',
            self::FileUpload => '上传文件',
            self::FileTrashed => '查看回收站',
            self::FileDelete => '移入回收站',
            self::FileForceDelete => '彻底删除文件',
            self::FileRestore => '恢复文件',
            self::FileCopy => '复制文件',
            self::FileMove => '移动文件',
            self::FileRename => '重命名文件',
            self::FileCleanTrashed => '清空回收站',

            self::ConfigGroupQuery => '查询配置分组',
            self::ConfigGroupCreate => '新增配置分组',
            self::ConfigGroupUpdate => '编辑配置分组',
            self::ConfigGroupDelete => '删除配置分组',
            self::ConfigItemQuery => '查询配置项',
            self::ConfigItemCreate => '新增配置项',
            self::ConfigItemUpdate => '编辑配置项',
            self::ConfigItemDelete => '删除配置项',
            self::ConfigItemSave => '保存配置值',
            self::ConfigItemRefresh => '刷新配置缓存',

            self::MemberQuery => '查询前台用户',
            self::MemberCreate => '新增前台用户',
            self::MemberUpdate => '编辑前台用户',
            self::MemberDelete => '删除前台用户',
            self::MemberResetPassword => '重置前台用户密码',

            self::NoticeQuery => '查询通知公告',
            self::NoticeCreate => '新增通知公告',
            self::NoticeUpdate => '编辑通知公告',
            self::NoticeDelete => '删除通知公告',

            self::OperationLogQuery => '查询操作日志',
            self::OperationLogDelete => '删除操作日志',
            self::LoginLogQuery => '查询登录日志',
            self::LoginLogDelete => '删除登录日志',
        };
    }

    public function groupKey(): string
    {
        return match ($this) {
            self::UserQuery, self::UserCreate, self::UserUpdate, self::UserDelete,
            self::UserResetPassword, self::UserRole, self::UserDept => 'group:system.user',

            self::DeptQuery, self::DeptCreate, self::DeptUpdate,
            self::DeptDelete, self::DeptUsers => 'group:system.dept',

            self::RoleQuery, self::RoleCreate, self::RoleUpdate, self::RoleDelete,
            self::RoleUsers, self::RoleStatus, self::RolePermissionList,
            self::RoleSetPermission => 'group:system.role',

            self::DictQuery, self::DictCreate, self::DictUpdate, self::DictDelete,
            self::DictItemQuery, self::DictItemCreate, self::DictItemUpdate,
            self::DictItemDelete => 'group:system.dict',

            self::FileGroupQuery, self::FileGroupCreate, self::FileGroupUpdate,
            self::FileGroupDelete, self::FileQuery, self::FileUpload,
            self::FileTrashed, self::FileDelete, self::FileForceDelete,
            self::FileRestore, self::FileCopy, self::FileMove,
            self::FileRename, self::FileCleanTrashed => 'group:system.file',

            self::ConfigGroupQuery, self::ConfigGroupCreate, self::ConfigGroupUpdate,
            self::ConfigGroupDelete, self::ConfigItemQuery, self::ConfigItemCreate,
            self::ConfigItemUpdate, self::ConfigItemDelete, self::ConfigItemSave,
            self::ConfigItemRefresh => 'group:system.config',

            self::MemberQuery, self::MemberCreate, self::MemberUpdate,
            self::MemberDelete, self::MemberResetPassword => 'group:member',

            self::NoticeQuery, self::NoticeCreate, self::NoticeUpdate,
            self::NoticeDelete => 'group:system.notice',

            self::OperationLogQuery, self::OperationLogDelete,
            self::LoginLogQuery, self::LoginLogDelete => 'group:system.log',
        };
    }

    public function groupLabel(): string
    {
        return match ($this->groupKey()) {
            'group:system.user' => '管理员管理',
            'group:system.dept' => '部门管理',
            'group:system.role' => '角色管理',
            'group:system.dict' => '字典管理',
            'group:system.file' => '文件管理',
            'group:system.config' => '站点设置',
            'group:member' => '前台用户管理',
            'group:system.notice' => '通知公告',
            'group:system.log' => '日志管理',
            default => '系统管理',
        };
    }

    /**
     * 获取全部权限标识值
     *
     * @return list<string>
     */
    public static function allValues(): array
    {
        return array_map(static fn (self $case): string => $case->value, self::cases());
    }

    /**
     * 按业务模块构建权限树（供角色权限分配使用）
     *
     * @return list<array{key: string, title: string, children: list<array{key: string, title: string}>}>
     */
    public static function tree(): array
    {
        $groups = [];

        foreach (self::cases() as $permission) {
            $groupKey = $permission->groupKey();

            if (! isset($groups[$groupKey])) {
                $groups[$groupKey] = [
                    'key' => $groupKey,
                    'title' => $permission->groupLabel(),
                    'children' => [],
                ];
            }

            $groups[$groupKey]['children'][] = [
                'key' => $permission->value,
                'title' => $permission->label(),
            ];
        }

        return array_values($groups);
    }
}
