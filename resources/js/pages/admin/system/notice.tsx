import {
    DeleteOutlined,
    EditOutlined,
    EyeOutlined,
    PlusOutlined,
    SoundOutlined,
} from '@ant-design/icons';
import { Head } from '@inertiajs/react';
import { useEcho } from '@laravel/echo-react';
import type { TableColumnsType } from 'antd';
import {
    App,
    Badge,
    Button,
    Col,
    Flex,
    Form,
    Input,
    Modal,
    Popconfirm,
    Radio,
    Row,
    Select,
    Space,
    Table,
    Tag,
    Typography,
    theme,
} from 'antd';
import { useCallback, useMemo, useState } from 'react';
import {
    batchDestroy,
    destroy,
    index as fetchNotices,
    store,
    update,
} from '@/actions/App/Http/Controllers/Admin/NoticeController';
import {
    TableActions,
    TableToolbar,
    useTableColumns,
} from '@/components/admin';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { useAdminTable } from '@/hooks/use-admin-table';
import { useAdminLayout } from '@/layouts/admin/layout-context';
import type { AdminNoticeChangedPayload } from '@/layouts/admin/notice-bell';
import { adminHttp, formatDateTime } from '@/lib/admin-http';
import type { NoticeRecord, PaginatedResponse } from '@/types';

type NoticeQueryParams = {
    type?: number;
    status?: number;
    creator?: string;
};

type NoticeFormValues = {
    title: string;
    type: number;
    status: number;
    content?: string;
    remark?: string;
};

const NOTICE_TYPE_META: Record<number, { label: string; color: string }> = {
    1: { label: '通知', color: 'warning' },
    2: { label: '公告', color: 'success' },
};

export default function AdminNoticesPage() {
    const { message } = App.useApp();
    const { token } = theme.useToken();
    const { can } = useAdminAuth();
    const { palette } = useAdminLayout();

    const [selectedRowKeys, setSelectedRowKeys] = useState<number[]>([]);
    const [creatorInput, setCreatorInput] = useState('');

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<NoticeRecord | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [form] = Form.useForm<NoticeFormValues>();

    const [viewing, setViewing] = useState<NoticeRecord | null>(null);

    const table = useAdminTable<NoticeRecord, NoticeQueryParams>({
        defaultPageSize: 15,
        request: (query) =>
            adminHttp.get<PaginatedResponse<NoticeRecord>>(
                fetchNotices.url({ query }),
            ),
    });

    useEcho<AdminNoticeChangedPayload>(
        'admin.notices',
        '.notice.changed',
        () => {
            void table.reload();
        },
        [table.reload],
        'private',
    );

    const openCreate = () => {
        setEditing(null);
        form.resetFields();
        form.setFieldsValue({
            type: 1,
            status: 0,
            content: '',
            remark: '',
        });
        setModalOpen(true);
    };

    const openEdit = useCallback(
        (record: NoticeRecord) => {
            setEditing(record);
            form.setFieldsValue({
                title: record.title,
                type: record.type,
                status: record.status,
                content: record.content ?? '',
                remark: record.remark ?? '',
            });
            setModalOpen(true);
        },
        [form],
    );

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();
            setSubmitting(true);

            if (editing) {
                await adminHttp.put(update.url(editing.id), values);
                message.success('通知公告更新成功');
            } else {
                await adminHttp.post(store.url(), values);
                message.success('通知公告发布成功');
            }

            setModalOpen(false);
            await table.reload();
        } catch (error) {
            if (error instanceof Error) {
                message.error(error.message);
            }
        } finally {
            setSubmitting(false);
        }
    };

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

    const columns = useMemo<TableColumnsType<NoticeRecord>>(
        () => [
            {
                title: 'ID',
                dataIndex: 'id',
                width: 68,
                sorter: true,
            },
            {
                title: '公告标题',
                dataIndex: 'title',
                align: 'left',
                ellipsis: true,
                render: (title: string, record) => (
                    <Button
                        type="link"
                        style={{
                            padding: 0,
                            display: 'inline-block',
                            maxWidth: '100%',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                        }}
                        onClick={() => setViewing(record)}
                    >
                        {title}
                    </Button>
                ),
            },
            {
                title: '公告类型',
                dataIndex: 'type',
                width: 96,
                sorter: true,
                render: (type: number) => {
                    const meta = NOTICE_TYPE_META[type] ?? NOTICE_TYPE_META[1];
                    return <Tag color={meta.color}>{meta.label}</Tag>;
                },
            },
            {
                title: '状态',
                dataIndex: 'status',
                width: 88,
                sorter: true,
                render: (status: number) =>
                    status === 0 ? (
                        <Badge status="success" text="正常" />
                    ) : (
                        <Badge status="error" text="关闭" />
                    ),
            },
            {
                title: '创建人',
                dataIndex: 'creator_name',
                width: 115,
            },
            {
                title: '创建时间',
                dataIndex: 'created_at',
                width: 165,
                sorter: true,
                render: (value: string) => formatDateTime(value),
            },
            {
                title: '操作',
                key: 'actions',
                align: 'center',
                fixed: 'right',
                width: 195,
                render: (_, record) => (
                    <TableActions
                        items={[
                            {
                                key: 'view',
                                label: '查看',
                                icon: <EyeOutlined />,
                                onClick: () => setViewing(record),
                            },
                            {
                                key: 'edit',
                                label: '编辑',
                                icon: <EditOutlined />,
                                hidden: !can('system.notice.update'),
                                onClick: () => openEdit(record),
                            },
                            {
                                key: 'delete',
                                label: '删除',
                                icon: <DeleteOutlined />,
                                danger: true,
                                hidden: !can('system.notice.delete'),
                                confirm: {
                                    title: '确认删除该通知公告？',
                                },
                                onClick: () => handleDelete(record.id),
                            },
                        ]}
                    />
                ),
            },
        ],
        [can, handleDelete, openEdit],
    );

    const {
        visibleColumns,
        hiddenKeys,
        columnOptions,
        toggleColumn,
        resetColumns,
    } = useTableColumns(columns);

    const viewingMeta = viewing
        ? (NOTICE_TYPE_META[viewing.type] ?? NOTICE_TYPE_META[1])
        : null;

    return (
        <>
            <Head title="通知公告" />

            <Flex vertical gap={16}>
                <Flex justify="space-between" align="center" wrap gap={12}>
                    <div>
                        <Typography.Title level={4} style={{ margin: 0 }}>
                            通知公告
                        </Typography.Title>
                        <Typography.Text type="secondary">
                            发布与管理系统通知、版本公告及运维提醒信息
                        </Typography.Text>
                    </div>
                    <Space>
                        {selectedRowKeys.length > 0 &&
                            can('system.notice.delete') && (
                                <Popconfirm
                                    title={`确认删除选中的 ${selectedRowKeys.length} 条通知公告？`}
                                    onConfirm={() => void handleBatchDelete()}
                                >
                                    <Button danger icon={<DeleteOutlined />}>
                                        批量删除 ({selectedRowKeys.length})
                                    </Button>
                                </Popconfirm>
                            )}
                        {can('system.notice.create') && (
                            <Button
                                type="primary"
                                icon={<PlusOutlined />}
                                onClick={openCreate}
                            >
                                新增公告
                            </Button>
                        )}
                    </Space>
                </Flex>

                <TableToolbar
                    keyword={table.keyword}
                    keywordPlaceholder="搜索公告标题 / 备注"
                    onKeywordChange={table.setKeyword}
                    onSearch={(val) => void table.searchByKeyword(val)}
                    left={
                        <Space wrap>
                            <Select
                                allowClear
                                placeholder="公告类型"
                                style={{ width: 115 }}
                                value={table.params.type}
                                options={[
                                    { label: '通知', value: 1 },
                                    { label: '公告', value: 2 },
                                ]}
                                onChange={(val) =>
                                    void table.search({ type: val })
                                }
                            />
                            <Select
                                allowClear
                                placeholder="公告状态"
                                style={{ width: 115 }}
                                value={table.params.status}
                                options={[
                                    { label: '正常', value: 0 },
                                    { label: '关闭', value: 1 },
                                ]}
                                onChange={(val) =>
                                    void table.search({ status: val })
                                }
                            />
                            <Input
                                allowClear
                                placeholder="创建人"
                                style={{ width: 130 }}
                                value={creatorInput}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setCreatorInput(val);
                                    if (val === '') {
                                        void table.search({
                                            creator: undefined,
                                        });
                                    }
                                }}
                                onPressEnter={() =>
                                    void table.search({
                                        creator:
                                            creatorInput.trim() || undefined,
                                    })
                                }
                            />
                            <Button
                                onClick={() => {
                                    setCreatorInput('');
                                    void table.reset();
                                }}
                            >
                                重置
                            </Button>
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

                <Table<NoticeRecord>
                    {...table.tableProps}
                    rowKey="id"
                    columns={visibleColumns}
                    scroll={{ x: 880 }}
                    rowSelection={
                        can('system.notice.delete')
                            ? {
                                  selectedRowKeys,
                                  onChange: (keys) =>
                                      setSelectedRowKeys(keys.map(Number)),
                              }
                            : undefined
                    }
                />
            </Flex>

            <Modal
                title={editing ? '编辑通知公告' : '新增通知公告'}
                open={modalOpen}
                width={720}
                confirmLoading={submitting}
                onOk={() => void handleSubmit()}
                onCancel={() => setModalOpen(false)}
                destroyOnHidden
            >
                <Form<NoticeFormValues> form={form} layout="vertical">
                    <Form.Item
                        name="title"
                        label="公告标题"
                        rules={[
                            { required: true, message: '请输入公告标题' },
                            { max: 100, message: '公告标题不能超过 100 字' },
                        ]}
                    >
                        <Input
                            maxLength={100}
                            showCount
                            placeholder="请输入公告标题"
                        />
                    </Form.Item>

                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item
                                name="type"
                                label="公告类型"
                                rules={[{ required: true }]}
                            >
                                <Radio.Group
                                    optionType="button"
                                    buttonStyle="solid"
                                >
                                    <Radio.Button value={1}>通知</Radio.Button>
                                    <Radio.Button value={2}>公告</Radio.Button>
                                </Radio.Group>
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="status"
                                label="状态"
                                rules={[{ required: true }]}
                            >
                                <Radio.Group
                                    optionType="button"
                                    buttonStyle="solid"
                                >
                                    <Radio.Button value={0}>正常</Radio.Button>
                                    <Radio.Button value={1}>关闭</Radio.Button>
                                </Radio.Group>
                            </Form.Item>
                        </Col>
                    </Row>

                    <Form.Item name="content" label="公告内容">
                        <Input.TextArea
                            rows={8}
                            placeholder="请输入通知或公告的详细内容..."
                        />
                    </Form.Item>

                    <Form.Item name="remark" label="备注">
                        <Input maxLength={255} placeholder="可选备注说明" />
                    </Form.Item>
                </Form>
            </Modal>

            <Modal
                title={
                    viewing ? (
                        <Flex align="center" gap={8}>
                            <SoundOutlined
                                style={{ color: token.colorPrimary }}
                            />
                            {viewingMeta && (
                                <Tag
                                    color={viewingMeta.color}
                                    style={{ marginInlineEnd: 0 }}
                                >
                                    {viewingMeta.label}
                                </Tag>
                            )}
                            <span className="truncate">{viewing.title}</span>
                        </Flex>
                    ) : null
                }
                open={viewing !== null}
                width={640}
                footer={
                    <Space>
                        {viewing && can('system.notice.update') && (
                            <Button
                                icon={<EditOutlined />}
                                onClick={() => {
                                    const target = viewing;
                                    setViewing(null);
                                    openEdit(target);
                                }}
                            >
                                编辑
                            </Button>
                        )}
                        <Button type="primary" onClick={() => setViewing(null)}>
                            关闭
                        </Button>
                    </Space>
                }
                onCancel={() => setViewing(null)}
                destroyOnHidden
            >
                {viewing && (
                    <Flex vertical gap={14} className="pt-2">
                        <Flex
                            wrap
                            align="center"
                            gap={16}
                            className="text-xs"
                            style={{ color: palette.textSecondary }}
                        >
                            <span>
                                状态：
                                {viewing.status === 0 ? (
                                    <Badge status="success" text="正常" />
                                ) : (
                                    <Badge status="error" text="关闭" />
                                )}
                            </span>
                            <span>创建人：{viewing.creator_name}</span>
                            <span>
                                发布时间：{formatDateTime(viewing.created_at)}
                            </span>
                            {viewing.remark && (
                                <span>备注：{viewing.remark}</span>
                            )}
                        </Flex>

                        <div
                            className="min-h-[140px] rounded-lg p-4 text-sm leading-relaxed whitespace-pre-wrap"
                            style={{
                                background: palette.bodyBg,
                                border: `1px solid ${palette.borderColor}`,
                                color: palette.textPrimary,
                            }}
                        >
                            {viewing.content || '暂无公告正文内容'}
                        </div>
                    </Flex>
                )}
            </Modal>
        </>
    );
}
