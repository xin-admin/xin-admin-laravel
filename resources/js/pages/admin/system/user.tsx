import {
    ApartmentOutlined,
    BankOutlined,
    DeleteOutlined,
    EditOutlined,
    MenuFoldOutlined,
    MenuUnfoldOutlined,
    PlusOutlined,
    RedoOutlined,
    ReloadOutlined,
    SearchOutlined,
    TeamOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { Head } from '@inertiajs/react';
import type { TableColumnsType, TreeDataNode, TreeSelectProps } from 'antd';
import {
    App,
    Avatar,
    Badge,
    Button,
    Card,
    Col,
    Empty,
    Flex,
    Form,
    Input,
    Modal,
    Radio,
    Row,
    Select,
    Space,
    Spin,
    Table,
    Tag,
    Tooltip,
    Tree,
    TreeSelect,
    theme,
} from 'antd';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    depts as fetchDeptOptions,
    destroy,
    index as fetchUsers,
    resetPassword,
    roles as fetchRoleOptions,
    store,
    update,
} from '@/actions/App/Http/Controllers/Admin/AdminUserController';
import {
    TableActions,
    TableToolbar,
    useTableColumns,
} from '@/components/admin';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import type { TableDensity } from '@/hooks/use-admin-table';
import { adminHttp, formatDateTime } from '@/lib/admin-http';
import type {
    AdminRecord,
    ApiResponse,
    DeptOptionNode,
    PaginatedResponse,
    RoleOption,
} from '@/types';

type DeptTreeSelectData = NonNullable<TreeSelectProps['treeData']>;

function toDeptTreeSelectData(nodes: DeptOptionNode[]): DeptTreeSelectData {
    return nodes.map((node) => ({
        title: node.name,
        value: node.dept_id,
        children: node.children
            ? toDeptTreeSelectData(node.children)
            : undefined,
    }));
}

function flattenDeptMap(
    nodes: DeptOptionNode[],
    acc: Record<number, string> = {},
): Record<number, string> {
    for (const node of nodes) {
        acc[node.dept_id] = node.name;
        if (node.children) {
            flattenDeptMap(node.children, acc);
        }
    }
    return acc;
}

function collectDeptKeys(
    nodes: DeptOptionNode[],
    acc: number[] = [],
): number[] {
    for (const node of nodes) {
        acc.push(node.dept_id);
        if (node.children && node.children.length > 0) {
            collectDeptKeys(node.children, acc);
        }
    }
    return acc;
}

function filterDeptNodes(
    nodes: DeptOptionNode[],
    keyword: string,
): DeptOptionNode[] {
    const kw = keyword.trim().toLowerCase();
    if (!kw) {
        return nodes;
    }

    const result: DeptOptionNode[] = [];
    for (const node of nodes) {
        const matchedChildren = node.children
            ? filterDeptNodes(node.children, keyword)
            : [];
        if (
            node.name.toLowerCase().includes(kw) ||
            matchedChildren.length > 0
        ) {
            result.push({
                ...node,
                children:
                    matchedChildren.length > 0 ? matchedChildren : undefined,
            });
        }
    }
    return result;
}

function renderDeptIcon(type?: number) {
    if (type === 0) {
        return <BankOutlined />;
    }
    if (type === 2) {
        return <UserOutlined />;
    }
    return <TeamOutlined />;
}

export default function AdminUsersPage() {
    const { message } = App.useApp();
    const { token } = theme.useToken();
    const { can } = useAdminAuth();

    const [loading, setLoading] = useState(false);
    const [records, setRecords] = useState<AdminRecord[]>([]);
    const [total, setTotal] = useState(0);
    const [current, setCurrent] = useState(1);
    const [pageSize, setPageSize] = useState(15);
    const [keyword, setKeyword] = useState('');
    const [deptFilter, setDeptFilter] = useState<number | undefined>();
    const [statusFilter, setStatusFilter] = useState<number | undefined>();

    const [density, setDensity] = useState<TableDensity>('middle');
    const [bordered, setBordered] = useState(true);

    const [roleOptions, setRoleOptions] = useState<RoleOption[]>([]);
    const [deptTree, setDeptTree] = useState<DeptOptionNode[]>([]);
    const [deptLoading, setDeptLoading] = useState(false);
    const [deptKeyword, setDeptKeyword] = useState('');
    const [expandedDeptKeys, setExpandedDeptKeys] = useState<number[]>([0]);

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<AdminRecord | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [form] = Form.useForm();

    const [resetOpen, setResetOpen] = useState(false);
    const [resetTarget, setResetTarget] = useState<AdminRecord | null>(null);
    const [resetSubmitting, setResetSubmitting] = useState(false);
    const [resetForm] = Form.useForm();

    const canViewDepts = can('system.user.dept');

    const cardHeaderStyle = useMemo(
        () => ({
            backgroundColor: token.colorFillAlter,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
        }),
        [token.colorFillAlter, token.colorBorderSecondary],
    );

    const roleMap = useMemo(() => {
        const map: Record<number, string> = {};
        for (const r of roleOptions) {
            map[r.role_id] = r.name;
        }
        return map;
    }, [roleOptions]);

    const deptMap = useMemo(() => flattenDeptMap(deptTree), [deptTree]);
    const deptTreeSelectData = useMemo(
        () => toDeptTreeSelectData(deptTree),
        [deptTree],
    );
    const filteredDeptTree = useMemo(
        () => filterDeptNodes(deptTree, deptKeyword),
        [deptTree, deptKeyword],
    );
    const allDeptKeys = useMemo(
        () => [0, ...collectDeptKeys(deptTree)],
        [deptTree],
    );
    const isAllExpanded =
        allDeptKeys.length > 1 &&
        allDeptKeys.every((key) => expandedDeptKeys.includes(key));

    const buildDeptNavNodes = useCallback(
        (nodes: DeptOptionNode[]): TreeDataNode[] =>
            nodes.map((node) => {
                const isSelected = deptFilter === node.dept_id;
                return {
                    key: node.dept_id,
                    title: (
                        <div className="flex min-w-0 items-center gap-1.5 py-0.5">
                            <span
                                className="flex shrink-0 items-center text-[13px]"
                                style={{
                                    color: isSelected
                                        ? token.colorPrimary
                                        : token.colorTextSecondary,
                                }}
                            >
                                {renderDeptIcon(node.type)}
                            </span>
                            <span
                                className="truncate text-[13px]"
                                style={{
                                    fontWeight: isSelected ? 600 : 400,
                                    color: isSelected
                                        ? token.colorPrimary
                                        : token.colorText,
                                }}
                            >
                                {node.name}
                            </span>
                        </div>
                    ),
                    children: node.children
                        ? buildDeptNavNodes(node.children)
                        : undefined,
                };
            }),
        [deptFilter, token],
    );

    const deptNavTreeData = useMemo<TreeDataNode[]>(() => {
        const isRootSelected = deptFilter === undefined;
        const children = buildDeptNavNodes(filteredDeptTree);

        if (deptKeyword.trim() !== '') {
            return children;
        }

        return [
            {
                key: 0,
                title: (
                    <div className="flex min-w-0 items-center gap-1.5 py-0.5">
                        <span
                            className="flex shrink-0 items-center text-[13px]"
                            style={{
                                color: isRootSelected
                                    ? token.colorPrimary
                                    : token.colorTextSecondary,
                            }}
                        >
                            <ApartmentOutlined />
                        </span>
                        <span
                            className="truncate text-[13px]"
                            style={{
                                fontWeight: isRootSelected ? 600 : 500,
                                color: isRootSelected
                                    ? token.colorPrimary
                                    : token.colorText,
                            }}
                        >
                            全部部门
                        </span>
                    </div>
                ),
                children,
            },
        ];
    }, [deptFilter, deptKeyword, filteredDeptTree, buildDeptNavNodes, token]);

    const loadList = useCallback(
        async (
            page = current,
            size = pageSize,
            kw = keyword,
            deptId = deptFilter,
            status = statusFilter,
        ) => {
            setLoading(true);
            try {
                const query: Record<string, string | number> = {
                    page,
                    pageSize: size,
                };
                if (kw.trim() !== '') {
                    query.keywordSearch = kw.trim();
                }
                if (deptId !== undefined) {
                    query.dept_id = deptId;
                }
                if (status !== undefined) {
                    query.status = status;
                }
                const res = await adminHttp.get<PaginatedResponse<AdminRecord>>(
                    fetchUsers.url({ query }),
                );
                setRecords(res.data);
                setTotal(res.total);
                setCurrent(res.current);
                setPageSize(res.pageSize);
            } catch (error) {
                message.error(
                    error instanceof Error
                        ? error.message
                        : '加载管理员列表失败',
                );
            } finally {
                setLoading(false);
            }
        },
        [current, pageSize, keyword, deptFilter, statusFilter, message],
    );

    const loadDepts = useCallback(async () => {
        if (!canViewDepts) {
            return;
        }
        setDeptLoading(true);
        try {
            const res = await adminHttp.get<ApiResponse<DeptOptionNode[]>>(
                fetchDeptOptions.url(),
            );
            const list = res.data ?? [];
            setDeptTree(list);
            setExpandedDeptKeys([0, ...collectDeptKeys(list)]);
        } catch {
            // 静默忽略，由权限或手动刷新处理
        } finally {
            setDeptLoading(false);
        }
    }, [canViewDepts]);

    useEffect(() => {
        void loadList(1, pageSize, keyword, deptFilter, statusFilter);
    }, []);

    useEffect(() => {
        if (can('system.user.role')) {
            void adminHttp
                .get<ApiResponse<RoleOption[]>>(fetchRoleOptions.url())
                .then((res) => setRoleOptions(res.data ?? []))
                .catch(() => {});
        }
        void loadDepts();
    }, [can, loadDepts]);

    const handleSelectDept = (nextDeptId: number | undefined) => {
        setDeptFilter(nextDeptId);
        void loadList(1, pageSize, keyword, nextDeptId, statusFilter);
    };

    const handleReset = () => {
        setKeyword('');
        setStatusFilter(undefined);
        setDeptFilter(undefined);
        void loadList(1, pageSize, '', undefined, undefined);
    };

    const openCreate = () => {
        setEditing(null);
        form.resetFields();
        form.setFieldsValue({
            sex: 0,
            status: 1,
            dept_id: deptFilter,
        });
        setModalOpen(true);
    };

    const openEdit = useCallback(
        (record: AdminRecord) => {
            setEditing(record);
            form.setFieldsValue({
                username: record.username,
                nickname: record.nickname,
                sex: record.sex,
                email: record.email,
                mobile: record.mobile,
                dept_id: record.dept_id || undefined,
                role_id: record.role_id,
                status: record.status,
                bio: record.bio ?? '',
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
                message.success('管理员更新成功');
            } else {
                await adminHttp.post(store.url(), values);
                message.success('管理员创建成功');
            }

            setModalOpen(false);
            void loadList();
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
                void loadList();
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '删除失败',
                );
            }
        },
        [loadList, message],
    );

    const handleResetPassword = async () => {
        if (!resetTarget) {
            return;
        }
        try {
            const values = await resetForm.validateFields();
            setResetSubmitting(true);
            await adminHttp.put(resetPassword.url(), {
                id: resetTarget.id,
                ...values,
            });
            message.success('密码重置成功');
            setResetOpen(false);
            resetForm.resetFields();
        } catch (error) {
            if (error instanceof Error) {
                message.error(error.message);
            }
        } finally {
            setResetSubmitting(false);
        }
    };

    const columns = useMemo<TableColumnsType<AdminRecord>>(
        () => [
            { title: 'ID', dataIndex: 'id', width: 65, align: 'center' },
            {
                title: '头像',
                dataIndex: 'avatar_url',
                width: 68,
                align: 'center',
                render: (url: string) => (
                    <Avatar
                        size="small"
                        src={url || undefined}
                        icon={<UserOutlined />}
                    />
                ),
            },
            { title: '用户名', dataIndex: 'username', width: 120 },
            { title: '昵称', dataIndex: 'nickname', width: 115 },
            {
                title: '部门',
                dataIndex: 'dept_id',
                width: 130,
                render: (deptId: number, record) => {
                    const name = deptMap[deptId] || record.dept_name;
                    return name ? <Tag color="blue">{name}</Tag> : '-';
                },
            },
            {
                title: '角色',
                dataIndex: 'role_id',
                width: 165,
                render: (roleIds: number[]) => (
                    <Space wrap size={[4, 4]}>
                        {(roleIds ?? []).map((id) => (
                            <Tag key={id} color="geekblue">
                                {roleMap[id] ?? `#${id}`}
                            </Tag>
                        ))}
                    </Space>
                ),
            },
            { title: '手机号', dataIndex: 'mobile', width: 125 },
            { title: '邮箱', dataIndex: 'email', width: 180, ellipsis: true },
            {
                title: '性别',
                dataIndex: 'sex',
                width: 65,
                align: 'center',
                render: (sex: number) => (sex === 1 ? '女' : '男'),
            },
            {
                title: '状态',
                dataIndex: 'status',
                width: 85,
                align: 'center',
                render: (status: number) =>
                    status === 1 ? (
                        <Badge status="success" text="正常" />
                    ) : (
                        <Badge status="error" text="停用" />
                    ),
            },
            {
                title: '创建时间',
                dataIndex: 'created_at',
                width: 160,
                render: (v: string) => formatDateTime(v),
            },
            {
                title: '操作',
                key: 'actions',
                align: 'center',
                fixed: 'right',
                width: 215,
                render: (_, record) =>
                    record.id === 1 ? (
                        <Tag style={{ marginInlineEnd: 0 }}>超级管理员</Tag>
                    ) : (
                        <TableActions
                            items={[
                                {
                                    key: 'edit',
                                    label: '编辑',
                                    icon: <EditOutlined />,
                                    hidden: !can('system.user.update'),
                                    onClick: () => openEdit(record),
                                },
                                {
                                    key: 'reset-password',
                                    label: '重置密码',
                                    icon: <RedoOutlined />,
                                    hidden: !can('system.user.resetPassword'),
                                    onClick: () => {
                                        setResetTarget(record);
                                        resetForm.resetFields();
                                        setResetOpen(true);
                                    },
                                },
                                {
                                    key: 'delete',
                                    label: '删除',
                                    icon: <DeleteOutlined />,
                                    danger: true,
                                    hidden: !can('system.user.delete'),
                                    confirm: {
                                        title: '确认删除该管理员？',
                                    },
                                    onClick: () => handleDelete(record.id),
                                },
                            ]}
                        />
                    ),
            },
        ],
        [can, deptMap, handleDelete, openEdit, resetForm, roleMap],
    );

    const {
        visibleColumns,
        hiddenKeys,
        columnOptions,
        toggleColumn,
        resetColumns,
    } = useTableColumns(columns);

    const effectiveExpandedKeys = useMemo(
        () =>
            deptKeyword.trim() !== ''
                ? collectDeptKeys(filteredDeptTree)
                : expandedDeptKeys,
        [deptKeyword, filteredDeptTree, expandedDeptKeys],
    );

    return (
        <>
            <Head title="管理员管理" />

            <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                {canViewDepts && (
                    <Card
                        size="small"
                        variant="outlined"
                        className="w-full shrink-0 lg:w-64"
                        title={
                            <Space size={6}>
                                <ApartmentOutlined
                                    style={{ color: token.colorPrimary }}
                                />
                                <span>组织部门</span>
                            </Space>
                        }
                        extra={
                            <Space size={2}>
                                <Tooltip
                                    title={
                                        isAllExpanded ? '全部收起' : '全部展开'
                                    }
                                >
                                    <Button
                                        type="text"
                                        size="small"
                                        icon={
                                            isAllExpanded ? (
                                                <MenuFoldOutlined />
                                            ) : (
                                                <MenuUnfoldOutlined />
                                            )
                                        }
                                        onClick={() =>
                                            setExpandedDeptKeys(
                                                isAllExpanded
                                                    ? [0]
                                                    : allDeptKeys,
                                            )
                                        }
                                    />
                                </Tooltip>
                                <Tooltip title="刷新部门">
                                    <Button
                                        type="text"
                                        size="small"
                                        icon={<ReloadOutlined />}
                                        onClick={() => void loadDepts()}
                                    />
                                </Tooltip>
                            </Space>
                        }
                        styles={{
                            header: cardHeaderStyle,
                            body: { padding: 12 },
                        }}
                    >
                        <Flex vertical gap={10}>
                            <Input
                                allowClear
                                placeholder="请输入部门名称"
                                prefix={
                                    <SearchOutlined
                                        style={{
                                            color: token.colorTextQuaternary,
                                        }}
                                    />
                                }
                                value={deptKeyword}
                                onChange={(e) => setDeptKeyword(e.target.value)}
                            />

                            <div className="max-h-[600px] min-h-48 overflow-y-auto">
                                <Spin spinning={deptLoading} size="small">
                                    {deptNavTreeData.length > 0 ? (
                                        <Tree
                                            blockNode
                                            showLine={{ showLeafIcon: false }}
                                            treeData={deptNavTreeData}
                                            expandedKeys={effectiveExpandedKeys}
                                            selectedKeys={[deptFilter ?? 0]}
                                            styles={{
                                                root: {
                                                    background: 'transparent',
                                                },
                                                item: {
                                                    paddingBlock: 2,
                                                    borderRadius:
                                                        token.borderRadiusSM,
                                                },
                                            }}
                                            onExpand={(keys) =>
                                                setExpandedDeptKeys(
                                                    keys.map(Number),
                                                )
                                            }
                                            onSelect={(keys) => {
                                                const id = Number(keys[0] ?? 0);
                                                handleSelectDept(
                                                    id > 0 ? id : undefined,
                                                );
                                            }}
                                        />
                                    ) : (
                                        <Empty
                                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                                            description="未找到匹配部门"
                                        />
                                    )}
                                </Spin>
                            </div>
                        </Flex>
                    </Card>
                )}

                <Flex vertical gap={16} className="min-w-0 flex-1">
                    {/* 查询表单区 */}
                    <Card
                        size="small"
                        variant="outlined"
                        styles={{ body: { padding: '14px 16px' } }}
                    >
                        <Form layout="inline" className="gap-y-3">
                            <Form.Item label="关键词" className="mb-0!">
                                <Input
                                    allowClear
                                    placeholder="用户名 / 昵称 / 邮箱 / 手机"
                                    style={{ width: 220 }}
                                    value={keyword}
                                    onChange={(e) => setKeyword(e.target.value)}
                                    onPressEnter={() =>
                                        void loadList(
                                            1,
                                            pageSize,
                                            keyword,
                                            deptFilter,
                                            statusFilter,
                                        )
                                    }
                                />
                            </Form.Item>
                            <Form.Item label="状态" className="mb-0!">
                                <Select
                                    allowClear
                                    placeholder="全部状态"
                                    style={{ width: 120 }}
                                    value={statusFilter}
                                    options={[
                                        { label: '正常', value: 1 },
                                        { label: '停用', value: 0 },
                                    ]}
                                    onChange={(val) => {
                                        setStatusFilter(val);
                                        void loadList(
                                            1,
                                            pageSize,
                                            keyword,
                                            deptFilter,
                                            val,
                                        );
                                    }}
                                />
                            </Form.Item>
                            <Form.Item className="mb-0!">
                                <Space size={8}>
                                    <Button
                                        type="primary"
                                        icon={<SearchOutlined />}
                                        onClick={() =>
                                            void loadList(
                                                1,
                                                pageSize,
                                                keyword,
                                                deptFilter,
                                                statusFilter,
                                            )
                                        }
                                    >
                                        搜索
                                    </Button>
                                    <Button
                                        icon={<ReloadOutlined />}
                                        onClick={handleReset}
                                    >
                                        重置
                                    </Button>
                                </Space>
                            </Form.Item>
                        </Form>
                    </Card>

                    {/* 表格主区域 */}
                    <Card
                        size="small"
                        variant="outlined"
                        styles={{ body: { padding: 16 } }}
                    >
                        <Flex vertical gap={14}>
                            <TableToolbar
                                left={
                                    <Space wrap size={8}>
                                        {can('system.user.create') && (
                                            <Button
                                                type="primary"
                                                icon={<PlusOutlined />}
                                                onClick={openCreate}
                                            >
                                                新增管理员
                                            </Button>
                                        )}
                                        {deptFilter !== undefined &&
                                            deptMap[deptFilter] && (
                                                <Tag
                                                    color="blue"
                                                    closable
                                                    style={{
                                                        marginInlineEnd: 0,
                                                    }}
                                                    onClose={(e) => {
                                                        e.preventDefault();
                                                        handleSelectDept(
                                                            undefined,
                                                        );
                                                    }}
                                                >
                                                    当前部门：
                                                    {deptMap[deptFilter]}
                                                </Tag>
                                            )}
                                    </Space>
                                }
                                onReload={() => void loadList()}
                                density={density}
                                onDensityChange={setDensity}
                                bordered={bordered}
                                onBorderedChange={setBordered}
                                columnOptions={columnOptions}
                                hiddenColumnKeys={hiddenKeys}
                                onToggleColumn={toggleColumn}
                                onResetColumns={resetColumns}
                            />

                            <Table<AdminRecord>
                                rowKey="id"
                                size={density}
                                bordered={bordered}
                                loading={loading}
                                columns={visibleColumns}
                                dataSource={records}
                                scroll={{ x: 1320 }}
                                pagination={{
                                    current,
                                    pageSize,
                                    total,
                                    showSizeChanger: true,
                                    showQuickJumper: true,
                                    showTotal: (t) => `共 ${t} 条`,
                                    onChange: (p, s) =>
                                        void loadList(
                                            p,
                                            s,
                                            keyword,
                                            deptFilter,
                                            statusFilter,
                                        ),
                                }}
                            />
                        </Flex>
                    </Card>
                </Flex>
            </div>

            <Modal
                title={editing ? '编辑管理员' : '新增管理员'}
                open={modalOpen}
                width={720}
                confirmLoading={submitting}
                onOk={() => void handleSubmit()}
                onCancel={() => setModalOpen(false)}
                destroyOnHidden
            >
                <Form form={form} layout="vertical" className="mt-3">
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item
                                name="username"
                                label="用户名"
                                rules={[
                                    { required: true, message: '请输入用户名' },
                                ]}
                            >
                                <Input placeholder="请输入用户名" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="nickname"
                                label="昵称"
                                rules={[
                                    { required: true, message: '请输入昵称' },
                                ]}
                            >
                                <Input placeholder="请输入昵称" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="email"
                                label="邮箱"
                                rules={[
                                    { required: true, message: '请输入邮箱' },
                                    {
                                        type: 'email',
                                        message: '请输入正确的邮箱格式',
                                    },
                                ]}
                            >
                                <Input placeholder="请输入邮箱" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="mobile"
                                label="手机号"
                                rules={[
                                    { required: true, message: '请输入手机号' },
                                ]}
                            >
                                <Input placeholder="请输入手机号" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="dept_id"
                                label="所属部门"
                                rules={[
                                    {
                                        required: true,
                                        message: '请选择所属部门',
                                    },
                                ]}
                            >
                                <TreeSelect
                                    treeDefaultExpandAll
                                    treeData={deptTreeSelectData}
                                    placeholder="请选择部门"
                                />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="role_id"
                                label="分配角色"
                                rules={[
                                    { required: true, message: '请选择角色' },
                                ]}
                            >
                                <Select
                                    mode="multiple"
                                    placeholder="请选择角色"
                                    options={roleOptions.map((r) => ({
                                        label: r.name,
                                        value: r.role_id,
                                    }))}
                                />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="sex"
                                label="性别"
                                rules={[{ required: true }]}
                            >
                                <Radio.Group>
                                    <Radio value={0}>男</Radio>
                                    <Radio value={1}>女</Radio>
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
                                    <Radio.Button value={1}>正常</Radio.Button>
                                    <Radio.Button value={0}>停用</Radio.Button>
                                </Radio.Group>
                            </Form.Item>
                        </Col>
                        {!editing && (
                            <>
                                <Col span={12}>
                                    <Form.Item
                                        name="password"
                                        label="登录密码"
                                        rules={[
                                            {
                                                required: true,
                                                message: '请输入密码',
                                            },
                                            {
                                                min: 6,
                                                message: '密码至少 6 位',
                                            },
                                        ]}
                                    >
                                        <Input.Password placeholder="请输入密码" />
                                    </Form.Item>
                                </Col>
                                <Col span={12}>
                                    <Form.Item
                                        name="rePassword"
                                        label="确认密码"
                                        dependencies={['password']}
                                        rules={[
                                            {
                                                required: true,
                                                message: '请再次输入密码',
                                            },
                                            ({ getFieldValue }) => ({
                                                validator(_, value) {
                                                    if (
                                                        !value ||
                                                        getFieldValue(
                                                            'password',
                                                        ) === value
                                                    ) {
                                                        return Promise.resolve();
                                                    }
                                                    return Promise.reject(
                                                        new Error(
                                                            '两次输入的密码不一致',
                                                        ),
                                                    );
                                                },
                                            }),
                                        ]}
                                    >
                                        <Input.Password placeholder="请再次输入密码" />
                                    </Form.Item>
                                </Col>
                            </>
                        )}
                    </Row>
                </Form>
            </Modal>

            <Modal
                title={`重置密码：${resetTarget?.username ?? ''}`}
                open={resetOpen}
                confirmLoading={resetSubmitting}
                onOk={() => void handleResetPassword()}
                onCancel={() => setResetOpen(false)}
                destroyOnHidden
            >
                <Form form={resetForm} layout="vertical" className="mt-3">
                    <Form.Item
                        name="password"
                        label="新密码"
                        rules={[
                            { required: true, message: '请输入新密码' },
                            { min: 6, message: '密码至少 6 位' },
                        ]}
                    >
                        <Input.Password placeholder="请输入新密码" />
                    </Form.Item>
                    <Form.Item
                        name="rePassword"
                        label="确认新密码"
                        dependencies={['password']}
                        rules={[
                            { required: true, message: '请再次输入新密码' },
                            ({ getFieldValue }) => ({
                                validator(_, value) {
                                    if (
                                        !value ||
                                        getFieldValue('password') === value
                                    ) {
                                        return Promise.resolve();
                                    }
                                    return Promise.reject(
                                        new Error('两次输入的密码不一致'),
                                    );
                                },
                            }),
                        ]}
                    >
                        <Input.Password placeholder="请再次输入新密码" />
                    </Form.Item>
                </Form>
            </Modal>
        </>
    );
}
