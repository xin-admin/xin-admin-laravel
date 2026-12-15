<?php

namespace Database\Seeders;

use App\Enums\SiteConfigType;
use App\Models\Admins\Admin;
use App\Models\System\Dict;
use App\Models\System\DictItem;
use App\Models\System\FileGroup;
use App\Models\System\Notice;
use App\Models\System\SiteConfigGroup;
use App\Models\System\SiteConfigItem;
use App\Services\SiteConfigService;
use Illuminate\Database\Seeder;

class SystemDataSeeder extends Seeder
{
    /**
     * Seed default site config, dictionaries, and file groups.
     */
    public function run(): void
    {
        $this->seedSiteConfig();
        $this->seedDicts();
        $this->seedFileGroups();
        $this->seedNotices();
    }

    protected function seedSiteConfig(): void
    {
        $webGroup = SiteConfigGroup::query()->firstOrCreate(
            ['key' => 'web'],
            [
                'title' => '网站设置',
                'remark' => '网站基础信息配置',
            ],
        );

        $items = [
            [
                'key' => 'title',
                'title' => '网站标题',
                'describe' => '显示在浏览器标签页、导航栏品牌位、登录页及页脚版权中的站点名称',
                'values' => 'Xin Admin',
                'type' => SiteConfigType::Input->value,
                'sort' => 10,
            ],
            [
                'key' => 'logo',
                'title' => '网站 Logo',
                'describe' => '网站品牌图标与浏览器 Favicon，支持直接上传图片或填写图片链接',
                'values' => 'https://file.xinadmin.cn/file/favicons.ico',
                'type' => SiteConfigType::Image->value,
                'sort' => 9,
            ],
            [
                'key' => 'subtitle',
                'title' => '网站副标题',
                'describe' => '显示在首页标签、登录页底部及站点简介中的副标题',
                'values' => 'Xin Admin 快速开发框架',
                'type' => SiteConfigType::Input->value,
                'sort' => 8,
            ],
            [
                'key' => 'describe',
                'title' => '网站描述',
                'describe' => '用于首页介绍及 HTML Meta Description 搜索引擎摘要',
                'values' => '现代化后台管理脚手架，内置完整认证体系、深色模式与类型安全路由，让你专注于业务本身。',
                'type' => SiteConfigType::TextArea->value,
                'sort' => 7,
            ],
        ];

        foreach ($items as $item) {
            SiteConfigItem::query()->firstOrCreate(
                ['group_id' => $webGroup->id, 'key' => $item['key']],
                [
                    'title' => $item['title'],
                    'describe' => $item['describe'],
                    'values' => $item['values'],
                    'type' => $item['type'],
                    'sort' => $item['sort'],
                ],
            );
        }

        SiteConfigService::refresh();
    }

    protected function seedDicts(): void
    {
        $dicts = [
            [
                'name' => '用户性别',
                'code' => 'sys_user_sex',
                'describe' => '系统用户性别选项',
                'sort' => 1,
                'items' => [
                    ['label' => '男', 'value' => '0', 'color' => 'blue', 'sort' => 1],
                    ['label' => '女', 'value' => '1', 'color' => 'pink', 'sort' => 2],
                    ['label' => '未知', 'value' => '2', 'color' => 'default', 'sort' => 3],
                ],
            ],
            [
                'name' => '显示状态',
                'code' => 'sys_show_hide',
                'describe' => '菜单显示/隐藏状态',
                'sort' => 2,
                'items' => [
                    ['label' => '显示', 'value' => '0', 'color' => 'success', 'sort' => 1],
                    ['label' => '隐藏', 'value' => '1', 'color' => 'default', 'sort' => 2],
                ],
            ],
            [
                'name' => '启用状态',
                'code' => 'sys_normal_disable',
                'describe' => '通用正常/停用状态',
                'sort' => 3,
                'items' => [
                    ['label' => '正常', 'value' => '0', 'color' => 'success', 'sort' => 1],
                    ['label' => '停用', 'value' => '1', 'color' => 'error', 'sort' => 2],
                ],
            ],
            [
                'name' => '权限类型',
                'code' => 'sys_rule_type',
                'describe' => '菜单权限节点类型',
                'sort' => 4,
                'items' => [
                    ['label' => '路由', 'value' => 'route', 'color' => 'processing', 'sort' => 1],
                    ['label' => '菜单', 'value' => 'menu', 'color' => 'success', 'sort' => 2],
                    ['label' => '权限', 'value' => 'rule', 'color' => 'warning', 'sort' => 3],
                ],
            ],
            [
                'name' => '通知类型',
                'code' => 'sys_notice_type',
                'describe' => '系统通知公告类型',
                'sort' => 5,
                'items' => [
                    ['label' => '通知', 'value' => '1', 'color' => 'warning', 'sort' => 1],
                    ['label' => '公告', 'value' => '2', 'color' => 'success', 'sort' => 2],
                ],
            ],
            [
                'name' => '通知状态',
                'code' => 'sys_notice_status',
                'describe' => '系统通知公告状态',
                'sort' => 6,
                'items' => [
                    ['label' => '正常', 'value' => '0', 'color' => 'success', 'sort' => 1],
                    ['label' => '关闭', 'value' => '1', 'color' => 'error', 'sort' => 2],
                ],
            ],
        ];

        foreach ($dicts as $dictData) {
            $items = $dictData['items'];
            unset($dictData['items']);

            $dict = Dict::query()->firstOrCreate(
                ['code' => $dictData['code']],
                [
                    'name' => $dictData['name'],
                    'describe' => $dictData['describe'],
                    'status' => 0,
                    'sort' => $dictData['sort'],
                ],
            );

            foreach ($items as $itemData) {
                DictItem::query()->firstOrCreate(
                    ['dict_id' => $dict->id, 'value' => $itemData['value']],
                    [
                        'label' => $itemData['label'],
                        'color' => $itemData['color'],
                        'status' => 0,
                        'sort' => $itemData['sort'],
                    ],
                );
            }
        }
    }

    protected function seedFileGroups(): void
    {
        $groups = [
            ['name' => '默认分组', 'sort' => 1, 'describe' => '系统默认文件分组'],
            ['name' => '用户头像', 'sort' => 2, 'describe' => '管理员与用户头像'],
            ['name' => '系统图片', 'sort' => 3, 'describe' => '系统静态图片资源'],
            ['name' => '用户上传', 'sort' => 4, 'describe' => '用户上传文件'],
            ['name' => '系统附件', 'sort' => 5, 'describe' => '文档与业务附件'],
            ['name' => '其他文件', 'sort' => 6, 'describe' => '其他类型文件'],
            ['name' => '临时文件', 'sort' => 7, 'describe' => '临时上传文件'],
        ];

        foreach ($groups as $group) {
            FileGroup::query()->firstOrCreate(
                ['name' => $group['name'], 'parent_id' => 0],
                [
                    'sort' => $group['sort'],
                    'describe' => $group['describe'],
                ],
            );
        }
    }

    protected function seedNotices(): void
    {
        $creatorId = Admin::query()->where('username', 'admin')->value('id');

        $notices = [
            [
                'title' => '温馨提醒：XinAdmin V4 新版本已正式发布',
                'type' => Notice::TYPE_ANNOUNCEMENT,
                'status' => Notice::STATUS_NORMAL,
                'content' => "欢迎使用 XinAdmin V4 管理后台。\n\n本次更新内容包括：\n1. 新增前台用户管理与通知公告模块；\n2. 统一后台表格操作栏与默认居中排版；\n3. 升级外观与布局抽屉，支持四种导航模式实时切换。",
                'remark' => '系统初始发布公告',
            ],
            [
                'title' => '维护通知：每周日凌晨 02:00 例行数据备份',
                'type' => Notice::TYPE_NOTICE,
                'status' => Notice::STATUS_NORMAL,
                'content' => "为保障业务数据安全，系统将于每周日凌晨 02:00 - 02:30 进行数据库增量备份与日志归档。\n\n维护期间管理后台可正常访问，但建议避免在此时段执行大批量数据导入操作。",
                'remark' => '例行运维通知',
            ],
        ];

        foreach ($notices as $notice) {
            Notice::query()->firstOrCreate(
                ['title' => $notice['title']],
                [
                    'type' => $notice['type'],
                    'status' => $notice['status'],
                    'content' => $notice['content'],
                    'creator_id' => $creatorId,
                    'remark' => $notice['remark'],
                ],
            );
        }
    }
}
