import {
    AppstoreOutlined,
    BarsOutlined,
    CheckCircleFilled,
    CloudUploadOutlined,
    CopyOutlined,
    DeleteOutlined,
    DownloadOutlined,
    EditOutlined,
    EyeOutlined,
    FileImageOutlined,
    FileOutlined,
    FileTextOutlined,
    FileZipOutlined,
    FolderAddOutlined,
    FolderOpenOutlined,
    FolderOutlined,
    InboxOutlined,
    LinkOutlined,
    MoreOutlined,
    PlayCircleOutlined,
    PlusOutlined,
    ReloadOutlined,
    RestOutlined,
    RollbackOutlined,
    SearchOutlined,
    SoundOutlined,
    SwapOutlined,
} from '@ant-design/icons';
import { Head } from '@inertiajs/react';
import type {
    DescriptionsProps,
    MenuProps,
    TableColumnsType,
    TreeDataNode,
    TreeSelectProps,
    UploadFile,
} from 'antd';
import {
    Alert,
    App,
    Badge,
    Breadcrumb,
    Button,
    Checkbox,
    Descriptions,
    Drawer,
    Dropdown,
    Empty,
    Flex,
    Form,
    Image,
    Input,
    InputNumber,
    Modal,
    Pagination,
    Popconfirm,
    Progress,
    Segmented,
    Space,
    Spin,
    Table,
    Tag,
    Tooltip,
    Tree,
    TreeSelect,
    Typography,
    Upload,
    theme,
} from 'antd';
import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    destroy as destroyGroup,
    index as fetchGroups,
    store as storeGroup,
    update as updateGroup,
} from '@/actions/App/Http/Controllers/Admin/FileGroupController';
import {
    batchDestroy,
    batchForceDestroy,
    batchRestore,
    cleanTrashed,
    copy as copyFiles,
    destroy as destroyFile,
    download as downloadFile,
    forceDestroy,
    index as fetchFiles,
    move as moveFiles,
    rename as renameFile,
    restore as restoreFile,
    trashed as fetchTrashed,
    upload as uploadFile,
} from '@/actions/App/Http/Controllers/Admin/SysFileController';
import { TableActions } from '@/components/admin';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { adminHttp, formatDateTime, formatFileSize } from '@/lib/admin-http';
import type {
    ApiResponse,
    FileGroupRecord,
    PaginatedResponse,
    SysFileRecord,
} from '@/types';

type ViewMode = 'grid' | 'table';

interface FileTypeMeta {
    value: number;
    label: string;
    color: string;
    accent: string;
    softBg: string;
    icon: ReactNode;
}

const VIEW_MODE_STORAGE_KEY = 'xin_admin_file_view_mode';

const FILE_TYPE_META: Record<number, FileTypeMeta> = {
    10: {
        value: 10,
        label: '图片',
        color: 'green',
        accent: '#10b981',
        softBg: 'rgba(16, 185, 129, 0.12)',
        icon: <FileImageOutlined />,
    },
    50: {
        value: 50,
        label: '文档',
        color: 'blue',
        accent: '#3b82f6',
        softBg: 'rgba(59, 130, 246, 0.12)',
        icon: <FileTextOutlined />,
    },
    30: {
        value: 30,
        label: '视频',
        color: 'magenta',
        accent: '#ec4899',
        softBg: 'rgba(236, 72, 153, 0.12)',
        icon: <PlayCircleOutlined />,
    },
    20: {
        value: 20,
        label: '音频',
        color: 'purple',
        accent: '#8b5cf6',
        softBg: 'rgba(139, 92, 246, 0.12)',
        icon: <SoundOutlined />,
    },
    40: {
        value: 40,
        label: '压缩包',
        color: 'orange',
        accent: '#f59e0b',
        softBg: 'rgba(245, 158, 11, 0.12)',
        icon: <FileZipOutlined />,
    },
    99: {
        value: 99,
        label: '附件',
        color: 'default',
        accent: '#64748b',
        softBg: 'rgba(100, 116, 139, 0.12)',
        icon: <FileOutlined />,
    },
};

const FILE_TYPE_FILTERS: { value: number | 'all'; label: string }[] = [
    { value: 'all', label: '全部类型' },
    { value: 10, label: '图片' },
    { value: 50, label: '文档' },
    { value: 30, label: '视频' },
    { value: 20, label: '音频' },
    { value: 40, label: '压缩包' },
    { value: 99, label: '附件' },
];

function getFileTypeMeta(type: number): FileTypeMeta {
    return FILE_TYPE_META[type] ?? FILE_TYPE_META[99];
}

function flattenGroups(
    nodes: FileGroupRecord[],
    acc: Record<number, FileGroupRecord> = {},
): Record<number, FileGroupRecord> {
    for (const node of nodes) {
        acc[node.id] = node;
        if (node.children) {
            flattenGroups(node.children, acc);
        }
    }
    return acc;
}

function sumGroupFiles(nodes: FileGroupRecord[]): number {
    let total = 0;
    for (const node of nodes) {
        total += node.count_files ?? 0;
        if (node.children) {
            total += sumGroupFiles(node.children);
        }
    }
    return total;
}

function toGroupTreeSelect(
    nodes: FileGroupRecord[],
): NonNullable<TreeSelectProps['treeData']> {
    return nodes.map((n) => ({
        title: n.name,
        value: n.id,
        children: n.children ? toGroupTreeSelect(n.children) : undefined,
    }));
}

function getGroupPath(
    groupId: number,
    groupMap: Record<number, FileGroupRecord>,
): FileGroupRecord[] {
    const path: FileGroupRecord[] = [];
    const visited = new Set<number>();
    let current: FileGroupRecord | undefined = groupMap[groupId];

    while (current && !visited.has(current.id)) {
        visited.add(current.id);
        path.unshift(current);
        current =
            current.parent_id > 0 ? groupMap[current.parent_id] : undefined;
    }

    return path;
}

function formatShortDate(value: string | null | undefined): string {
    if (!value) {
        return '-';
    }
    const formatted = formatDateTime(value);
    return formatted.length >= 16 ? formatted.slice(0, 16) : formatted;
}

function readInitialViewMode(): ViewMode {
    if (typeof window === 'undefined') {
        return 'grid';
    }
    const saved = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    return saved === 'table' || saved === 'grid' ? saved : 'grid';
}

function FileThumbnail({
    file,
    size = 40,
}: {
    file: SysFileRecord;
    size?: number;
}) {
    const { token } = theme.useToken();
    const meta = getFileTypeMeta(file.file_type);

    if (file.file_type === 10) {
        return (
            <div
                className="shrink-0 overflow-hidden"
                style={{
                    width: size,
                    height: size,
                    borderRadius: token.borderRadiusSM,
                    border: `1px solid ${token.colorBorderSecondary}`,
                    backgroundColor: token.colorFillQuaternary,
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <Image
                    width={size}
                    height={size}
                    src={file.preview_url}
                    alt={file.file_name}
                    style={{ objectFit: 'cover', display: 'block' }}
                />
            </div>
        );
    }

    return (
        <div
            className="flex shrink-0 items-center justify-center"
            style={{
                width: size,
                height: size,
                borderRadius: token.borderRadiusSM,
                backgroundColor: meta.softBg,
                color: meta.accent,
                fontSize: Math.round(size * 0.45),
            }}
        >
            {meta.icon}
        </div>
    );
}

export default function AdminFilesPage() {
    const { message, modal } = App.useApp();
    const { token } = theme.useToken();
    const { can } = useAdminAuth();

    // 分组状态
    const [groups, setGroups] = useState<FileGroupRecord[]>([]);
    const [groupsLoading, setGroupsLoading] = useState(false);
    const [groupKeyword, setGroupKeyword] = useState('');
    const [selectedGroupId, setSelectedGroupId] = useState<number>(0);

    const [groupModalOpen, setGroupModalOpen] = useState(false);
    const [editingGroup, setEditingGroup] = useState<FileGroupRecord | null>(
        null,
    );
    const [groupSubmitting, setGroupSubmitting] = useState(false);
    const [groupForm] = Form.useForm();

    // 文件列表与筛选状态
    const [viewMode, setViewMode] = useState<ViewMode>(readInitialViewMode);
    const [filesLoading, setFilesLoading] = useState(false);
    const [files, setFiles] = useState<SysFileRecord[]>([]);
    const [total, setTotal] = useState(0);
    const [current, setCurrent] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [fileKeyword, setFileKeyword] = useState('');
    const [fileTypeFilter, setFileTypeFilter] = useState<number | 'all'>('all');
    const [selectedRowKeys, setSelectedRowKeys] = useState<number[]>([]);

    // 上传状态
    const [uploadOpen, setUploadOpen] = useState(false);
    const [uploadGroupId, setUploadGroupId] = useState<number>(0);
    const [uploadList, setUploadList] = useState<UploadFile[]>([]);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadIndex, setUploadIndex] = useState(0);

    // 重命名状态
    const [renameOpen, setRenameOpen] = useState(false);
    const [renameTarget, setRenameTarget] = useState<SysFileRecord | null>(
        null,
    );
    const [newName, setNewName] = useState('');
    const [renameSubmitting, setRenameSubmitting] = useState(false);

    // 复制 / 移动状态
    const [transferMode, setTransferMode] = useState<'copy' | 'move' | null>(
        null,
    );
    const [transferIds, setTransferIds] = useState<number[]>([]);
    const [targetGroupId, setTargetGroupId] = useState<number>(0);
    const [transferSubmitting, setTransferSubmitting] = useState(false);

    // 详情抽屉
    const [detailFile, setDetailFile] = useState<SysFileRecord | null>(null);

    // 回收站状态
    const [trashOpen, setTrashOpen] = useState(false);
    const [trashLoading, setTrashLoading] = useState(false);
    const [trashedFiles, setTrashedFiles] = useState<SysFileRecord[]>([]);
    const [trashTotal, setTrashTotal] = useState(0);
    const [trashPage, setTrashPage] = useState(1);
    const [trashSelectedKeys, setTrashSelectedKeys] = useState<number[]>([]);

    const groupMap = useMemo(() => flattenGroups(groups), [groups]);
    const groupedFileSum = useMemo(() => sumGroupFiles(groups), [groups]);
    const activeGroup =
        selectedGroupId > 0 ? (groupMap[selectedGroupId] ?? null) : null;

    const groupPath = useMemo(
        () =>
            selectedGroupId > 0 ? getGroupPath(selectedGroupId, groupMap) : [],
        [selectedGroupId, groupMap],
    );

    const groupSelectData = useMemo(
        () => [
            { title: '全部文件 / 默认根目录', value: 0 },
            ...toGroupTreeSelect(groups),
        ],
        [groups],
    );

    const uploadTotalSize = useMemo(
        () => uploadList.reduce((acc, item) => acc + (item.size ?? 0), 0),
        [uploadList],
    );

    const hasActiveFilters =
        fileKeyword.trim() !== '' || fileTypeFilter !== 'all';

    const handleViewModeChange = (mode: ViewMode) => {
        setViewMode(mode);
        if (typeof window !== 'undefined') {
            window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
        }
    };

    const copyLink = useCallback(
        async (url: string) => {
            try {
                await navigator.clipboard.writeText(url);
                message.success('访问链接已复制到剪贴板');
            } catch {
                message.error('复制失败，请手动在详情中复制');
            }
        },
        [message],
    );

    const loadGroups = useCallback(
        async (kw = groupKeyword) => {
            if (!can('system.file.group.query')) {
                return;
            }
            setGroupsLoading(true);
            try {
                const query: Record<string, string> = {};
                if (kw.trim() !== '') {
                    query.keywordSearch = kw.trim();
                }
                const res = await adminHttp.get<ApiResponse<FileGroupRecord[]>>(
                    fetchGroups.url({ query }),
                );
                setGroups(res.data ?? []);
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '加载文件分组失败',
                );
            } finally {
                setGroupsLoading(false);
            }
        },
        [can, groupKeyword, message],
    );

    const loadFiles = useCallback(
        async (
            groupId = selectedGroupId,
            page = current,
            size = pageSize,
            kw = fileKeyword,
            typeFilter = fileTypeFilter,
        ) => {
            setFilesLoading(true);
            try {
                const query: Record<string, string | number> = {
                    page,
                    pageSize: size,
                };
                if (groupId > 0) {
                    query.group_id = groupId;
                }
                if (kw.trim() !== '') {
                    query.keywordSearch = kw.trim();
                }
                if (typeFilter !== 'all') {
                    query.file_type = typeFilter;
                }
                const res = await adminHttp.get<
                    PaginatedResponse<SysFileRecord>
                >(fetchFiles.url({ query }));
                setFiles(res.data);
                setTotal(res.total);
                setCurrent(res.current);
                setPageSize(res.pageSize);
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '加载文件列表失败',
                );
            } finally {
                setFilesLoading(false);
            }
        },
        [
            selectedGroupId,
            current,
            pageSize,
            fileKeyword,
            fileTypeFilter,
            message,
        ],
    );

    const loadTrashCount = useCallback(async () => {
        if (!can('system.file.list.trashed')) {
            return;
        }
        try {
            const res = await adminHttp.get<PaginatedResponse<SysFileRecord>>(
                fetchTrashed.url({ query: { page: 1, pageSize: 1 } }),
            );
            setTrashTotal(res.total);
        } catch {
            // 静默忽略徽标计数异常
        }
    }, [can]);

    const loadTrashed = useCallback(
        async (page = 1) => {
            setTrashLoading(true);
            try {
                const res = await adminHttp.get<
                    PaginatedResponse<SysFileRecord>
                >(fetchTrashed.url({ query: { page, pageSize: 15 } }));
                setTrashedFiles(res.data);
                setTrashTotal(res.total);
                setTrashPage(res.current);
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '加载回收站失败',
                );
            } finally {
                setTrashLoading(false);
            }
        },
        [message],
    );

    useEffect(() => {
        void loadGroups('');
        void loadFiles(0, 1, pageSize, '', 'all');
        void loadTrashCount();
    }, []);

    const selectGroup = useCallback(
        (id: number) => {
            setSelectedGroupId(id);
            setSelectedRowKeys([]);
            void loadFiles(id, 1, pageSize, fileKeyword, fileTypeFilter);
        },
        [loadFiles, pageSize, fileKeyword, fileTypeFilter],
    );

    const openCreateGroupModal = useCallback(
        (parentId: number) => {
            setEditingGroup(null);
            groupForm.resetFields();
            groupForm.setFieldsValue({
                parent_id: parentId,
                sort: 0,
            });
            setGroupModalOpen(true);
        },
        [groupForm],
    );

    const openEditGroupModal = useCallback(
        (node: FileGroupRecord) => {
            setEditingGroup(node);
            groupForm.setFieldsValue(node);
            setGroupModalOpen(true);
        },
        [groupForm],
    );

    const handleSaveGroup = async () => {
        try {
            const values = await groupForm.validateFields();
            setGroupSubmitting(true);
            if (editingGroup) {
                await adminHttp.put(updateGroup.url(editingGroup.id), values);
                message.success('分组更新成功');
            } else {
                await adminHttp.post(storeGroup.url(), values);
                message.success('分组创建成功');
            }
            setGroupModalOpen(false);
            void loadGroups();
        } catch (error) {
            if (error instanceof Error) {
                message.error(error.message);
            }
        } finally {
            setGroupSubmitting(false);
        }
    };

    const handleDeleteGroup = useCallback(
        (node: FileGroupRecord) => {
            modal.confirm({
                title: `确认删除分组「${node.name}」？`,
                content:
                    node.count_files > 0
                        ? `该分组下当前存在 ${node.count_files} 个文件，需先移出或删除文件后方可删除分组。`
                        : '删除后不可恢复，确认继续操作吗？',
                okText: '确认删除',
                cancelText: '取消',
                okButtonProps: { danger: true },
                centered: true,
                onOk: async () => {
                    try {
                        await adminHttp.del(destroyGroup.url(node.id));
                        message.success('分组删除成功');
                        if (selectedGroupId === node.id) {
                            setSelectedGroupId(0);
                            setSelectedRowKeys([]);
                            void loadFiles(
                                0,
                                1,
                                pageSize,
                                fileKeyword,
                                fileTypeFilter,
                            );
                        }
                        void loadGroups();
                    } catch (error) {
                        message.error(
                            error instanceof Error
                                ? error.message
                                : '删除分组失败',
                        );
                    }
                },
            });
        },
        [
            modal,
            message,
            selectedGroupId,
            loadFiles,
            pageSize,
            fileKeyword,
            fileTypeFilter,
            loadGroups,
        ],
    );

    const buildGroupTree = useCallback(
        (nodes: FileGroupRecord[]): TreeDataNode[] =>
            nodes.map((node) => {
                const isSelected = selectedGroupId === node.id;
                const menuItems: NonNullable<MenuProps['items']> = [];

                if (can('system.file.group.create')) {
                    menuItems.push({
                        key: 'add-child',
                        label: '新建子分组',
                        icon: <FolderAddOutlined />,
                        onClick: () => openCreateGroupModal(node.id),
                    });
                }
                if (can('system.file.group.update')) {
                    menuItems.push({
                        key: 'edit',
                        label: '编辑分组',
                        icon: <EditOutlined />,
                        onClick: () => openEditGroupModal(node),
                    });
                }
                if (can('system.file.group.delete')) {
                    if (menuItems.length > 0) {
                        menuItems.push({ type: 'divider' });
                    }
                    menuItems.push({
                        key: 'delete',
                        label: '删除分组',
                        icon: <DeleteOutlined />,
                        danger: true,
                        onClick: () => handleDeleteGroup(node),
                    });
                }

                return {
                    key: node.id,
                    title: (
                        <div className="group flex w-full min-w-0 items-center justify-between gap-1.5 py-0.5">
                            <div className="flex min-w-0 flex-1 items-center gap-2">
                                <span
                                    className="flex shrink-0 items-center text-sm"
                                    style={{
                                        color: isSelected
                                            ? token.colorPrimary
                                            : token.colorTextSecondary,
                                    }}
                                >
                                    {isSelected ? (
                                        <FolderOpenOutlined />
                                    ) : (
                                        <FolderOutlined />
                                    )}
                                </span>
                                <Tooltip
                                    title={node.describe || node.name}
                                    mouseEnterDelay={0.5}
                                >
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
                                </Tooltip>
                            </div>

                            <div className="flex shrink-0 items-center gap-0.5">
                                <span
                                    className="rounded-full px-1.5 py-px text-[11px] tabular-nums"
                                    style={{
                                        backgroundColor: isSelected
                                            ? token.colorPrimaryBgHover
                                            : token.colorFillTertiary,
                                        color: isSelected
                                            ? token.colorPrimary
                                            : token.colorTextSecondary,
                                    }}
                                >
                                    {node.count_files}
                                </span>

                                {menuItems.length > 0 && (
                                    <span
                                        className="opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <Dropdown
                                            trigger={['click']}
                                            placement="bottomRight"
                                            menu={{ items: menuItems }}
                                        >
                                            <Button
                                                type="text"
                                                size="small"
                                                aria-label="分组操作"
                                                icon={<MoreOutlined />}
                                                style={{
                                                    width: 22,
                                                    height: 22,
                                                    padding: 0,
                                                    color: token.colorTextSecondary,
                                                }}
                                            />
                                        </Dropdown>
                                    </span>
                                )}
                            </div>
                        </div>
                    ),
                    children: node.children
                        ? buildGroupTree(node.children)
                        : undefined,
                };
            }),
        [
            selectedGroupId,
            can,
            token,
            openCreateGroupModal,
            openEditGroupModal,
            handleDeleteGroup,
        ],
    );

    const treeData = useMemo<TreeDataNode[]>(() => {
        const isRootSelected = selectedGroupId === 0;
        const rootCount =
            selectedGroupId === 0 && !hasActiveFilters ? total : groupedFileSum;

        return [
            {
                key: 0,
                title: (
                    <div className="flex w-full min-w-0 items-center justify-between gap-2 py-0.5">
                        <div className="flex min-w-0 items-center gap-2">
                            <span
                                className="flex shrink-0 items-center text-sm"
                                style={{
                                    color: isRootSelected
                                        ? token.colorPrimary
                                        : token.colorTextSecondary,
                                }}
                            >
                                {isRootSelected ? (
                                    <FolderOpenOutlined />
                                ) : (
                                    <FolderOutlined />
                                )}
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
                                全部文件
                            </span>
                        </div>
                        {rootCount > 0 && (
                            <span
                                className="rounded-full px-1.5 py-px text-[11px] tabular-nums"
                                style={{
                                    backgroundColor: isRootSelected
                                        ? token.colorPrimaryBgHover
                                        : token.colorFillTertiary,
                                    color: isRootSelected
                                        ? token.colorPrimary
                                        : token.colorTextSecondary,
                                }}
                            >
                                {rootCount}
                            </span>
                        )}
                    </div>
                ),
                children: buildGroupTree(groups),
            },
        ];
    }, [
        selectedGroupId,
        hasActiveFilters,
        total,
        groupedFileSum,
        token,
        groups,
        buildGroupTree,
    ]);

    const handleUploadAll = async () => {
        if (uploadList.length === 0) {
            message.warning('请先选择需要上传的文件');
            return;
        }
        setUploading(true);
        setUploadProgress(0);
        setUploadIndex(0);
        try {
            for (let i = 0; i < uploadList.length; i++) {
                const rawFile = uploadList[i].originFileObj;
                if (!rawFile) {
                    continue;
                }
                setUploadIndex(i + 1);
                const formData = new FormData();
                formData.append('file', rawFile);
                formData.append('group_id', String(uploadGroupId));
                await adminHttp.upload(uploadFile.url(), formData);
                setUploadProgress(
                    Math.round(((i + 1) / uploadList.length) * 100),
                );
            }
            message.success(`成功上传 ${uploadList.length} 个文件`);
            setUploadOpen(false);
            setUploadList([]);
            void loadFiles();
            void loadGroups();
        } catch (error) {
            message.error(error instanceof Error ? error.message : '上传失败');
        } finally {
            setUploading(false);
        }
    };

    const handleRename = async () => {
        if (!renameTarget || newName.trim() === '') {
            message.warning('请输入新的文件名');
            return;
        }
        setRenameSubmitting(true);
        try {
            const trimmed = newName.trim();
            await adminHttp.put(renameFile.url(renameTarget.id), {
                name: trimmed,
            });
            message.success('重命名成功');
            setRenameOpen(false);
            if (detailFile && detailFile.id === renameTarget.id) {
                setDetailFile({ ...detailFile, file_name: trimmed });
            }
            void loadFiles();
        } catch (error) {
            message.error(
                error instanceof Error ? error.message : '重命名失败',
            );
        } finally {
            setRenameSubmitting(false);
        }
    };

    const handleTransfer = async () => {
        if (!transferMode || transferIds.length === 0) {
            return;
        }
        setTransferSubmitting(true);
        try {
            const url =
                transferMode === 'copy' ? copyFiles.url() : moveFiles.url();
            await adminHttp.post(url, {
                ids: transferIds,
                group_id: targetGroupId,
            });
            message.success(transferMode === 'copy' ? '复制成功' : '移动成功');
            if (
                transferMode === 'move' &&
                detailFile &&
                transferIds.includes(detailFile.id)
            ) {
                setDetailFile({ ...detailFile, group_id: targetGroupId });
            }
            setTransferMode(null);
            setSelectedRowKeys([]);
            void loadFiles();
            void loadGroups();
        } catch (error) {
            message.error(error instanceof Error ? error.message : '操作失败');
        } finally {
            setTransferSubmitting(false);
        }
    };

    const handleDeleteSingleFile = useCallback(
        async (record: SysFileRecord) => {
            try {
                await adminHttp.del(destroyFile.url(record.id));
                message.success('已移入回收站');
                setSelectedRowKeys((prev) =>
                    prev.filter((id) => id !== record.id),
                );
                if (detailFile?.id === record.id) {
                    setDetailFile(null);
                }
                void loadFiles();
                void loadGroups();
                void loadTrashCount();
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '删除失败',
                );
            }
        },
        [detailFile, loadFiles, loadGroups, loadTrashCount, message],
    );

    const handleBatchDelete = async () => {
        try {
            await adminHttp.del(batchDestroy.url(), {
                ids: selectedRowKeys,
            });
            message.success(`已将 ${selectedRowKeys.length} 个文件移入回收站`);
            if (detailFile && selectedRowKeys.includes(detailFile.id)) {
                setDetailFile(null);
            }
            setSelectedRowKeys([]);
            void loadFiles();
            void loadGroups();
            void loadTrashCount();
        } catch (error) {
            message.error(error instanceof Error ? error.message : '操作失败');
        }
    };

    const toggleFileSelection = useCallback((id: number) => {
        setSelectedRowKeys((prev) =>
            prev.includes(id)
                ? prev.filter((item) => item !== id)
                : [...prev, id],
        );
    }, []);

    const allCurrentPageSelected =
        files.length > 0 &&
        files.every((file) => selectedRowKeys.includes(file.id));
    const someCurrentPageSelected =
        files.some((file) => selectedRowKeys.includes(file.id)) &&
        !allCurrentPageSelected;

    const handleToggleSelectAllCurrentPage = (checked: boolean) => {
        if (checked) {
            setSelectedRowKeys(files.map((file) => file.id));
        } else {
            setSelectedRowKeys([]);
        }
    };

    const openUploadModal = () => {
        setUploadGroupId(selectedGroupId);
        setUploadList([]);
        setUploadProgress(0);
        setUploadIndex(0);
        setUploadOpen(true);
    };

    const buildFileActionMenu = useCallback(
        (record: SysFileRecord): NonNullable<MenuProps['items']> => {
            const items: NonNullable<MenuProps['items']> = [
                {
                    key: 'detail',
                    label: '查看详情',
                    icon: <EyeOutlined />,
                    onClick: () => setDetailFile(record),
                },
                {
                    key: 'download',
                    label: '下载文件',
                    icon: <DownloadOutlined />,
                    onClick: () => {
                        window.open(downloadFile.url(record.id), '_blank');
                    },
                },
                {
                    key: 'copy-link',
                    label: '复制链接',
                    icon: <LinkOutlined />,
                    onClick: () => void copyLink(record.file_url),
                },
            ];

            if (can('system.file.list.rename')) {
                items.push({
                    key: 'rename',
                    label: '重命名',
                    icon: <EditOutlined />,
                    onClick: () => {
                        setRenameTarget(record);
                        setNewName(record.file_name);
                        setRenameOpen(true);
                    },
                });
            }

            if (can('system.file.list.move')) {
                items.push({
                    key: 'move',
                    label: '移动到分组',
                    icon: <SwapOutlined />,
                    onClick: () => {
                        setTransferMode('move');
                        setTransferIds([record.id]);
                        setTargetGroupId(record.group_id);
                    },
                });
            }

            if (can('system.file.list.copy')) {
                items.push({
                    key: 'copy',
                    label: '复制到分组',
                    icon: <CopyOutlined />,
                    onClick: () => {
                        setTransferMode('copy');
                        setTransferIds([record.id]);
                        setTargetGroupId(record.group_id);
                    },
                });
            }

            if (can('system.file.list.delete')) {
                items.push({ type: 'divider' });
                items.push({
                    key: 'delete',
                    label: '移入回收站',
                    icon: <DeleteOutlined />,
                    danger: true,
                    onClick: () => {
                        modal.confirm({
                            title: '确认将该文件移入回收站？',
                            content: `「${record.file_name}」移入回收站后仍可随时恢复。`,
                            okText: '移入回收站',
                            cancelText: '取消',
                            okButtonProps: { danger: true },
                            centered: true,
                            onOk: () => handleDeleteSingleFile(record),
                        });
                    },
                });
            }

            return items;
        },
        [can, copyLink, handleDeleteSingleFile, modal],
    );

    const fileColumns: TableColumnsType<SysFileRecord> = [
        {
            title: '文件',
            dataIndex: 'file_name',
            align: 'left',
            ellipsis: true,
            render: (name: string, record) => {
                const groupLabel =
                    record.group_id > 0
                        ? (groupMap[record.group_id]?.name ?? '未知分组')
                        : '默认根目录';
                return (
                    <div className="flex min-w-0 items-center gap-3">
                        <FileThumbnail file={record} size={40} />
                        <div className="min-w-0 flex-1">
                            <button
                                type="button"
                                className="block max-w-full cursor-pointer truncate border-0 bg-transparent p-0 text-left text-[13px] font-medium transition-colors hover:underline"
                                style={{ color: token.colorText }}
                                onClick={() => setDetailFile(record)}
                            >
                                {name}
                            </button>
                            <div
                                className="flex items-center gap-1.5 text-xs"
                                style={{ color: token.colorTextTertiary }}
                            >
                                <span className="uppercase">
                                    {record.file_ext || 'FILE'}
                                </span>
                                <span>·</span>
                                <span className="truncate">{groupLabel}</span>
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            title: '类型',
            dataIndex: 'file_type',
            width: 96,
            render: (type: number) => {
                const meta = getFileTypeMeta(type);
                return (
                    <Tag color={meta.color} icon={meta.icon}>
                        {meta.label}
                    </Tag>
                );
            },
        },
        {
            title: '大小',
            dataIndex: 'file_size',
            width: 100,
            render: (size: number) => (
                <span className="tabular-nums">{formatFileSize(size)}</span>
            ),
        },
        {
            title: '上传时间',
            dataIndex: 'created_at',
            width: 165,
            render: (v: string) => (
                <span
                    className="tabular-nums"
                    style={{ color: token.colorTextSecondary }}
                >
                    {formatDateTime(v)}
                </span>
            ),
        },
        {
            title: '操作',
            key: 'actions',
            align: 'center',
            fixed: 'right',
            width: 185,
            render: (_, record) => (
                <TableActions
                    items={[
                        {
                            key: 'download',
                            label: '下载',
                            icon: <DownloadOutlined />,
                            onClick: () => {
                                window.open(
                                    downloadFile.url(record.id),
                                    '_blank',
                                );
                            },
                        },
                        {
                            key: 'copy-link',
                            label: '链接',
                            tooltip: '复制访问链接',
                            icon: <LinkOutlined />,
                            onClick: () => void copyLink(record.file_url),
                        },
                        {
                            key: 'rename',
                            label: '重命名',
                            icon: <EditOutlined />,
                            hidden: !can('system.file.list.rename'),
                            onClick: () => {
                                setRenameTarget(record);
                                setNewName(record.file_name);
                                setRenameOpen(true);
                            },
                        },
                        {
                            key: 'move',
                            label: '移动到分组',
                            icon: <SwapOutlined />,
                            hidden: !can('system.file.list.move'),
                            onClick: () => {
                                setTransferMode('move');
                                setTransferIds([record.id]);
                                setTargetGroupId(record.group_id);
                            },
                        },
                        {
                            key: 'copy',
                            label: '复制到分组',
                            icon: <CopyOutlined />,
                            hidden: !can('system.file.list.copy'),
                            onClick: () => {
                                setTransferMode('copy');
                                setTransferIds([record.id]);
                                setTargetGroupId(record.group_id);
                            },
                        },
                        {
                            key: 'delete',
                            label: '移入回收站',
                            icon: <DeleteOutlined />,
                            danger: true,
                            hidden: !can('system.file.list.delete'),
                            confirm: {
                                title: '确认将该文件移入回收站？',
                                description: '移入回收站后仍可在回收站中恢复。',
                            },
                            onClick: () => handleDeleteSingleFile(record),
                        },
                    ]}
                />
            ),
        },
    ];

    const detailItems = useMemo<DescriptionsProps['items']>(() => {
        if (!detailFile) {
            return [];
        }
        const meta = getFileTypeMeta(detailFile.file_type);
        return [
            {
                key: 'name',
                label: '文件名',
                children: (
                    <Typography.Text copyable>
                        {detailFile.file_name}
                    </Typography.Text>
                ),
            },
            {
                key: 'type',
                label: '文件类型',
                children: (
                    <Space size={6}>
                        <Tag color={meta.color} icon={meta.icon}>
                            {meta.label}
                        </Tag>
                        {detailFile.file_ext && (
                            <Tag>{detailFile.file_ext.toUpperCase()}</Tag>
                        )}
                    </Space>
                ),
            },
            {
                key: 'size',
                label: '文件大小',
                children: formatFileSize(detailFile.file_size),
            },
            {
                key: 'group',
                label: '所属分组',
                children:
                    detailFile.group_id > 0
                        ? (groupMap[detailFile.group_id]?.name ?? '默认根目录')
                        : '默认根目录',
            },
            {
                key: 'created_at',
                label: '上传时间',
                children: formatDateTime(detailFile.created_at),
            },
            {
                key: 'path',
                label: '存储路径',
                children: (
                    <Typography.Text
                        code
                        copyable
                        style={{ wordBreak: 'break-all' }}
                    >
                        {detailFile.file_path}
                    </Typography.Text>
                ),
            },
            {
                key: 'url',
                label: '访问地址',
                children: (
                    <Typography.Text
                        copyable
                        style={{ wordBreak: 'break-all' }}
                    >
                        {detailFile.file_url}
                    </Typography.Text>
                ),
            },
        ];
    }, [detailFile, groupMap]);

    const breadcrumbItems = useMemo(() => {
        const items: { title: ReactNode }[] = [
            {
                title: (
                    <button
                        type="button"
                        className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-[13px] transition-colors"
                        style={{
                            color:
                                selectedGroupId === 0
                                    ? token.colorText
                                    : token.colorTextSecondary,
                            fontWeight: selectedGroupId === 0 ? 600 : 400,
                        }}
                        onClick={() => selectGroup(0)}
                    >
                        <FolderOpenOutlined />
                        <span>全部文件</span>
                    </button>
                ),
            },
        ];

        groupPath.forEach((group, index) => {
            const isLast = index === groupPath.length - 1;
            items.push({
                title: (
                    <button
                        type="button"
                        className="inline-flex max-w-44 cursor-pointer items-center truncate border-0 bg-transparent p-0 text-[13px] transition-colors"
                        style={{
                            color: isLast
                                ? token.colorText
                                : token.colorTextSecondary,
                            fontWeight: isLast ? 600 : 400,
                        }}
                        onClick={() => {
                            if (!isLast) {
                                selectGroup(group.id);
                            }
                        }}
                    >
                        {group.name}
                    </button>
                ),
            });
        });

        return items;
    }, [groupPath, selectedGroupId, selectGroup, token]);

    return (
        <>
            <Head title="文件管理" />

            <Flex vertical gap={16}>
                {/* 页面头部 */}
                <Flex justify="space-between" align="center" wrap gap={12}>
                    <div>
                        <Typography.Title level={4} style={{ margin: 0 }}>
                            文件管理
                        </Typography.Title>
                        <Typography.Text type="secondary">
                            集中管理文件分组、多媒体资源、批量操作与回收站
                        </Typography.Text>
                    </div>

                    <Space wrap size={8}>
                        {can('system.file.list.upload') && (
                            <Button
                                type="primary"
                                icon={<CloudUploadOutlined />}
                                onClick={openUploadModal}
                            >
                                上传文件
                            </Button>
                        )}
                        {can('system.file.list.trashed') && (
                            <Badge
                                count={trashTotal}
                                size="small"
                                offset={[-4, 4]}
                            >
                                <Button
                                    icon={<RestOutlined />}
                                    onClick={() => {
                                        setTrashOpen(true);
                                        setTrashSelectedKeys([]);
                                        void loadTrashed(1);
                                    }}
                                >
                                    回收站
                                </Button>
                            </Badge>
                        )}
                        <Tooltip title="刷新列表与分组">
                            <Button
                                icon={<ReloadOutlined />}
                                onClick={() => {
                                    void loadFiles();
                                    void loadGroups();
                                    void loadTrashCount();
                                }}
                            >
                                刷新
                            </Button>
                        </Tooltip>
                    </Space>
                </Flex>

                {/* 双栏资源管理器主容器 */}
                <div
                    className="flex flex-col overflow-hidden lg:flex-row"
                    style={{
                        border: `1px solid ${token.colorBorderSecondary}`,
                        borderRadius: token.borderRadiusLG,
                        backgroundColor: token.colorBgContainer,
                        minHeight: 560,
                    }}
                >
                    {/* 左侧分组目录栏 */}
                    <aside
                        className="flex w-full shrink-0 flex-col border-b lg:w-64 lg:border-r lg:border-b-0 xl:w-72"
                        style={{
                            borderColor: token.colorBorderSecondary,
                            backgroundColor: token.colorFillQuaternary,
                        }}
                    >
                        <div
                            className="flex items-center justify-between border-b px-4 py-3"
                            style={{ borderColor: token.colorBorderSecondary }}
                        >
                            <Typography.Text strong className="text-[13px]">
                                文件分组
                            </Typography.Text>
                            {can('system.file.group.create') && (
                                <Button
                                    type="link"
                                    size="small"
                                    icon={<PlusOutlined />}
                                    style={{ paddingInline: 4 }}
                                    onClick={() =>
                                        openCreateGroupModal(selectedGroupId)
                                    }
                                >
                                    新建
                                </Button>
                            )}
                        </div>

                        <div className="p-3 pb-2">
                            <Input
                                allowClear
                                size="small"
                                placeholder="搜索分组名称..."
                                prefix={
                                    <SearchOutlined
                                        style={{
                                            color: token.colorTextQuaternary,
                                        }}
                                    />
                                }
                                value={groupKeyword}
                                onChange={(e) => {
                                    const next = e.target.value;
                                    setGroupKeyword(next);
                                    if (next === '') {
                                        void loadGroups('');
                                    }
                                }}
                                onPressEnter={() =>
                                    void loadGroups(groupKeyword)
                                }
                            />
                        </div>

                        <div className="flex-1 overflow-y-auto px-2 pb-3">
                            <Spin spinning={groupsLoading} size="small">
                                <Tree
                                    blockNode
                                    defaultExpandAll
                                    treeData={treeData}
                                    selectedKeys={[selectedGroupId]}
                                    styles={{
                                        root: { background: 'transparent' },
                                        item: {
                                            paddingBlock: 3,
                                            borderRadius: token.borderRadiusSM,
                                        },
                                    }}
                                    onSelect={(keys) => {
                                        const id = Number(keys[0] ?? 0);
                                        selectGroup(id);
                                    }}
                                />
                            </Spin>
                        </div>
                    </aside>

                    {/* 右侧文件工作区 */}
                    <section className="flex min-w-0 flex-1 flex-col">
                        {/* 顶部路径面包屑与搜索/视图控制 */}
                        <div
                            className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3"
                            style={{ borderColor: token.colorBorderSecondary }}
                        >
                            <div className="flex min-w-0 flex-col gap-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Breadcrumb items={breadcrumbItems} />
                                    <Tag
                                        variant="filled"
                                        style={{
                                            marginInlineEnd: 0,
                                            fontSize: 12,
                                        }}
                                    >
                                        共 {total} 项
                                    </Tag>
                                </div>
                                {activeGroup?.describe && (
                                    <Typography.Text
                                        type="secondary"
                                        className="text-xs"
                                    >
                                        {activeGroup.describe}
                                    </Typography.Text>
                                )}
                            </div>

                            <Flex align="center" gap={8} wrap>
                                <Input
                                    allowClear
                                    placeholder="搜索文件名..."
                                    prefix={
                                        <SearchOutlined
                                            style={{
                                                color: token.colorTextQuaternary,
                                            }}
                                        />
                                    }
                                    style={{ width: 210 }}
                                    value={fileKeyword}
                                    onChange={(e) => {
                                        const next = e.target.value;
                                        setFileKeyword(next);
                                        if (next === '') {
                                            void loadFiles(
                                                selectedGroupId,
                                                1,
                                                pageSize,
                                                '',
                                                fileTypeFilter,
                                            );
                                        }
                                    }}
                                    onPressEnter={() =>
                                        void loadFiles(
                                            selectedGroupId,
                                            1,
                                            pageSize,
                                            fileKeyword,
                                            fileTypeFilter,
                                        )
                                    }
                                />

                                <Segmented<ViewMode>
                                    value={viewMode}
                                    onChange={(val) =>
                                        handleViewModeChange(val)
                                    }
                                    options={[
                                        {
                                            value: 'grid',
                                            icon: <AppstoreOutlined />,
                                            tooltip: '网格视图',
                                        },
                                        {
                                            value: 'table',
                                            icon: <BarsOutlined />,
                                            tooltip: '列表视图',
                                        },
                                    ]}
                                />
                            </Flex>
                        </div>

                        {/* 文件类型筛选条 */}
                        <div
                            className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
                            style={{ borderColor: token.colorBorderSecondary }}
                        >
                            <div className="flex flex-wrap items-center gap-1.5">
                                {FILE_TYPE_FILTERS.map((item) => {
                                    const active =
                                        fileTypeFilter === item.value;
                                    const meta =
                                        item.value === 'all'
                                            ? null
                                            : getFileTypeMeta(item.value);
                                    return (
                                        <button
                                            key={String(item.value)}
                                            type="button"
                                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all"
                                            style={{
                                                borderColor: active
                                                    ? token.colorPrimary
                                                    : token.colorBorderSecondary,
                                                backgroundColor: active
                                                    ? token.colorPrimaryBg
                                                    : 'transparent',
                                                color: active
                                                    ? token.colorPrimary
                                                    : token.colorTextSecondary,
                                            }}
                                            onClick={() => {
                                                setFileTypeFilter(item.value);
                                                setSelectedRowKeys([]);
                                                void loadFiles(
                                                    selectedGroupId,
                                                    1,
                                                    pageSize,
                                                    fileKeyword,
                                                    item.value,
                                                );
                                            }}
                                        >
                                            {meta && (
                                                <span className="text-[11px]">
                                                    {meta.icon}
                                                </span>
                                            )}
                                            <span>{item.label}</span>
                                        </button>
                                    );
                                })}
                            </div>

                            {viewMode === 'grid' && files.length > 0 && (
                                <Checkbox
                                    checked={allCurrentPageSelected}
                                    indeterminate={someCurrentPageSelected}
                                    onChange={(e) =>
                                        handleToggleSelectAllCurrentPage(
                                            e.target.checked,
                                        )
                                    }
                                >
                                    <span
                                        className="text-xs"
                                        style={{
                                            color: token.colorTextSecondary,
                                        }}
                                    >
                                        全选本页
                                    </span>
                                </Checkbox>
                            )}
                        </div>

                        {/* 批量选择上下文操作栏 */}
                        {selectedRowKeys.length > 0 && (
                            <div
                                className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2"
                                style={{
                                    backgroundColor: token.colorPrimaryBg,
                                    borderColor: token.colorPrimaryBorder,
                                }}
                            >
                                <Space size={10}>
                                    <CheckCircleFilled
                                        style={{ color: token.colorPrimary }}
                                    />
                                    <Typography.Text className="text-[13px]">
                                        已选择{' '}
                                        <Typography.Text strong>
                                            {selectedRowKeys.length}
                                        </Typography.Text>{' '}
                                        个文件
                                    </Typography.Text>
                                    <Button
                                        type="link"
                                        size="small"
                                        style={{ padding: 0 }}
                                        onClick={() => setSelectedRowKeys([])}
                                    >
                                        取消选择
                                    </Button>
                                </Space>

                                <Space wrap size={8}>
                                    {can('system.file.list.move') && (
                                        <Button
                                            size="small"
                                            icon={<SwapOutlined />}
                                            onClick={() => {
                                                setTransferMode('move');
                                                setTransferIds(selectedRowKeys);
                                                setTargetGroupId(
                                                    selectedGroupId,
                                                );
                                            }}
                                        >
                                            批量移动
                                        </Button>
                                    )}
                                    {can('system.file.list.copy') && (
                                        <Button
                                            size="small"
                                            icon={<CopyOutlined />}
                                            onClick={() => {
                                                setTransferMode('copy');
                                                setTransferIds(selectedRowKeys);
                                                setTargetGroupId(
                                                    selectedGroupId,
                                                );
                                            }}
                                        >
                                            批量复制
                                        </Button>
                                    )}
                                    {can('system.file.list.delete') && (
                                        <Popconfirm
                                            title={`确认将选中的 ${selectedRowKeys.length} 个文件移入回收站？`}
                                            description="移入回收站后仍可在回收站中恢复。"
                                            okText="确认移入"
                                            cancelText="取消"
                                            okButtonProps={{ danger: true }}
                                            onConfirm={handleBatchDelete}
                                        >
                                            <Button
                                                size="small"
                                                danger
                                                icon={<DeleteOutlined />}
                                            >
                                                批量删除
                                            </Button>
                                        </Popconfirm>
                                    )}
                                </Space>
                            </div>
                        )}

                        {/* 文件内容展示区（网格 / 列表双视图） */}
                        <div className="flex flex-1 flex-col p-4">
                            <Image.PreviewGroup>
                                {viewMode === 'grid' ? (
                                    <Spin spinning={filesLoading}>
                                        {files.length === 0 ? (
                                            <div className="flex min-h-80 items-center justify-center">
                                                <Empty
                                                    image={
                                                        Empty.PRESENTED_IMAGE_SIMPLE
                                                    }
                                                    description={
                                                        hasActiveFilters
                                                            ? '没有找到匹配的文件'
                                                            : '当前分组暂无文件'
                                                    }
                                                >
                                                    {hasActiveFilters ? (
                                                        <Button
                                                            size="small"
                                                            onClick={() => {
                                                                setFileKeyword(
                                                                    '',
                                                                );
                                                                setFileTypeFilter(
                                                                    'all',
                                                                );
                                                                void loadFiles(
                                                                    selectedGroupId,
                                                                    1,
                                                                    pageSize,
                                                                    '',
                                                                    'all',
                                                                );
                                                            }}
                                                        >
                                                            清空筛选条件
                                                        </Button>
                                                    ) : (
                                                        can(
                                                            'system.file.list.upload',
                                                        ) && (
                                                            <Button
                                                                type="primary"
                                                                size="small"
                                                                icon={
                                                                    <CloudUploadOutlined />
                                                                }
                                                                onClick={
                                                                    openUploadModal
                                                                }
                                                            >
                                                                上传第一个文件
                                                            </Button>
                                                        )
                                                    )}
                                                </Empty>
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                                                {files.map((file) => {
                                                    const selected =
                                                        selectedRowKeys.includes(
                                                            file.id,
                                                        );
                                                    const meta =
                                                        getFileTypeMeta(
                                                            file.file_type,
                                                        );

                                                    return (
                                                        <div
                                                            key={file.id}
                                                            className="group relative flex flex-col overflow-hidden transition-all duration-150"
                                                            style={{
                                                                borderRadius:
                                                                    token.borderRadius,
                                                                border: `1px solid ${
                                                                    selected
                                                                        ? token.colorPrimary
                                                                        : token.colorBorderSecondary
                                                                }`,
                                                                backgroundColor:
                                                                    selected
                                                                        ? token.colorPrimaryBg
                                                                        : token.colorBgContainer,
                                                                boxShadow:
                                                                    selected
                                                                        ? `0 0 0 1px ${token.colorPrimary}`
                                                                        : undefined,
                                                            }}
                                                        >
                                                            {/* 预览区域 */}
                                                            <div
                                                                className="relative flex aspect-[4/3] w-full cursor-pointer items-center justify-center overflow-hidden"
                                                                style={{
                                                                    backgroundColor:
                                                                        file.file_type ===
                                                                        10
                                                                            ? token.colorFillQuaternary
                                                                            : meta.softBg,
                                                                }}
                                                                onClick={() =>
                                                                    setDetailFile(
                                                                        file,
                                                                    )
                                                                }
                                                            >
                                                                {file.file_type ===
                                                                10 ? (
                                                                    <div
                                                                        className="h-full w-full"
                                                                        onClick={(
                                                                            e,
                                                                        ) =>
                                                                            e.stopPropagation()
                                                                        }
                                                                    >
                                                                        <Image
                                                                            src={
                                                                                file.preview_url
                                                                            }
                                                                            alt={
                                                                                file.file_name
                                                                            }
                                                                            width="100%"
                                                                            height="100%"
                                                                            styles={{
                                                                                root: {
                                                                                    width: '100%',
                                                                                    height: '100%',
                                                                                    display:
                                                                                        'block',
                                                                                },
                                                                                image: {
                                                                                    width: '100%',
                                                                                    height: '100%',
                                                                                    objectFit:
                                                                                        'cover',
                                                                                },
                                                                            }}
                                                                        />
                                                                    </div>
                                                                ) : (
                                                                    <div className="flex flex-col items-center gap-2">
                                                                        <span
                                                                            className="text-4xl transition-transform duration-150 group-hover:scale-105"
                                                                            style={{
                                                                                color: meta.accent,
                                                                            }}
                                                                        >
                                                                            {
                                                                                meta.icon
                                                                            }
                                                                        </span>
                                                                    </div>
                                                                )}

                                                                {/* 扩展名角标 */}
                                                                {file.file_ext && (
                                                                    <span
                                                                        className="pointer-events-none absolute right-2 bottom-2 rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase"
                                                                        style={{
                                                                            backgroundColor:
                                                                                'rgba(15, 23, 42, 0.68)',
                                                                            color: '#ffffff',
                                                                            backdropFilter:
                                                                                'blur(4px)',
                                                                        }}
                                                                    >
                                                                        {
                                                                            file.file_ext
                                                                        }
                                                                    </span>
                                                                )}

                                                                {/* 左上角选择框 */}
                                                                <div
                                                                    className={`absolute top-2 left-2 z-10 flex h-6 w-6 items-center justify-center rounded transition-opacity duration-150 ${
                                                                        selected
                                                                            ? 'opacity-100'
                                                                            : 'opacity-0 group-hover:opacity-100'
                                                                    }`}
                                                                    style={{
                                                                        backgroundColor:
                                                                            token.colorBgContainer,
                                                                        boxShadow:
                                                                            token.boxShadowSecondary,
                                                                    }}
                                                                    onClick={(
                                                                        e,
                                                                    ) => {
                                                                        e.stopPropagation();
                                                                        toggleFileSelection(
                                                                            file.id,
                                                                        );
                                                                    }}
                                                                >
                                                                    <Checkbox
                                                                        checked={
                                                                            selected
                                                                        }
                                                                    />
                                                                </div>

                                                                {/* 右上角快捷操作菜单 */}
                                                                <div
                                                                    className="absolute top-2 right-2 z-10 opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100"
                                                                    onClick={(
                                                                        e,
                                                                    ) =>
                                                                        e.stopPropagation()
                                                                    }
                                                                >
                                                                    <Dropdown
                                                                        trigger={[
                                                                            'click',
                                                                        ]}
                                                                        placement="bottomRight"
                                                                        menu={{
                                                                            items: buildFileActionMenu(
                                                                                file,
                                                                            ),
                                                                        }}
                                                                    >
                                                                        <Button
                                                                            size="small"
                                                                            aria-label="文件操作"
                                                                            icon={
                                                                                <MoreOutlined />
                                                                            }
                                                                            style={{
                                                                                width: 24,
                                                                                height: 24,
                                                                                padding: 0,
                                                                                boxShadow:
                                                                                    token.boxShadowSecondary,
                                                                            }}
                                                                        />
                                                                    </Dropdown>
                                                                </div>
                                                            </div>

                                                            {/* 卡片底部元信息 */}
                                                            <div
                                                                className="flex cursor-pointer flex-col gap-1 px-2.5 py-2"
                                                                onClick={() =>
                                                                    setDetailFile(
                                                                        file,
                                                                    )
                                                                }
                                                            >
                                                                <Typography.Text
                                                                    ellipsis={{
                                                                        tooltip:
                                                                            file.file_name,
                                                                    }}
                                                                    className="text-[13px] font-medium"
                                                                >
                                                                    {
                                                                        file.file_name
                                                                    }
                                                                </Typography.Text>
                                                                <div
                                                                    className="flex items-center justify-between gap-2 text-[11px] tabular-nums"
                                                                    style={{
                                                                        color: token.colorTextTertiary,
                                                                    }}
                                                                >
                                                                    <span>
                                                                        {formatFileSize(
                                                                            file.file_size,
                                                                        )}
                                                                    </span>
                                                                    <span className="truncate">
                                                                        {formatShortDate(
                                                                            file.created_at,
                                                                        )}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {total > 0 && (
                                            <div className="mt-5 flex justify-end">
                                                <Pagination
                                                    current={current}
                                                    pageSize={pageSize}
                                                    total={total}
                                                    pageSizeOptions={[
                                                        12, 20, 40, 80,
                                                    ]}
                                                    showSizeChanger
                                                    showTotal={(t) =>
                                                        `共 ${t} 个文件`
                                                    }
                                                    onChange={(p, s) =>
                                                        void loadFiles(
                                                            selectedGroupId,
                                                            p,
                                                            s,
                                                            fileKeyword,
                                                            fileTypeFilter,
                                                        )
                                                    }
                                                />
                                            </div>
                                        )}
                                    </Spin>
                                ) : (
                                    <Table<SysFileRecord>
                                        rowKey="id"
                                        size="middle"
                                        loading={filesLoading}
                                        columns={fileColumns}
                                        dataSource={files}
                                        scroll={{ x: 760 }}
                                        rowSelection={{
                                            selectedRowKeys,
                                            onChange: (keys) =>
                                                setSelectedRowKeys(
                                                    keys.map(Number),
                                                ),
                                        }}
                                        pagination={{
                                            current,
                                            pageSize,
                                            total,
                                            pageSizeOptions: [12, 20, 40, 80],
                                            showSizeChanger: true,
                                            showTotal: (t) => `共 ${t} 个文件`,
                                            onChange: (p, s) =>
                                                void loadFiles(
                                                    selectedGroupId,
                                                    p,
                                                    s,
                                                    fileKeyword,
                                                    fileTypeFilter,
                                                ),
                                        }}
                                    />
                                )}
                            </Image.PreviewGroup>
                        </div>
                    </section>
                </div>
            </Flex>

            {/* 新增 / 编辑分组弹窗 */}
            <Modal
                title={editingGroup ? '编辑分组' : '新建分组'}
                open={groupModalOpen}
                confirmLoading={groupSubmitting}
                onOk={() => void handleSaveGroup()}
                onCancel={() => setGroupModalOpen(false)}
                destroyOnHidden
            >
                <Form form={groupForm} layout="vertical" className="mt-3">
                    {!editingGroup && (
                        <Form.Item
                            name="parent_id"
                            label="上级分组"
                            rules={[{ required: true }]}
                        >
                            <TreeSelect
                                treeDefaultExpandAll
                                treeData={groupSelectData}
                            />
                        </Form.Item>
                    )}
                    <Form.Item
                        name="name"
                        label="分组名称"
                        rules={[{ required: true, message: '请输入分组名称' }]}
                    >
                        <Input placeholder="例如：产品素材、系统文档" />
                    </Form.Item>
                    <Form.Item name="sort" label="排序（数字越小越靠前）">
                        <InputNumber min={0} style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item name="describe" label="分组描述">
                        <Input.TextArea
                            rows={2}
                            placeholder="选填，简短说明该分组用途"
                        />
                    </Form.Item>
                </Form>
            </Modal>

            {/* 上传文件弹窗 */}
            <Modal
                title="上传文件"
                open={uploadOpen}
                width={560}
                confirmLoading={uploading}
                okText={
                    uploading
                        ? `上传中 (${uploadIndex}/${uploadList.length})`
                        : uploadList.length > 0
                          ? `开始上传 (${uploadList.length})`
                          : '开始上传'
                }
                okButtonProps={{ disabled: uploadList.length === 0 }}
                onOk={() => void handleUploadAll()}
                onCancel={() => {
                    if (!uploading) {
                        setUploadOpen(false);
                    }
                }}
                destroyOnHidden
            >
                <Flex vertical gap={14} className="mt-3">
                    <div>
                        <Typography.Text
                            type="secondary"
                            className="mb-1.5 block text-xs"
                        >
                            上传至分组
                        </Typography.Text>
                        <TreeSelect
                            style={{ width: '100%' }}
                            disabled={uploading}
                            treeDefaultExpandAll
                            treeData={groupSelectData}
                            value={uploadGroupId}
                            onChange={(val) => setUploadGroupId(Number(val))}
                        />
                    </div>

                    <Upload.Dragger
                        multiple
                        disabled={uploading}
                        fileList={uploadList}
                        beforeUpload={() => false}
                        onChange={({ fileList }) => setUploadList(fileList)}
                    >
                        <p className="ant-upload-drag-icon">
                            <InboxOutlined />
                        </p>
                        <p className="ant-upload-text">
                            点击或将文件拖拽到此区域上传
                        </p>
                        <p className="ant-upload-hint">
                            支持单次批量选择图片、文档、音视频及压缩包等常见文件格式
                        </p>
                    </Upload.Dragger>

                    {uploadList.length > 0 && (
                        <Flex
                            justify="space-between"
                            align="center"
                            className="rounded-md px-3 py-2 text-xs"
                            style={{
                                backgroundColor: token.colorFillQuaternary,
                                color: token.colorTextSecondary,
                            }}
                        >
                            <span>
                                已待上传 {uploadList.length} 个文件，合计{' '}
                                <Typography.Text strong className="text-xs">
                                    {formatFileSize(uploadTotalSize)}
                                </Typography.Text>
                            </span>
                            {!uploading && (
                                <Button
                                    type="link"
                                    size="small"
                                    style={{ padding: 0, fontSize: 12 }}
                                    onClick={() => setUploadList([])}
                                >
                                    清空队列
                                </Button>
                            )}
                        </Flex>
                    )}

                    {uploading && (
                        <Progress
                            percent={uploadProgress}
                            status="active"
                            format={(p) =>
                                `${uploadIndex}/${uploadList.length} (${p ?? 0}%)`
                            }
                        />
                    )}
                </Flex>
            </Modal>

            {/* 重命名弹窗 */}
            <Modal
                title="重命名文件"
                open={renameOpen}
                confirmLoading={renameSubmitting}
                onOk={() => void handleRename()}
                onCancel={() => setRenameOpen(false)}
                destroyOnHidden
            >
                <Flex vertical gap={8} className="mt-3">
                    <Input
                        autoFocus
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        onPressEnter={() => void handleRename()}
                        placeholder="请输入新的文件名"
                    />
                    {renameTarget?.file_ext && (
                        <Typography.Text type="secondary" className="text-xs">
                            当前文件扩展名为 .{renameTarget.file_ext}
                            ，建议保留扩展名以免影响识别。
                        </Typography.Text>
                    )}
                </Flex>
            </Modal>

            {/* 移动 / 复制到分组弹窗 */}
            <Modal
                title={
                    transferMode === 'copy'
                        ? '复制到目标分组'
                        : '移动到目标分组'
                }
                open={transferMode !== null}
                confirmLoading={transferSubmitting}
                onOk={() => void handleTransfer()}
                onCancel={() => setTransferMode(null)}
                destroyOnHidden
            >
                <Flex vertical gap={10} className="mt-3">
                    <Typography.Text type="secondary" className="text-[13px]">
                        将选中的{' '}
                        <Typography.Text strong>
                            {transferIds.length}
                        </Typography.Text>{' '}
                        个文件{transferMode === 'copy' ? '复制' : '移动'}
                        至以下分组：
                    </Typography.Text>
                    <TreeSelect
                        style={{ width: '100%' }}
                        treeDefaultExpandAll
                        treeData={groupSelectData}
                        value={targetGroupId}
                        onChange={(val) => setTargetGroupId(Number(val))}
                    />
                </Flex>
            </Modal>

            {/* 文件详情抽屉 */}
            <Drawer
                title="文件详情"
                open={detailFile !== null}
                size={480}
                onClose={() => setDetailFile(null)}
                destroyOnHidden
            >
                {detailFile && (
                    <Flex vertical gap={16}>
                        {/* 媒体预览舞台 */}
                        <div
                            className="flex min-h-44 items-center justify-center overflow-hidden p-4"
                            style={{
                                borderRadius: token.borderRadiusLG,
                                border: `1px solid ${token.colorBorderSecondary}`,
                                backgroundColor: token.colorFillQuaternary,
                            }}
                        >
                            {detailFile.file_type === 10 ? (
                                <Image
                                    src={detailFile.preview_url}
                                    alt={detailFile.file_name}
                                    style={{
                                        maxHeight: 240,
                                        objectFit: 'contain',
                                        borderRadius: token.borderRadiusSM,
                                    }}
                                />
                            ) : detailFile.file_type === 30 ? (
                                <video
                                    src={detailFile.file_url}
                                    controls
                                    className="max-h-60 w-full rounded bg-black"
                                />
                            ) : detailFile.file_type === 20 ? (
                                <Flex
                                    vertical
                                    align="center"
                                    gap={14}
                                    className="w-full py-2"
                                >
                                    <FileThumbnail
                                        file={detailFile}
                                        size={64}
                                    />
                                    <audio
                                        src={detailFile.file_url}
                                        controls
                                        className="w-full"
                                    />
                                </Flex>
                            ) : (
                                <Flex
                                    vertical
                                    align="center"
                                    gap={10}
                                    className="py-4"
                                >
                                    <FileThumbnail
                                        file={detailFile}
                                        size={68}
                                    />
                                    <Typography.Text
                                        strong
                                        className="max-w-full text-center break-all"
                                    >
                                        {detailFile.file_name}
                                    </Typography.Text>
                                    <Typography.Text
                                        type="secondary"
                                        className="text-xs"
                                    >
                                        {formatFileSize(detailFile.file_size)}
                                        {detailFile.file_ext
                                            ? ` · ${detailFile.file_ext.toUpperCase()}`
                                            : ''}
                                    </Typography.Text>
                                </Flex>
                            )}
                        </div>

                        {/* 详情快捷操作条 */}
                        <Space wrap size={8}>
                            <Button
                                type="primary"
                                icon={<DownloadOutlined />}
                                onClick={() =>
                                    window.open(
                                        downloadFile.url(detailFile.id),
                                        '_blank',
                                    )
                                }
                            >
                                下载
                            </Button>
                            <Button
                                icon={<LinkOutlined />}
                                onClick={() =>
                                    void copyLink(detailFile.file_url)
                                }
                            >
                                复制链接
                            </Button>
                            {can('system.file.list.rename') && (
                                <Button
                                    icon={<EditOutlined />}
                                    onClick={() => {
                                        setRenameTarget(detailFile);
                                        setNewName(detailFile.file_name);
                                        setRenameOpen(true);
                                    }}
                                >
                                    重命名
                                </Button>
                            )}
                            {can('system.file.list.move') && (
                                <Button
                                    icon={<SwapOutlined />}
                                    onClick={() => {
                                        setTransferMode('move');
                                        setTransferIds([detailFile.id]);
                                        setTargetGroupId(detailFile.group_id);
                                    }}
                                >
                                    移动
                                </Button>
                            )}
                            {can('system.file.list.delete') && (
                                <Popconfirm
                                    title="确认将该文件移入回收站？"
                                    description="移入回收站后仍可恢复。"
                                    okText="移入回收站"
                                    cancelText="取消"
                                    okButtonProps={{ danger: true }}
                                    onConfirm={() =>
                                        handleDeleteSingleFile(detailFile)
                                    }
                                >
                                    <Button danger icon={<DeleteOutlined />}>
                                        删除
                                    </Button>
                                </Popconfirm>
                            )}
                        </Space>

                        <Descriptions
                            column={1}
                            bordered
                            size="small"
                            items={detailItems}
                        />
                    </Flex>
                )}
            </Drawer>

            {/* 回收站抽屉 */}
            <Drawer
                title={
                    <Space size={8}>
                        <RestOutlined />
                        <span>文件回收站</span>
                        {trashTotal > 0 && (
                            <Tag variant="filled">{trashTotal}</Tag>
                        )}
                    </Space>
                }
                open={trashOpen}
                size={860}
                onClose={() => {
                    setTrashOpen(false);
                    void loadFiles();
                    void loadGroups();
                    void loadTrashCount();
                }}
                extra={
                    <Space wrap size={8}>
                        {trashSelectedKeys.length > 0 &&
                            can('system.file.list.restore') && (
                                <Button
                                    size="small"
                                    icon={<RollbackOutlined />}
                                    onClick={async () => {
                                        try {
                                            await adminHttp.post(
                                                batchRestore.url(),
                                                {
                                                    ids: trashSelectedKeys,
                                                },
                                            );
                                            message.success('批量恢复成功');
                                            setTrashSelectedKeys([]);
                                            void loadTrashed(trashPage);
                                        } catch (error) {
                                            message.error(
                                                error instanceof Error
                                                    ? error.message
                                                    : '恢复失败',
                                            );
                                        }
                                    }}
                                >
                                    批量恢复 ({trashSelectedKeys.length})
                                </Button>
                            )}
                        {trashSelectedKeys.length > 0 &&
                            can('system.file.list.force-delete') && (
                                <Popconfirm
                                    title="彻底删除后无法恢复，确认继续？"
                                    okText="彻底删除"
                                    cancelText="取消"
                                    okButtonProps={{ danger: true }}
                                    onConfirm={async () => {
                                        try {
                                            await adminHttp.del(
                                                batchForceDestroy.url(),
                                                {
                                                    ids: trashSelectedKeys,
                                                },
                                            );
                                            message.success('已彻底删除');
                                            setTrashSelectedKeys([]);
                                            void loadTrashed(trashPage);
                                        } catch (error) {
                                            message.error(
                                                error instanceof Error
                                                    ? error.message
                                                    : '删除失败',
                                            );
                                        }
                                    }}
                                >
                                    <Button
                                        size="small"
                                        danger
                                        icon={<DeleteOutlined />}
                                    >
                                        批量彻底删除 ({trashSelectedKeys.length}
                                        )
                                    </Button>
                                </Popconfirm>
                            )}
                        {can('system.file.list.clean-trashed') &&
                            trashTotal > 0 && (
                                <Popconfirm
                                    title="确认清空回收站中所有文件？"
                                    description="清空后将同步清理底层存储文件且无法找回。"
                                    okText="清空回收站"
                                    cancelText="取消"
                                    okButtonProps={{ danger: true }}
                                    onConfirm={async () => {
                                        try {
                                            await adminHttp.del(
                                                cleanTrashed.url(),
                                            );
                                            message.success('回收站已清空');
                                            setTrashSelectedKeys([]);
                                            void loadTrashed(1);
                                        } catch (error) {
                                            message.error(
                                                error instanceof Error
                                                    ? error.message
                                                    : '操作失败',
                                            );
                                        }
                                    }}
                                >
                                    <Button size="small" danger>
                                        清空回收站
                                    </Button>
                                </Popconfirm>
                            )}
                    </Space>
                }
            >
                <Flex vertical gap={14}>
                    <Alert
                        type="warning"
                        showIcon
                        title="回收站中的文件可随时恢复至原分组；执行「彻底删除」或「清空回收站」将同步删除存储文件且不可找回。"
                    />

                    <Table<SysFileRecord>
                        rowKey="id"
                        size="small"
                        loading={trashLoading}
                        dataSource={trashedFiles}
                        locale={{
                            emptyText: (
                                <Empty
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                    description="回收站空空如也"
                                />
                            ),
                        }}
                        rowSelection={{
                            selectedRowKeys: trashSelectedKeys,
                            onChange: (keys) =>
                                setTrashSelectedKeys(keys.map(Number)),
                        }}
                        columns={[
                            {
                                title: '文件',
                                dataIndex: 'file_name',
                                align: 'left',
                                ellipsis: true,
                                render: (name: string, record) => (
                                    <div className="flex min-w-0 items-center gap-2.5">
                                        <FileThumbnail
                                            file={record}
                                            size={34}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="truncate text-[13px] font-medium">
                                                {name}
                                            </div>
                                            {record.file_ext && (
                                                <div
                                                    className="text-[11px] uppercase"
                                                    style={{
                                                        color: token.colorTextTertiary,
                                                    }}
                                                >
                                                    {record.file_ext}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ),
                            },
                            {
                                title: '大小',
                                dataIndex: 'file_size',
                                width: 96,
                                render: (s: number) => (
                                    <span className="tabular-nums">
                                        {formatFileSize(s)}
                                    </span>
                                ),
                            },
                            {
                                title: '删除时间',
                                dataIndex: 'deleted_at',
                                width: 165,
                                render: (v: string | null) => (
                                    <span
                                        className="tabular-nums"
                                        style={{
                                            color: token.colorTextSecondary,
                                        }}
                                    >
                                        {formatDateTime(v)}
                                    </span>
                                ),
                            },
                            {
                                title: '操作',
                                key: 'actions',
                                align: 'center',
                                width: 165,
                                render: (_, record) => (
                                    <TableActions
                                        items={[
                                            {
                                                key: 'restore',
                                                label: '恢复',
                                                icon: <RollbackOutlined />,
                                                hidden: !can(
                                                    'system.file.list.restore',
                                                ),
                                                onClick: async () => {
                                                    try {
                                                        await adminHttp.post(
                                                            restoreFile.url(
                                                                record.id,
                                                            ),
                                                        );
                                                        message.success(
                                                            '恢复成功',
                                                        );
                                                        void loadTrashed(
                                                            trashPage,
                                                        );
                                                    } catch (error) {
                                                        message.error(
                                                            error instanceof
                                                                Error
                                                                ? error.message
                                                                : '恢复失败',
                                                        );
                                                    }
                                                },
                                            },
                                            {
                                                key: 'force-delete',
                                                label: '彻底删除',
                                                icon: <DeleteOutlined />,
                                                danger: true,
                                                hidden: !can(
                                                    'system.file.list.force-delete',
                                                ),
                                                confirm: {
                                                    title: '彻底删除无法恢复，确认？',
                                                },
                                                onClick: async () => {
                                                    try {
                                                        await adminHttp.del(
                                                            forceDestroy.url(
                                                                record.id,
                                                            ),
                                                        );
                                                        message.success(
                                                            '已彻底删除',
                                                        );
                                                        void loadTrashed(
                                                            trashPage,
                                                        );
                                                    } catch (error) {
                                                        message.error(
                                                            error instanceof
                                                                Error
                                                                ? error.message
                                                                : '删除失败',
                                                        );
                                                    }
                                                },
                                            },
                                        ]}
                                    />
                                ),
                            },
                        ]}
                        pagination={{
                            current: trashPage,
                            pageSize: 15,
                            total: trashTotal,
                            showTotal: (t) => `共 ${t} 个文件`,
                            onChange: (p) => void loadTrashed(p),
                        }}
                    />
                </Flex>
            </Drawer>
        </>
    );
}
