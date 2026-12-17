import { SearchOutlined, UserOutlined } from '@ant-design/icons';
import {
    Avatar,
    Flex,
    Input,
    Modal,
    Select,
    Space,
    Table,
    type TableColumnsType,
    Tag,
} from 'antd';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { index as fetchAdmins } from '@/actions/App/Http/Controllers/Admin/AdminUserController';
import { AdminStatusBadge } from '@/components/admin/page-cards';
import { useAdminTable } from '@/hooks/use-admin-table';
import { adminHttp } from '@/lib/admin-http';
import type { AdminRecord, PaginatedResponse } from '@/types';

export interface AdminSelectorProps {
    value?: number | number[] | null;
    onChange?: (value: number | number[] | null) => void;
    mode?: 'single' | 'multiple';
    placeholder?: string;
    disabled?: boolean;
    showDept?: boolean;
    maxTagCount?: number | 'responsive';
}

export const AdminSelector: React.FC<AdminSelectorProps> = ({
    value,
    onChange,
    mode = 'single',
    placeholder = '点击选择管理员',
    disabled = false,
    showDept = true,
    maxTagCount = 'responsive',
}) => {
    const [open, setOpen] = useState(false);
    const [knownAdmins, setKnownAdmins] = useState<Record<number, AdminRecord>>(
        {},
    );
    const [draftKeys, setDraftKeys] = useState<number[]>([]);

    const normalizedIds = useMemo<number[]>(() => {
        if (value === undefined || value === null) {
            return [];
        }
        return Array.isArray(value) ? value : [value];
    }, [value]);

    const table = useAdminTable<AdminRecord>({
        immediate: false,
        defaultPageSize: 8,
        defaultDensity: 'small',
        defaultBordered: false,
        request: async (query) => {
            const res = await adminHttp.get<PaginatedResponse<AdminRecord>>(
                fetchAdmins.url({ query }),
            );
            setKnownAdmins((prev) => {
                const next = { ...prev };
                for (const item of res.data) {
                    next[item.id] = item;
                }
                return next;
            });
            return res;
        },
    });

    // 若外部传入了初始 ID 且缓存尚未包含对应用户，自动拉取一页用于回显名称
    useEffect(() => {
        const missingIds = normalizedIds.filter((id) => !knownAdmins[id]);
        if (missingIds.length === 0) {
            return;
        }
        void adminHttp
            .get<PaginatedResponse<AdminRecord>>(
                fetchAdmins.url({ query: { page: 1, pageSize: 100 } }),
            )
            .then((res) => {
                setKnownAdmins((prev) => {
                    const next = { ...prev };
                    for (const item of res.data) {
                        next[item.id] = item;
                    }
                    return next;
                });
            })
            .catch(() => {});
    }, [normalizedIds]);

    const openModal = () => {
        if (disabled) {
            return;
        }
        setDraftKeys(normalizedIds);
        setOpen(true);
        void table.searchByKeyword('');
    };

    const handleConfirm = useCallback(() => {
        if (mode === 'single') {
            onChange?.(draftKeys[0] ?? null);
        } else {
            onChange?.(draftKeys);
        }
        setOpen(false);
    }, [mode, draftKeys, onChange]);

    const selectOptions = useMemo(
        () =>
            normalizedIds.map((id) => {
                const admin = knownAdmins[id];
                return {
                    value: id,
                    label: admin
                        ? `${admin.nickname || admin.username} (${admin.username})`
                        : `管理员 #${id}`,
                };
            }),
        [normalizedIds, knownAdmins],
    );

    const columns = useMemo<TableColumnsType<AdminRecord>>(
        () => [
            {
                title: 'ID',
                dataIndex: 'id',
                width: 65,
                align: 'center',
                render: (id: number) => (
                    <span className="tabular-nums">{id}</span>
                ),
            },
            {
                title: '管理员',
                dataIndex: 'username',
                align: 'left',
                render: (_, record) => (
                    <Space size={8}>
                        <Avatar
                            size="small"
                            src={record.avatar_url || undefined}
                            icon={<UserOutlined />}
                        />
                        <span>{record.nickname || record.username}</span>
                        <span className="text-xs opacity-60">
                            ({record.username})
                        </span>
                    </Space>
                ),
            },
            {
                title: '邮箱',
                dataIndex: 'email',
                align: 'left',
                width: 190,
                ellipsis: true,
            },
            ...(showDept
                ? [
                      {
                          title: '部门',
                          dataIndex: 'dept_name',
                          width: 130,
                          render: (name: string) =>
                              name ? <Tag color="blue">{name}</Tag> : '-',
                      },
                  ]
                : []),
            {
                title: '状态',
                dataIndex: 'status',
                width: 80,
                align: 'center' as const,
                render: (status: number) => (
                    <AdminStatusBadge active={status === 1} />
                ),
            },
        ],
        [showDept],
    );

    return (
        <>
            <Select
                mode={mode === 'multiple' ? 'multiple' : undefined}
                value={
                    mode === 'single'
                        ? (normalizedIds[0] ?? undefined)
                        : normalizedIds
                }
                options={selectOptions}
                placeholder={placeholder}
                disabled={disabled}
                maxTagCount={maxTagCount}
                allowClear
                open={false}
                style={{ width: '100%' }}
                onClick={openModal}
                onChange={(val) => {
                    if (mode === 'single') {
                        onChange?.(typeof val === 'number' ? val : null);
                    } else {
                        onChange?.(Array.isArray(val) ? val : []);
                    }
                }}
            />

            <Modal
                title={
                    mode === 'single' ? '选择管理员' : '选择管理员（可多选）'
                }
                open={open}
                width={820}
                okText="确认选择"
                cancelText="取消"
                onOk={handleConfirm}
                onCancel={() => setOpen(false)}
                destroyOnHidden
            >
                <Flex vertical gap={12} className="mt-3">
                    <Input.Search
                        allowClear
                        placeholder="搜索用户名 / 昵称 / 邮箱 / 手机"
                        prefix={<SearchOutlined />}
                        style={{ width: 320 }}
                        value={table.keyword}
                        onChange={(e) => {
                            table.setKeyword(e.target.value);
                            if (e.target.value === '') {
                                void table.searchByKeyword('');
                            }
                        }}
                        onSearch={(val) => void table.searchByKeyword(val)}
                    />
                    <Table<AdminRecord>
                        {...table.tableProps}
                        rowKey="id"
                        columns={columns}
                        scroll={{ x: 680 }}
                        rowSelection={{
                            type: mode === 'single' ? 'radio' : 'checkbox',
                            selectedRowKeys: draftKeys,
                            preserveSelectedRowKeys: true,
                            onChange: (keys) => {
                                const ids = keys.map(Number);
                                setDraftKeys(
                                    mode === 'single' ? ids.slice(-1) : ids,
                                );
                            },
                        }}
                    />
                </Flex>
            </Modal>
        </>
    );
};

export default AdminSelector;
