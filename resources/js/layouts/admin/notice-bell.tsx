import {
    BellOutlined,
    NotificationOutlined,
    ReloadOutlined,
    SoundOutlined,
} from '@ant-design/icons';
import { router } from '@inertiajs/react';
import { useConnectionStatus, useEcho } from '@laravel/echo-react';
import {
    App,
    Badge,
    Button,
    Divider,
    Empty,
    Flex,
    Modal,
    Popover,
    Segmented,
    Spin,
    Tag,
    theme,
    Tooltip,
    Typography,
} from 'antd';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { latest as fetchLatestNotices } from '@/actions/App/Http/Controllers/Admin/NoticeController';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { useAdminLayout } from '@/layouts/admin/layout-context';
import { adminHttp, formatDateTime } from '@/lib/admin-http';
import { notices as noticesRoute } from '@/routes/admin';
import type { ApiResponse, NoticeRecord } from '@/types';

type FilterTab = 'all' | '1' | '2';

export type AdminNoticeChangedPayload = {
    action: 'created' | 'updated' | 'closed' | 'deleted';
    notice: NoticeRecord | null;
    deleted_ids: number[];
};

const NOTICE_TYPE_META: Record<number, { label: string; color: string }> = {
    1: { label: '通知', color: 'warning' },
    2: { label: '公告', color: 'success' },
};

const CONNECTION_META: Record<
    string,
    { label: string; status: 'success' | 'processing' | 'default' | 'error' }
> = {
    connected: { label: '实时已连接', status: 'success' },
    connecting: { label: '连接中', status: 'processing' },
    reconnecting: { label: '重连中', status: 'processing' },
    failed: { label: '连接异常', status: 'error' },
    disconnected: { label: '离线', status: 'default' },
};

const NoticeBell: React.FC = () => {
    const { notification } = App.useApp();
    const { token } = theme.useToken();
    const { can } = useAdminAuth();
    const { palette } = useAdminLayout();
    const connectionStatus = useConnectionStatus();

    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [items, setItems] = useState<NoticeRecord[]>([]);
    const [recentIds, setRecentIds] = useState<number[]>([]);
    const [tab, setTab] = useState<FilterTab>('all');
    const [viewing, setViewing] = useState<NoticeRecord | null>(null);

    const loadLatest = useCallback(async () => {
        setLoading(true);
        try {
            const res = await adminHttp.get<ApiResponse<NoticeRecord[]>>(
                fetchLatestNotices.url(),
            );
            setItems(res.data ?? []);
        } catch {
            // ignore silent background errors in header bell
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadLatest();
    }, [loadLatest]);

    const openNoticeDetail = useCallback((record: NoticeRecord) => {
        setViewing(record);
        setOpen(false);
        setRecentIds((prev) => prev.filter((id) => id !== record.id));
    }, []);

    const handleRealtimeNotice = useCallback(
        (payload: AdminNoticeChangedPayload) => {
            if (payload.action === 'created' && payload.notice) {
                const incoming = payload.notice;
                setItems((prev) =>
                    [
                        incoming,
                        ...prev.filter((item) => item.id !== incoming.id),
                    ].slice(0, 10),
                );
                setRecentIds((prev) =>
                    prev.includes(incoming.id) ? prev : [incoming.id, ...prev],
                );

                const meta =
                    NOTICE_TYPE_META[incoming.type] ?? NOTICE_TYPE_META[1];
                const toastKey = `admin-notice-${incoming.id}-${Date.now()}`;

                notification.open({
                    key: toastKey,
                    placement: 'topRight',
                    duration: 6,
                    icon: (
                        <SoundOutlined style={{ color: token.colorPrimary }} />
                    ),
                    title: (
                        <Flex align="center" gap={6}>
                            <Tag
                                color={meta.color}
                                style={{ marginInlineEnd: 0 }}
                            >
                                {meta.label}
                            </Tag>
                            <span className="truncate font-medium">
                                {incoming.title}
                            </span>
                        </Flex>
                    ),
                    description: (
                        <Flex vertical gap={4}>
                            {incoming.content && (
                                <Typography.Paragraph
                                    type="secondary"
                                    ellipsis={{ rows: 2 }}
                                    style={{ marginBottom: 0, fontSize: 12 }}
                                >
                                    {incoming.content}
                                </Typography.Paragraph>
                            )}
                            <Typography.Text
                                type="secondary"
                                style={{ fontSize: 11 }}
                            >
                                {incoming.creator_name} ·{' '}
                                {formatDateTime(incoming.created_at)}
                            </Typography.Text>
                        </Flex>
                    ),
                    actions: (
                        <Button
                            type="primary"
                            size="small"
                            onClick={() => {
                                notification.destroy(toastKey);
                                openNoticeDetail(incoming);
                            }}
                        >
                            查看详情
                        </Button>
                    ),
                    onClick: () => {
                        notification.destroy(toastKey);
                        openNoticeDetail(incoming);
                    },
                    style: { cursor: 'pointer' },
                });

                return;
            }

            if (payload.action === 'updated' && payload.notice) {
                const updated = payload.notice;
                setItems((prev) => {
                    const exists = prev.some((item) => item.id === updated.id);
                    if (!exists) {
                        return [updated, ...prev].slice(0, 10);
                    }
                    return prev.map((item) =>
                        item.id === updated.id ? updated : item,
                    );
                });
                setViewing((prev) =>
                    prev && prev.id === updated.id ? updated : prev,
                );
                return;
            }

            if (
                (payload.action === 'closed' || payload.action === 'deleted') &&
                payload.deleted_ids.length > 0
            ) {
                const removedSet = new Set(payload.deleted_ids);
                setItems((prev) =>
                    prev.filter((item) => !removedSet.has(item.id)),
                );
                setRecentIds((prev) =>
                    prev.filter((id) => !removedSet.has(id)),
                );
            }
        },
        [notification, openNoticeDetail, token.colorPrimary],
    );

    useEcho<AdminNoticeChangedPayload>(
        'admin.notices',
        '.notice.changed',
        handleRealtimeNotice,
        [handleRealtimeNotice],
        'private',
    );

    const filteredItems = useMemo(() => {
        if (tab === 'all') {
            return items;
        }
        const targetType = Number(tab);
        return items.filter((item) => item.type === targetType);
    }, [items, tab]);

    const connMeta =
        CONNECTION_META[connectionStatus] ?? CONNECTION_META.disconnected;

    const content = (
        <div style={{ width: 350 }}>
            <Flex justify="space-between" align="center" className="mb-2.5">
                <Flex align="center" gap={6}>
                    <NotificationOutlined
                        style={{ color: token.colorPrimary }}
                    />
                    <Typography.Text strong>通知公告</Typography.Text>
                    <Typography.Text type="secondary" className="text-xs">
                        ({items.length})
                    </Typography.Text>
                    <Tooltip title={`WebSocket ${connMeta.label}`}>
                        <Badge status={connMeta.status} />
                    </Tooltip>
                </Flex>
                <Tooltip title="刷新">
                    <Button
                        type="text"
                        size="small"
                        icon={<ReloadOutlined spin={loading} />}
                        onClick={() => void loadLatest()}
                    />
                </Tooltip>
            </Flex>

            <Segmented<FilterTab>
                block
                size="small"
                value={tab}
                onChange={setTab}
                options={[
                    { label: '全部', value: 'all' },
                    { label: '通知', value: '1' },
                    { label: '公告', value: '2' },
                ]}
                className="mb-2.5"
            />

            <Spin spinning={loading}>
                {filteredItems.length > 0 ? (
                    <div className="flex max-h-[320px] flex-col gap-1.5 overflow-y-auto pr-0.5">
                        {filteredItems.map((item) => {
                            const meta =
                                NOTICE_TYPE_META[item.type] ??
                                NOTICE_TYPE_META[1];
                            const isNew = recentIds.includes(item.id);
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => openNoticeDetail(item)}
                                    className="w-full cursor-pointer rounded-md p-2.5 text-left transition-colors"
                                    style={{
                                        background: isNew
                                            ? token.colorPrimaryBg
                                            : palette.bodyBg,
                                        border: `1px solid ${
                                            isNew
                                                ? token.colorPrimaryBorder
                                                : palette.borderColor
                                        }`,
                                    }}
                                >
                                    <Flex
                                        align="center"
                                        justify="space-between"
                                        gap={8}
                                        className="mb-1"
                                    >
                                        <Flex align="center" gap={4}>
                                            <Tag
                                                color={meta.color}
                                                style={{ marginInlineEnd: 0 }}
                                            >
                                                {meta.label}
                                            </Tag>
                                            {isNew && (
                                                <Tag
                                                    color="processing"
                                                    style={{
                                                        marginInlineEnd: 0,
                                                    }}
                                                >
                                                    新
                                                </Tag>
                                            )}
                                        </Flex>
                                        <Typography.Text
                                            type="secondary"
                                            className="text-[11px]"
                                        >
                                            {formatDateTime(item.created_at)}
                                        </Typography.Text>
                                    </Flex>
                                    <div
                                        className="truncate text-[13px] font-medium"
                                        style={{ color: palette.textPrimary }}
                                    >
                                        {item.title}
                                    </div>
                                    {item.content && (
                                        <div
                                            className="mt-1 truncate text-xs"
                                            style={{
                                                color: palette.textSecondary,
                                            }}
                                        >
                                            {item.content}
                                        </div>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description="暂无有效通知公告"
                        className="my-4"
                    />
                )}
            </Spin>

            {can('system.notice.query') && (
                <>
                    <Divider style={{ margin: '10px 0 6px' }} />
                    <Button
                        type="link"
                        block
                        size="small"
                        onClick={() => {
                            setOpen(false);
                            router.visit(noticesRoute.url());
                        }}
                    >
                        管理全部通知公告
                    </Button>
                </>
            )}
        </div>
    );

    const viewingMeta = viewing
        ? (NOTICE_TYPE_META[viewing.type] ?? NOTICE_TYPE_META[1])
        : null;

    return (
        <>
            <Popover
                open={open}
                onOpenChange={(nextOpen) => {
                    setOpen(nextOpen);
                    if (nextOpen) {
                        void loadLatest();
                    }
                }}
                trigger="click"
                placement="bottomRight"
                content={content}
            >
                <Tooltip title="通知公告">
                    <Badge
                        count={items.length}
                        size="small"
                        overflowCount={99}
                        offset={[-4, 4]}
                    >
                        <Button
                            type="text"
                            aria-label="通知公告"
                            icon={<BellOutlined />}
                        />
                    </Badge>
                </Tooltip>
            </Popover>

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
                width={620}
                footer={
                    <Button type="primary" onClick={() => setViewing(null)}>
                        我知道了
                    </Button>
                }
                onCancel={() => setViewing(null)}
                destroyOnHidden
            >
                {viewing && (
                    <Flex vertical gap={14} className="pt-2">
                        <Flex
                            wrap
                            gap={16}
                            className="text-xs"
                            style={{ color: palette.textSecondary }}
                        >
                            <span>发布人：{viewing.creator_name}</span>
                            <span>
                                发布时间：{formatDateTime(viewing.created_at)}
                            </span>
                            {viewing.remark && (
                                <span>备注：{viewing.remark}</span>
                            )}
                        </Flex>
                        <div
                            className="min-h-[120px] rounded-lg p-4 text-sm leading-relaxed whitespace-pre-wrap"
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
};

export default NoticeBell;
