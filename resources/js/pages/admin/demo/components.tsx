import { ReloadOutlined, UserOutlined } from '@ant-design/icons';
import { Head } from '@inertiajs/react';
import {
    Alert,
    App,
    Avatar,
    Button,
    Card,
    Col,
    Divider,
    Flex,
    Form,
    Input,
    Row,
    Select,
    Space,
    Table,
    type TableColumnsType,
    Tabs,
    Tag,
    Typography,
} from 'antd';
import { useMemo, useState } from 'react';
import { index as fetchAdmins } from '@/actions/App/Http/Controllers/Admin/AdminUserController';
import {
    AdminSelector,
    DictSelect,
    DictTag,
    FileUploader,
    ImageUploader,
    TableToolbar,
    useTableColumns,
} from '@/components/admin';
import { useAdminTable } from '@/hooks/use-admin-table';
import { useDict } from '@/hooks/use-dict';
import { adminHttp, formatDateTime } from '@/lib/admin-http';
import type { AdminRecord, PaginatedResponse, SysFileRecord } from '@/types';

type DemoFormValues = {
    title: string;
    sex?: string;
    owner_id?: number | null;
    member_ids?: number[];
    cover?: SysFileRecord | null;
    gallery?: SysFileRecord[];
};

type UploadDemoValues = {
    avatar?: SysFileRecord | null;
    attachment?: SysFileRecord | null;
    documents?: SysFileRecord[];
    photos?: SysFileRecord[];
};

export default function AdminComponentsDemoPage() {
    const { message } = App.useApp();
    const { refreshDicts, loading: dictLoading } = useDict();
    const [form] = Form.useForm<DemoFormValues>();
    const [submittedValues, setSubmittedValues] =
        useState<DemoFormValues | null>(null);
    const [uploadForm] = Form.useForm<UploadDemoValues>();
    const [uploadPreview, setUploadPreview] = useState<UploadDemoValues>({});

    // 1. useAdminTable：仅需传入 Wayfinder 请求函数即可接管分页、排序、筛选、密度与边框
    const table = useAdminTable<AdminRecord, { status?: number }>({
        defaultPageSize: 10,
        request: (query) =>
            adminHttp.get<PaginatedResponse<AdminRecord>>(
                fetchAdmins.url({ query }),
            ),
    });

    const columns = useMemo<TableColumnsType<AdminRecord>>(
        () => [
            {
                title: 'ID',
                dataIndex: 'id',
                width: 80,
                sorter: true,
            },
            {
                title: '头像',
                dataIndex: 'avatar_url',
                width: 72,
                render: (url: string) => (
                    <Avatar
                        size="small"
                        src={url || undefined}
                        icon={<UserOutlined />}
                    />
                ),
            },
            {
                title: '用户名',
                dataIndex: 'username',
                width: 130,
            },
            {
                title: '昵称',
                dataIndex: 'nickname',
                width: 130,
            },
            {
                title: '性别（DictTag）',
                dataIndex: 'sex',
                width: 120,
                render: (sex: number) => (
                    <DictTag code="sys_user_sex" value={sex} renderType="tag" />
                ),
            },
            {
                title: '邮箱',
                dataIndex: 'email',
                width: 200,
            },
            {
                title: '部门',
                dataIndex: 'dept_name',
                width: 140,
                render: (name: string) =>
                    name ? <Tag color="volcano">{name}</Tag> : '-',
            },
            {
                title: '状态',
                dataIndex: 'status',
                width: 100,
                filters: [
                    { text: '正常', value: 1 },
                    { text: '停用', value: 0 },
                ],
                render: (status: number) =>
                    status === 1 ? (
                        <Tag color="success">正常</Tag>
                    ) : (
                        <Tag color="error">停用</Tag>
                    ),
            },
            {
                title: '创建时间',
                dataIndex: 'created_at',
                width: 175,
                sorter: true,
                render: (v: string) => formatDateTime(v),
            },
        ],
        [],
    );

    // 2. useTableColumns：一行接入列显隐设置
    const {
        visibleColumns,
        hiddenKeys,
        columnOptions,
        toggleColumn,
        resetColumns,
    } = useTableColumns(columns);

    const handleDemoSubmit = (values: DemoFormValues) => {
        setSubmittedValues(values);
        message.success('表单校验通过，已更新下方预览结果');
    };

    return (
        <>
            <Head title="轻量组件示例" />

            <Flex vertical gap={16}>
                <div>
                    <Typography.Title level={4} style={{ margin: 0 }}>
                        轻量组合组件示例
                    </Typography.Title>
                    <Typography.Text type="secondary">
                        演示原生 Ant Design 6 + useAdminTable + TableToolbar +
                        业务表单组件（DictTag / DictSelect / AdminSelector /
                        FileUploader / ImageUploader）的组合写法
                    </Typography.Text>
                </div>

                <Tabs
                    items={[
                        {
                            key: 'table',
                            label: 'useAdminTable + TableToolbar',
                            children: (
                                <Flex vertical gap={16}>
                                    <Alert
                                        type="info"
                                        showIcon
                                        message="无黑盒封装：原生 <Table> 完整保留全部 AntD 属性与 TypeScript 提示，仅通过 useAdminTable + TableToolbar 复用分页、搜索、刷新、密度、边框与列显隐。"
                                    />

                                    <TableToolbar
                                        keyword={table.keyword}
                                        keywordPlaceholder="搜索用户名 / 昵称 / 邮箱"
                                        onKeywordChange={table.setKeyword}
                                        onSearch={(val) =>
                                            void table.searchByKeyword(val)
                                        }
                                        left={
                                            <Space wrap>
                                                <Select
                                                    allowClear
                                                    placeholder="按状态筛选"
                                                    style={{ width: 130 }}
                                                    value={table.params.status}
                                                    options={[
                                                        {
                                                            label: '正常',
                                                            value: 1,
                                                        },
                                                        {
                                                            label: '停用',
                                                            value: 0,
                                                        },
                                                    ]}
                                                    onChange={(val) =>
                                                        void table.search({
                                                            status: val,
                                                        })
                                                    }
                                                />
                                                <Button
                                                    onClick={() =>
                                                        void table.reset()
                                                    }
                                                >
                                                    重置筛选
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

                                    <Table<AdminRecord>
                                        {...table.tableProps}
                                        rowKey="id"
                                        columns={visibleColumns}
                                        scroll={{ x: 1150 }}
                                    />
                                </Flex>
                            ),
                        },
                        {
                            key: 'form',
                            label: '业务表单组件示例',
                            children: (
                                <Row gutter={[20, 20]}>
                                    <Col xs={24} lg={14}>
                                        <Card
                                            title="原生 AntD Form + 业务控件"
                                            size="small"
                                            extra={
                                                <Button
                                                    size="small"
                                                    icon={<ReloadOutlined />}
                                                    loading={dictLoading}
                                                    onClick={() =>
                                                        void refreshDicts().then(
                                                            () =>
                                                                message.success(
                                                                    '字典缓存已刷新',
                                                                ),
                                                        )
                                                    }
                                                >
                                                    刷新字典
                                                </Button>
                                            }
                                        >
                                            <Form<DemoFormValues>
                                                form={form}
                                                layout="vertical"
                                                initialValues={{
                                                    title: '示例项目',
                                                    sex: '0',
                                                }}
                                                onFinish={handleDemoSubmit}
                                            >
                                                <Form.Item
                                                    name="title"
                                                    label="业务标题"
                                                    rules={[
                                                        {
                                                            required: true,
                                                            message:
                                                                '请输入业务标题',
                                                        },
                                                    ]}
                                                >
                                                    <Input placeholder="请输入业务标题" />
                                                </Form.Item>

                                                <Form.Item
                                                    name="sex"
                                                    label="性别（DictSelect - 读取 sys_user_sex 字典）"
                                                >
                                                    <DictSelect
                                                        code="sys_user_sex"
                                                        colorful
                                                        placeholder="请选择性别"
                                                    />
                                                </Form.Item>

                                                <Row gutter={16}>
                                                    <Col span={12}>
                                                        <Form.Item
                                                            name="owner_id"
                                                            label="负责人（AdminSelector 单选）"
                                                        >
                                                            <AdminSelector
                                                                mode="single"
                                                                placeholder="点击选择负责人"
                                                            />
                                                        </Form.Item>
                                                    </Col>
                                                    <Col span={12}>
                                                        <Form.Item
                                                            name="member_ids"
                                                            label="协作成员（AdminSelector 多选）"
                                                        >
                                                            <AdminSelector
                                                                mode="multiple"
                                                                placeholder="点击选择协作成员"
                                                            />
                                                        </Form.Item>
                                                    </Col>
                                                </Row>

                                                <Row gutter={16}>
                                                    <Col span={12}>
                                                        <Form.Item
                                                            name="cover"
                                                            label="封面图（ImageUploader 单图）"
                                                        >
                                                            <ImageUploader
                                                                mode="single"
                                                                groupId={3}
                                                                maxSize={5}
                                                            />
                                                        </Form.Item>
                                                    </Col>
                                                    <Col span={12}>
                                                        <Form.Item
                                                            name="gallery"
                                                            label="相册（ImageUploader 多图）"
                                                        >
                                                            <ImageUploader
                                                                mode="multiple"
                                                                groupId={3}
                                                                maxCount={4}
                                                                maxSize={5}
                                                            />
                                                        </Form.Item>
                                                    </Col>
                                                </Row>

                                                <Space>
                                                    <Button
                                                        type="primary"
                                                        htmlType="submit"
                                                    >
                                                        提交查看表单值
                                                    </Button>
                                                    <Button
                                                        onClick={() => {
                                                            form.resetFields();
                                                            setSubmittedValues(
                                                                null,
                                                            );
                                                        }}
                                                    >
                                                        重置
                                                    </Button>
                                                </Space>
                                            </Form>
                                        </Card>
                                    </Col>

                                    <Col xs={24} lg={10}>
                                        <Flex vertical gap={16}>
                                            <Card
                                                title="DictTag 三种渲染模式"
                                                size="small"
                                            >
                                                <Flex vertical gap={10}>
                                                    <Space>
                                                        <Typography.Text type="secondary">
                                                            tag：
                                                        </Typography.Text>
                                                        <DictTag
                                                            code="sys_user_sex"
                                                            value="0"
                                                            renderType="tag"
                                                        />
                                                        <DictTag
                                                            code="sys_user_sex"
                                                            value="1"
                                                            renderType="tag"
                                                        />
                                                        <DictTag
                                                            code="sys_user_sex"
                                                            value="2"
                                                            renderType="tag"
                                                        />
                                                    </Space>
                                                    <Space>
                                                        <Typography.Text type="secondary">
                                                            badge：
                                                        </Typography.Text>
                                                        <DictTag
                                                            code="sys_normal_disable"
                                                            value="0"
                                                            renderType="badge"
                                                        />
                                                        <DictTag
                                                            code="sys_normal_disable"
                                                            value="1"
                                                            renderType="badge"
                                                        />
                                                    </Space>
                                                    <Space>
                                                        <Typography.Text type="secondary">
                                                            text：
                                                        </Typography.Text>
                                                        <DictTag
                                                            code="sys_show_hide"
                                                            value="0"
                                                            renderType="text"
                                                        />
                                                        <Divider type="vertical" />
                                                        <DictTag
                                                            code="sys_show_hide"
                                                            value="1"
                                                            renderType="text"
                                                        />
                                                    </Space>
                                                </Flex>
                                            </Card>

                                            <Card
                                                title="表单提交数据预览"
                                                size="small"
                                            >
                                                <pre
                                                    style={{
                                                        margin: 0,
                                                        fontSize: 12,
                                                        maxHeight: 340,
                                                        overflow: 'auto',
                                                    }}
                                                >
                                                    {submittedValues
                                                        ? JSON.stringify(
                                                              submittedValues,
                                                              null,
                                                              2,
                                                          )
                                                        : '// 点击左侧「提交查看表单值」后在此显示 JSON'}
                                                </pre>
                                            </Card>
                                        </Flex>
                                    </Col>
                                </Row>
                            ),
                        },
                        {
                            key: 'upload',
                            label: '文件上传组件（Inertia + AntD）',
                            children: (
                                <Flex vertical gap={16}>
                                    <Alert
                                        type="info"
                                        showIcon
                                        message="FileUploader 基于 Inertia.js v3 内置 XHR 客户端（自动携带 XSRF-TOKEN、支持真实上传进度与取消请求）+ Ant Design Upload 封装，支持 button / dragger / picture-card / avatar 四种形态，可直接受控于 AntD Form。"
                                    />

                                    <Row gutter={[20, 20]}>
                                        <Col xs={24} lg={14}>
                                            <Card
                                                title="FileUploader 四种上传形态"
                                                size="small"
                                            >
                                                <Form<UploadDemoValues>
                                                    form={uploadForm}
                                                    layout="vertical"
                                                    onValuesChange={(
                                                        _,
                                                        allValues,
                                                    ) =>
                                                        setUploadPreview(
                                                            allValues,
                                                        )
                                                    }
                                                >
                                                    <Form.Item
                                                        name="avatar"
                                                        label="1. 头像上传（variant='avatar'）"
                                                    >
                                                        <FileUploader
                                                            variant="avatar"
                                                            groupId={2}
                                                            maxSize={5}
                                                            uploadText="更换头像"
                                                            hint="支持 JPG / PNG / WebP，单文件最大 5 MB"
                                                            onSuccess={() =>
                                                                message.success(
                                                                    '示例头像上传成功',
                                                                )
                                                            }
                                                        />
                                                    </Form.Item>

                                                    <Divider />

                                                    <Form.Item
                                                        name="attachment"
                                                        label="2. 按钮单文件上传（variant='button'）"
                                                    >
                                                        <FileUploader
                                                            variant="button"
                                                            mode="single"
                                                            groupId={5}
                                                            maxSize={10}
                                                            uploadText="选择附件上传"
                                                            hint="支持任意常见附件格式，单文件最大 10 MB"
                                                            onSuccess={() =>
                                                                message.success(
                                                                    '附件上传成功',
                                                                )
                                                            }
                                                        />
                                                    </Form.Item>

                                                    <Divider />

                                                    <Form.Item
                                                        name="documents"
                                                        label="3. 拖拽多文件批量上传（variant='dragger'）"
                                                    >
                                                        <FileUploader
                                                            variant="dragger"
                                                            mode="multiple"
                                                            groupId={4}
                                                            maxCount={5}
                                                            maxSize={10}
                                                            uploadText="点击或将多个文件拖拽到此区域"
                                                            hint="支持同时拖入最多 5 个文件，实时显示每个文件的上传进度"
                                                        />
                                                    </Form.Item>

                                                    <Divider />

                                                    <Form.Item
                                                        name="photos"
                                                        label="4. 图片墙上传与灯箱预览（variant='picture-card'）"
                                                    >
                                                        <FileUploader
                                                            variant="picture-card"
                                                            mode="multiple"
                                                            groupId={3}
                                                            maxCount={4}
                                                            maxSize={5}
                                                            uploadText="添加图片"
                                                            hint="最多上传 4 张图片，点击已上传缩略图可全屏预览"
                                                        />
                                                    </Form.Item>

                                                    <Button
                                                        onClick={() => {
                                                            uploadForm.resetFields();
                                                            setUploadPreview(
                                                                {},
                                                            );
                                                        }}
                                                    >
                                                        清空示例结果
                                                    </Button>
                                                </Form>
                                            </Card>
                                        </Col>

                                        <Col xs={24} lg={10}>
                                            <Card
                                                title="上传结果实时预览（SysFileRecord）"
                                                size="small"
                                            >
                                                <pre
                                                    style={{
                                                        margin: 0,
                                                        fontSize: 12,
                                                        maxHeight: 560,
                                                        overflow: 'auto',
                                                    }}
                                                >
                                                    {Object.keys(uploadPreview)
                                                        .length > 0
                                                        ? JSON.stringify(
                                                              uploadPreview,
                                                              null,
                                                              2,
                                                          )
                                                        : '// 在左侧任意上传控件中选择文件后，此处实时展示服务端返回的 SysFileRecord JSON'}
                                                </pre>
                                            </Card>
                                        </Col>
                                    </Row>
                                </Flex>
                            ),
                        },
                    ]}
                />
            </Flex>
        </>
    );
}
