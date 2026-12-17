import {
    AuditOutlined,
    ClearOutlined,
    CopyOutlined,
    DeleteOutlined,
    EyeOutlined,
    ReloadOutlined,
    SearchOutlined,
} from '@ant-design/icons';
import { Head } from '@inertiajs/react';
import type { DescriptionsProps, TableColumnsType } from 'antd';
import {
    App,
    Button,
    DatePicker,
    Descriptions,
    Drawer,
    Flex,
    Form,
    Input,
    Popconfirm,
    Select,
    Space,
    Spin,
    Table,
    Tag,
    theme,
    Tooltip,
    Typography,
} from 'antd';
import {
    type ComponentProps,
    useCallback,
    useEffect,
    useMemo,
    useState,
} from 'react';
import {
    batchDestroy,
    clean,
    destroy,
    index as fetchOperationLogs,
    modules as fetchModules,
    show as fetchOperationLogDetail,
} from '@/actions/App/Http/Controllers/Admin/OperationLogController';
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
import { useClipboard } from '@/hooks/use-clipboard';
import { adminHttp, formatDateTime } from '@/lib/admin-http';
import type {
    ApiResponse,
    OperationLogRecord,
    PaginatedResponse,
} from '@/types';

type OperationLogQueryParams = {
    username?: string;
    module?: string;
    method?: string;
    status?: number;
    start_date?: string;
    end_date?: string;
};

type DateRangeValue = ComponentProps<typeof DatePicker.RangePicker>['value'];

const METHOD_TAG_COLORS: Record<string, string> = {
    POST: 'green',
    PUT: 'orange',
    PATCH: 'gold',
    DELETE: 'red',
};

export default function AdminOperationLogsPage() {
    const { message } = App.useApp();
    const { token } = theme.useToken();
    const { can } = useAdminAuth();
    const [, copy] = useClipboard();

    const [selectedRowKeys, setSelectedRowKeys] = useState<number[]>([]);
    const [moduleOptions, setModuleOptions] = useState<string[]>([]);
    const [usernameInput, setUsernameInput] = useState('');
    const [dateRange, setDateRange] = useState<DateRangeValue>(null);

    const [detailOpen, setDetailOpen] = useState(false);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailRecord, setDetailRecord] = useState<OperationLogRecord | null>(
        null,
    );

    const table = useAdminTable<OperationLogRecord, OperationLogQueryParams>({
        defaultPageSize: 15,
        request: (query) =>
            adminHttp.get<PaginatedResponse<OperationLogRecord>>(
                fetchOperationLogs.url({ query }),
            ),
    });

    useEffect(() => {
        let active = true;

        void adminHttp
            .get<ApiResponse<string[]>>(fetchModules.url())
            .then((res) => {
                if (active) {
                    setModuleOptions(res.data ?? []);
                }
            })
            .catch(() => {
                // Keep filter usable even if module list fails to load
            });

        return () => {
            active = false;
        };
    }, []);

    const openDetail = useCallback(
        async (record: OperationLogRecord) => {
            setDetailRecord(record);
            setDetailOpen(true);
            setDetailLoading(true);
            try {
                const res = await adminHttp.get<
                    ApiResponse<OperationLogRecord>
                >(fetchOperationLogDetail.url(record.id));
                if (res.data) {
                    setDetailRecord(res.data);
                }
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '加载日志详情失败',
                );
            } finally {
                setDetailLoading(false);
            }
        },
        [message],
    );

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
            message.success('操作日志已清空');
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

    const handleCopyParams = async () => {
        if (!detailRecord?.request_params) {
            return;
        }
        const ok = await copy(
            JSON.stringify(detailRecord.request_params, null, 2),
        );
        if (ok) {
            message.success('已复制请求参数');
        } else {
            message.error('复制失败，请手动复制');
        }
    };

    const columns = useMemo<TableColumnsType<OperationLogRecord>>(
        () => [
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
                title: '操作模块',
                dataIndex: 'module',
                width: 112,
                render: (mod: string) => (
                    <Tag color="blue" style={{ marginInlineEnd: 0 }}>
                        {mod || '系统管理'}
                    </Tag>
                ),
            },
            {
                title: '操作内容',
                dataIndex: 'action',
                align: 'left',
                width: 168,
                ellipsis: true,
                render: (action: string, record) => (
                    <Button
                        type="link"
                        style={{
                            padding: 0,
                            display: 'inline-block',
                            maxWidth: '100%',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                        }}
                        onClick={() => void openDetail(record)}
                    >
                        {action}
                    </Button>
                ),
            },
            {
                title: '请求方式',
                dataIndex: 'method',
                width: 92,
                sorter: true,
                render: (method: string) => (
                    <Tag
                        color={METHOD_TAG_COLORS[method] ?? 'default'}
                        style={{ marginInlineEnd: 0 }}
                    >
                        {method}
                    </Tag>
                ),
            },
            {
                title: '请求路径',
                dataIndex: 'path',
                align: 'left',
                ellipsis: true,
                render: (path: string) => (
                    <Tooltip title={path}>
                        <Typography.Text
                            code
                            style={{ fontSize: 12 }}
                            className="inline-block max-w-full truncate"
                        >
                            {path}
                        </Typography.Text>
                    </Tooltip>
                ),
            },
            {
                title: '操作人',
                dataIndex: 'nickname',
                width: 126,
                ellipsis: true,
                render: (_: string, record) => (
                    <Tooltip title={`${record.nickname} (${record.username})`}>
                        <span>{record.nickname || record.username}</span>
                    </Tooltip>
                ),
            },
            {
                title: '操作 IP',
                dataIndex: 'ip',
                width: 136,
                render: (ip: string, record) => (
                    <Tooltip title={record.location || '未知'}>
                        <span className="tabular-nums">{ip || '-'}</span>
                    </Tooltip>
                ),
            },
            {
                title: '状态',
                dataIndex: 'status',
                width: 86,
                sorter: true,
                render: (status: number) => (
                    <AdminStatusBadge
                        active={status === 1}
                        activeText="成功"
                        inactiveText="失败"
                    />
                ),
            },
            {
                title: '耗时',
                dataIndex: 'duration_ms',
                width: 86,
                sorter: true,
                render: (ms: number) => (
                    <span className="tabular-nums">{ms} ms</span>
                ),
            },
            {
                title: '操作时间',
                dataIndex: 'operated_at',
                width: 168,
                sorter: true,
                render: (value: string) => (
                    <span className="tabular-nums">
                        {formatDateTime(value)}
                    </span>
                ),
            },
            {
                title: '操作',
                key: 'actions',
                align: 'center',
                fixed: 'right',
                width: 140,
                render: (_, record) => (
                    <TableActions
                        items={[
                            {
                                key: 'detail',
                                label: '详情',
                                icon: <EyeOutlined />,
                                onClick: () => void openDetail(record),
                            },
                            {
                                key: 'delete',
                                label: '删除',
                                icon: <DeleteOutlined />,
                                danger: true,
                                hidden: !can('system.log.operation.delete'),
                                confirm: {
                                    title: '确认删除该条操作日志？',
                                },
                                onClick: () => handleDelete(record.id),
                            },
                        ]}
                    />
                ),
            },
        ],
        [can, handleDelete, openDetail],
    );

    const {
        visibleColumns,
        hiddenKeys,
        columnOptions,
        toggleColumn,
        resetColumns,
    } = useTableColumns(columns);

    const detailItems = useMemo<DescriptionsProps['items']>(() => {
        if (!detailRecord) {
            return [];
        }

        return [
            {
                key: 'module',
                label: '操作模块',
                children: (
                    <Tag color="blue" style={{ marginInlineEnd: 0 }}>
                        {detailRecord.module || '系统管理'}
                    </Tag>
                ),
            },
            {
                key: 'action',
                label: '操作内容',
                children: detailRecord.action,
            },
            {
                key: 'operator',
                label: '操作人',
                children: `${detailRecord.nickname || '-'} (${detailRecord.username || '-'} #${detailRecord.admin_id})`,
            },
            {
                key: 'operated_at',
                label: '操作时间',
                children: (
                    <span className="tabular-nums">
                        {formatDateTime(detailRecord.operated_at)}
                    </span>
                ),
            },
            {
                key: 'method',
                label: '请求方式',
                children: (
                    <Space size={6}>
                        <Tag
                            color={
                                METHOD_TAG_COLORS[detailRecord.method] ??
                                'default'
                            }
                            style={{ marginInlineEnd: 0 }}
                        >
                            {detailRecord.method}
                        </Tag>
                        <Tag style={{ marginInlineEnd: 0 }}>
                            HTTP {detailRecord.response_code}
                        </Tag>
                    </Space>
                ),
            },
            {
                key: 'status',
                label: '执行结果',
                children: (
                    <Space size={10}>
                        <AdminStatusBadge
                            active={detailRecord.status === 1}
                            activeText="成功"
                            inactiveText="失败"
                        />
                        <Typography.Text
                            type="secondary"
                            className="text-xs tabular-nums"
                        >
                            {detailRecord.duration_ms} ms
                        </Typography.Text>
                    </Space>
                ),
            },
            {
                key: 'route_name',
                label: '路由名称',
                span: 2,
                children: detailRecord.route_name ? (
                    <Typography.Text code>
                        {detailRecord.route_name}
                    </Typography.Text>
                ) : (
                    '-'
                ),
            },
            {
                key: 'path',
                label: '请求路径',
                span: 2,
                children: (
                    <Typography.Text code>{detailRecord.path}</Typography.Text>
                ),
            },
            {
                key: 'ip',
                label: '操作 IP',
                children: (
                    <span className="tabular-nums">
                        {detailRecord.ip || '-'}
                    </span>
                ),
            },
            {
                key: 'location',
                label: '操作地点',
                children: detailRecord.location || '-',
            },
            {
                key: 'browser',
                label: '浏览器',
                children: detailRecord.browser || '-',
            },
            {
                key: 'os',
                label: '操作系统',
                children: detailRecord.os || '-',
            },
            {
                key: 'user_agent',
                label: 'User-Agent',
                span: 2,
                children: (
                    <Typography.Text
                        type="secondary"
                        className="text-xs break-all"
                    >
                        {detailRecord.user_agent || '-'}
                    </Typography.Text>
                ),
            },
        ];
    }, [detailRecord]);

    const formattedParams = useMemo(() => {
        if (
            !detailRecord?.request_params ||
            Object.keys(detailRecord.request_params).length === 0
        ) {
            return '';
        }

        return JSON.stringify(detailRecord.request_params, null, 2);
    }, [detailRecord]);

    return (
        <>
            <Head title="操作日志" />

            <Flex vertical gap={16}>
                <AdminFilterCard>
                    <Form layout="inline" className="gap-y-2.5">
                        <Form.Item label="关键词" className="mb-0!">
                            <Input
                                allowClear
                                placeholder="操作内容 / 路径 / 账号 / IP"
                                style={{ width: 220 }}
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
                        <Form.Item label="模块" className="mb-0!">
                            <Select
                                allowClear
                                showSearch
                                placeholder="全部模块"
                                style={{ width: 135 }}
                                value={table.params.module}
                                options={moduleOptions.map((mod) => ({
                                    label: mod,
                                    value: mod,
                                }))}
                                onChange={(val) =>
                                    void table.search({ module: val })
                                }
                            />
                        </Form.Item>
                        <Form.Item label="方式" className="mb-0!">
                            <Select
                                allowClear
                                placeholder="全部方式"
                                style={{ width: 110 }}
                                value={table.params.method}
                                options={[
                                    { label: 'POST', value: 'POST' },
                                    { label: 'PUT', value: 'PUT' },
                                    { label: 'PATCH', value: 'PATCH' },
                                    { label: 'DELETE', value: 'DELETE' },
                                ]}
                                onChange={(val) =>
                                    void table.search({ method: val })
                                }
                            />
                        </Form.Item>
                        <Form.Item label="状态" className="mb-0!">
                            <Select
                                allowClear
                                placeholder="全部状态"
                                style={{ width: 105 }}
                                value={table.params.status}
                                options={[
                                    { label: '成功', value: 1 },
                                    { label: '失败', value: 0 },
                                ]}
                                onChange={(val) =>
                                    void table.search({ status: val })
                                }
                            />
                        </Form.Item>
                        <Form.Item label="操作人" className="mb-0!">
                            <Input
                                allowClear
                                placeholder="账号 / 昵称"
                                style={{ width: 135 }}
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
                        <Form.Item label="操作时间" className="mb-0!">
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
                                {selectedRowKeys.length > 0 &&
                                    can('system.log.operation.delete') && (
                                        <Popconfirm
                                            title={`确认删除选中的 ${selectedRowKeys.length} 条操作日志？`}
                                            okButtonProps={{ danger: true }}
                                            onConfirm={() =>
                                                void handleBatchDelete()
                                            }
                                        >
                                            <Button
                                                danger
                                                icon={<DeleteOutlined />}
                                            >
                                                批量删除 (
                                                {selectedRowKeys.length})
                                            </Button>
                                        </Popconfirm>
                                    )}
                                {can('system.log.operation.delete') && (
                                    <Popconfirm
                                        title="确认清空全部操作日志？"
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

                    <Table<OperationLogRecord>
                        {...table.tableProps}
                        rowKey="id"
                        columns={visibleColumns}
                        scroll={{ x: 1260 }}
                        rowSelection={
                            can('system.log.operation.delete')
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

            <Drawer
                title={
                    <Flex align="center" gap={8}>
                        <AuditOutlined style={{ color: token.colorPrimary }} />
                        <span>操作日志详情</span>
                    </Flex>
                }
                open={detailOpen}
                size={640}
                onClose={() => {
                    setDetailOpen(false);
                    setDetailRecord(null);
                }}
                destroyOnHidden
            >
                {detailRecord && (
                    <Flex vertical gap={16}>
                        <Descriptions
                            bordered
                            size="small"
                            column={2}
                            styles={{ label: { width: 96 } }}
                            items={detailItems}
                        />

                        {detailRecord.error_message && (
                            <Flex vertical gap={6}>
                                <Typography.Text strong type="danger">
                                    错误信息
                                </Typography.Text>
                                <div
                                    className="rounded-lg p-3 text-xs leading-relaxed break-all whitespace-pre-wrap"
                                    style={{
                                        background: token.colorErrorBg,
                                        border: `1px solid ${token.colorErrorBorder}`,
                                        color: token.colorErrorText,
                                    }}
                                >
                                    {detailRecord.error_message}
                                </div>
                            </Flex>
                        )}

                        <Flex vertical gap={6}>
                            <Flex justify="space-between" align="center">
                                <Typography.Text strong>
                                    请求参数（已自动脱敏）
                                </Typography.Text>
                                {formattedParams && (
                                    <Button
                                        size="small"
                                        type="text"
                                        icon={<CopyOutlined />}
                                        onClick={() => void handleCopyParams()}
                                    >
                                        复制 JSON
                                    </Button>
                                )}
                            </Flex>
                            <Spin spinning={detailLoading}>
                                <pre
                                    className="m-0 max-h-80 overflow-auto rounded-lg p-3 font-mono text-xs leading-relaxed"
                                    style={{
                                        background: token.colorBgLayout,
                                        border: `1px solid ${token.colorBorderSecondary}`,
                                        color: token.colorText,
                                    }}
                                >
                                    {formattedParams || '无请求参数'}
                                </pre>
                            </Spin>
                        </Flex>
                    </Flex>
                )}
            </Drawer>
        </>
    );
}
