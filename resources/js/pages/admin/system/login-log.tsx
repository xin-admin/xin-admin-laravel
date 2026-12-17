import {
    ClearOutlined,
    DeleteOutlined,
    ReloadOutlined,
    SearchOutlined,
} from '@ant-design/icons';
import { Head } from '@inertiajs/react';
import type { TableColumnsType } from 'antd';
import {
    App,
    Button,
    DatePicker,
    Flex,
    Form,
    Input,
    Popconfirm,
    Select,
    Space,
    Table,
    Typography,
} from 'antd';
import { type ComponentProps, useCallback, useMemo, useState } from 'react';
import {
    batchDestroy,
    clean,
    destroy,
    index as fetchLoginLogs,
} from '@/actions/App/Http/Controllers/Admin/LoginLogController';
import {
    AdminFilterCard,
    AdminStatusBadge,
    AdminTableCard,
    TableActions,
    TableToolbar,
    useTableColumns,
} from '@/components/admin';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { useAdminTable } from '@/hooks/use-admin-table';
import { adminHttp, formatDateTime } from '@/lib/admin-http';
import type { LoginRecordItem, PaginatedResponse } from '@/types';

type LoginLogQueryParams = {
    username?: string;
    ipaddr?: string;
    status?: string;
    start_date?: string;
    end_date?: string;
};

type DateRangeValue = ComponentProps<typeof DatePicker.RangePicker>['value'];

export default function AdminLoginLogsPage() {
    const { message } = App.useApp();
    const { can } = useAdminAuth();

    const [selectedRowKeys, setSelectedRowKeys] = useState<number[]>([]);
    const [usernameInput, setUsernameInput] = useState('');
    const [ipInput, setIpInput] = useState('');
    const [dateRange, setDateRange] = useState<DateRangeValue>(null);

    const table = useAdminTable<LoginRecordItem, LoginLogQueryParams>({
        defaultPageSize: 15,
        request: (query) =>
            adminHttp.get<PaginatedResponse<LoginRecordItem>>(
                fetchLoginLogs.url({ query }),
            ),
    });

    const handleDelete = useCallback(
        async (id: number) => {
            try {
                await adminHttp.del(destroy.url(id));
                message.success('删除成功');
                setSelectedRowKeys((prev) =>
                    prev.filter((item) => item !== id),
                );
                await table.reload();
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '删除失败',
                );
            }
        },
        [message, table],
    );

    const handleBatchDelete = async () => {
        if (selectedRowKeys.length === 0) {
            return;
        }
        try {
            await adminHttp.del(batchDestroy.url(), { ids: selectedRowKeys });
            message.success('批量删除成功');
            setSelectedRowKeys([]);
            await table.reload();
        } catch (error) {
            message.error(error instanceof Error ? error.message : '删除失败');
        }
    };

    const handleClean = async () => {
        try {
            await adminHttp.del(clean.url());
            message.success('登录日志已清空');
            setSelectedRowKeys([]);
            await table.reload();
        } catch (error) {
            message.error(error instanceof Error ? error.message : '清空失败');
        }
    };

    const triggerSearch = () => {
        void table.search(
            {
                username: usernameInput.trim() || undefined,
                ipaddr: ipInput.trim() || undefined,
            },
            table.keyword,
        );
    };

    const handleDateRangeChange = (
        dates: DateRangeValue,
        dateStrings: [string, string],
    ) => {
        setDateRange(dates);
        void table.search({
            start_date: dateStrings[0] || undefined,
            end_date: dateStrings[1] || undefined,
        });
    };

    const canDelete = can('system.log.login.delete');

    const columns = useMemo<TableColumnsType<LoginRecordItem>>(() => {
        const baseColumns: TableColumnsType<LoginRecordItem> = [
            {
                title: 'ID',
                dataIndex: 'id',
                width: 72,
                sorter: true,
                render: (id: number) => (
                    <span className="tabular-nums">{id}</span>
                ),
            },
            {
                title: '登录账号',
                dataIndex: 'username',
                width: 160,
                sorter: true,
                ellipsis: true,
                render: (username: string, record) => (
                    <Space size={4}>
                        <span>{username || '-'}</span>
                        {record.admin?.nickname &&
                            record.admin.nickname !== username && (
                                <Typography.Text
                                    type="secondary"
                                    className="text-xs"
                                >
                                    ({record.admin.nickname})
                                </Typography.Text>
                            )}
                    </Space>
                ),
            },
            {
                title: '登录 IP',
                dataIndex: 'ipaddr',
                width: 140,
                render: (ip: string) => (
                    <Typography.Text className="tabular-nums">
                        {ip || '-'}
                    </Typography.Text>
                ),
            },
            {
                title: '登录地点',
                dataIndex: 'login_location',
                width: 110,
                ellipsis: true,
                render: (location: string) => location || '-',
            },
            {
                title: '浏览器',
                dataIndex: 'browser',
                width: 110,
                ellipsis: true,
                render: (browser: string) => browser || '-',
            },
            {
                title: '操作系统',
                dataIndex: 'os',
                width: 110,
                ellipsis: true,
                render: (os: string) => os || '-',
            },
            {
                title: '登录状态',
                dataIndex: 'status',
                width: 96,
                sorter: true,
                render: (status: string) => (
                    <AdminStatusBadge
                        active={status === '0'}
                        activeText="成功"
                        inactiveText="失败"
                    />
                ),
            },
            {
                title: '提示消息',
                dataIndex: 'msg',
                align: 'left',
                ellipsis: true,
                render: (msg: string) => msg || '-',
            },
            {
                title: '登录时间',
                dataIndex: 'login_time',
                width: 168,
                sorter: true,
                render: (value: string) => (
                    <span className="tabular-nums">
                        {formatDateTime(value)}
                    </span>
                ),
            },
        ];

        if (canDelete) {
            baseColumns.push({
                title: '操作',
                key: 'actions',
                align: 'center',
                fixed: 'right',
                width: 92,
                render: (_, record) => (
                    <TableActions
                        items={[
                            {
                                key: 'delete',
                                label: '删除',
                                icon: <DeleteOutlined />,
                                danger: true,
                                confirm: {
                                    title: '确认删除该条登录日志？',
                                },
                                onClick: () => handleDelete(record.id),
                            },
                        ]}
                    />
                ),
            });
        }

        return baseColumns;
    }, [canDelete, handleDelete]);

    const {
        visibleColumns,
        hiddenKeys,
        columnOptions,
        toggleColumn,
        resetColumns,
    } = useTableColumns(columns);

    return (
        <>
            <Head title="登录日志" />

            <Flex vertical gap={16}>
                <AdminFilterCard>
                    <Form layout="inline" className="gap-y-2.5">
                        <Form.Item label="关键词" className="mb-0!">
                            <Input
                                allowClear
                                placeholder="账号 / IP / 地点 / 消息"
                                style={{ width: 210 }}
                                value={table.keyword}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    table.setKeyword(val);
                                    if (val === '') {
                                        void table.searchByKeyword('');
                                    }
                                }}
                                onPressEnter={triggerSearch}
                            />
                        </Form.Item>
                        <Form.Item label="登录账号" className="mb-0!">
                            <Input
                                allowClear
                                placeholder="用户名 / 昵称"
                                style={{ width: 145 }}
                                value={usernameInput}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setUsernameInput(val);
                                    if (val === '') {
                                        void table.search({
                                            username: undefined,
                                        });
                                    }
                                }}
                                onPressEnter={triggerSearch}
                            />
                        </Form.Item>
                        <Form.Item label="IP 地址" className="mb-0!">
                            <Input
                                allowClear
                                placeholder="登录 IP"
                                style={{ width: 145 }}
                                value={ipInput}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setIpInput(val);
                                    if (val === '') {
                                        void table.search({
                                            ipaddr: undefined,
                                        });
                                    }
                                }}
                                onPressEnter={triggerSearch}
                            />
                        </Form.Item>
                        <Form.Item label="状态" className="mb-0!">
                            <Select
                                allowClear
                                placeholder="全部状态"
                                style={{ width: 110 }}
                                value={table.params.status}
                                options={[
                                    { label: '成功', value: '0' },
                                    { label: '失败', value: '1' },
                                ]}
                                onChange={(val) =>
                                    void table.search({ status: val })
                                }
                            />
                        </Form.Item>
                        <Form.Item label="登录时间" className="mb-0!">
                            <DatePicker.RangePicker
                                allowClear
                                value={dateRange}
                                onChange={handleDateRangeChange}
                            />
                        </Form.Item>
                        <Form.Item className="mb-0!">
                            <Space size={8}>
                                <Button
                                    type="primary"
                                    icon={<SearchOutlined />}
                                    onClick={triggerSearch}
                                >
                                    搜索
                                </Button>
                                <Button
                                    icon={<ReloadOutlined />}
                                    onClick={() => {
                                        setUsernameInput('');
                                        setIpInput('');
                                        setDateRange(null);
                                        void table.reset();
                                    }}
                                >
                                    重置
                                </Button>
                            </Space>
                        </Form.Item>
                    </Form>
                </AdminFilterCard>

                <AdminTableCard>
                    <TableToolbar
                        left={
                            <Space wrap size={8}>
                                {selectedRowKeys.length > 0 && canDelete && (
                                    <Popconfirm
                                        title={`确认删除选中的 ${selectedRowKeys.length} 条登录日志？`}
                                        okButtonProps={{ danger: true }}
                                        onConfirm={() =>
                                            void handleBatchDelete()
                                        }
                                    >
                                        <Button
                                            danger
                                            icon={<DeleteOutlined />}
                                        >
                                            批量删除 ({selectedRowKeys.length})
                                        </Button>
                                    </Popconfirm>
                                )}
                                {canDelete && (
                                    <Popconfirm
                                        title="确认清空全部登录日志？"
                                        description="清空后不可恢复，请谨慎操作。"
                                        okText="确认清空"
                                        okButtonProps={{ danger: true }}
                                        onConfirm={() => void handleClean()}
                                    >
                                        <Button
                                            danger
                                            icon={<ClearOutlined />}
                                            disabled={table.total === 0}
                                        >
                                            清空日志
                                        </Button>
                                    </Popconfirm>
                                )}
                            </Space>
                        }
                        onReload={() => void table.reload()}
                        density={table.density}
                        onDensityChange={table.setDensity}
                        bordered={table.bordered}
                        onBorderedChange={table.setBordered}
                        columnOptions={columnOptions}
                        hiddenColumnKeys={hiddenKeys}
                        onToggleColumn={toggleColumn}
                        onResetColumns={resetColumns}
                    />

                    <Table<LoginRecordItem>
                        {...table.tableProps}
                        rowKey="id"
                        columns={visibleColumns}
                        scroll={{ x: 1080 }}
                        rowSelection={
                            canDelete
                                ? {
                                      selectedRowKeys,
                                      onChange: (keys) =>
                                          setSelectedRowKeys(keys.map(Number)),
                                  }
                                : undefined
                        }
                    />
                </AdminTableCard>
            </Flex>
        </>
    );
}
