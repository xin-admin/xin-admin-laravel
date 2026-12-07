import { MoreOutlined } from '@ant-design/icons';
import {
    App,
    Button,
    Dropdown,
    type MenuProps,
    Popconfirm,
    Tooltip,
    Typography,
    theme,
} from 'antd';
import React, { Fragment, useMemo } from 'react';

export interface TableActionConfirm {
    title: React.ReactNode;
    description?: React.ReactNode;
    okText?: string;
    cancelText?: string;
}

export interface TableActionItem {
    key: string;
    label: React.ReactNode;
    icon?: React.ReactNode;
    danger?: boolean;
    disabled?: boolean;
    hidden?: boolean;
    tooltip?: React.ReactNode;
    confirm?: TableActionConfirm;
    onClick: () => void | Promise<void>;
}

export interface TableActionsProps {
    items: TableActionItem[];
    /**
     * 折叠时平铺展示的主要操作数量（默认 2）。
     * 当折叠后下拉菜单仅剩 1 项时会自动平铺，避免多余的“更多”点击。
     */
    maxVisible?: number;
    /**
     * 所有操作均隐藏时的占位元素（默认灰色破折号）
     */
    empty?: React.ReactNode;
    /**
     * 水平对齐方式（默认 center）
     */
    align?: 'left' | 'center' | 'right';
}

const ALIGN_CLASSES: Record<NonNullable<TableActionsProps['align']>, string> = {
    left: 'justify-start',
    center: 'justify-center',
    right: 'justify-end',
};

export const TableActions: React.FC<TableActionsProps> = ({
    items,
    maxVisible = 2,
    empty,
    align = 'center',
}) => {
    const { modal } = App.useApp();
    const { token } = theme.useToken();

    const { inlineItems, overflowItems } = useMemo(() => {
        const visible = items.filter((item) => !item.hidden);
        const shouldFold =
            visible.length > maxVisible && visible.length - maxVisible >= 2;

        if (!shouldFold) {
            return { inlineItems: visible, overflowItems: [] };
        }

        return {
            inlineItems: visible.slice(0, maxVisible),
            overflowItems: visible.slice(maxVisible),
        };
    }, [items, maxVisible]);

    const dropdownMenuItems = useMemo<MenuProps['items']>(() => {
        if (overflowItems.length === 0) {
            return [];
        }

        const menu: NonNullable<MenuProps['items']> = [];
        let hasInsertedDangerDivider = false;

        for (const item of overflowItems) {
            if (item.danger && !hasInsertedDangerDivider && menu.length > 0) {
                menu.push({ type: 'divider' });
                hasInsertedDangerDivider = true;
            }

            menu.push({
                key: item.key,
                icon: item.icon,
                label: item.label,
                danger: item.danger,
                disabled: item.disabled,
                onClick: () => {
                    if (item.confirm) {
                        modal.confirm({
                            title: item.confirm.title,
                            content: item.confirm.description,
                            okText: item.confirm.okText ?? '确认',
                            cancelText: item.confirm.cancelText ?? '取消',
                            okButtonProps: { danger: item.danger },
                            centered: true,
                            onOk: () => item.onClick(),
                        });
                        return;
                    }

                    void item.onClick();
                },
            });
        }

        return menu;
    }, [modal, overflowItems]);

    if (inlineItems.length === 0 && overflowItems.length === 0) {
        return (
            <div className={`inline-flex items-center ${ALIGN_CLASSES[align]}`}>
                {empty ?? <Typography.Text type="secondary">—</Typography.Text>}
            </div>
        );
    }

    const divider = (
        <span
            aria-hidden="true"
            className="mx-0.5 inline-block h-3 w-px shrink-0"
            style={{ backgroundColor: token.colorBorderSecondary }}
        />
    );

    return (
        <div
            className={`inline-flex items-center whitespace-nowrap ${ALIGN_CLASSES[align]}`}
        >
            {inlineItems.map((item, index) => {
                const button = (
                    <Button
                        type="text"
                        size="small"
                        danger={item.danger}
                        disabled={item.disabled}
                        icon={item.icon}
                        onClick={
                            item.confirm ? undefined : () => void item.onClick()
                        }
                        style={{
                            paddingInline: 4,
                            gap: 4,
                            fontSize: 13,
                            color:
                                item.danger || item.disabled
                                    ? undefined
                                    : token.colorPrimary,
                        }}
                    >
                        {item.label}
                    </Button>
                );

                const wrappedButton = item.tooltip ? (
                    <Tooltip title={item.tooltip}>{button}</Tooltip>
                ) : (
                    button
                );

                const node = item.confirm ? (
                    <Popconfirm
                        title={item.confirm.title}
                        description={item.confirm.description}
                        okText={item.confirm.okText ?? '确认'}
                        cancelText={item.confirm.cancelText ?? '取消'}
                        okButtonProps={{ danger: item.danger }}
                        placement="topRight"
                        onConfirm={() => item.onClick()}
                    >
                        {wrappedButton}
                    </Popconfirm>
                ) : (
                    wrappedButton
                );

                return (
                    <Fragment key={item.key}>
                        {index > 0 && divider}
                        {node}
                    </Fragment>
                );
            })}

            {overflowItems.length > 0 && (
                <>
                    {inlineItems.length > 0 && divider}
                    <Dropdown
                        trigger={['click']}
                        placement="bottomRight"
                        menu={{ items: dropdownMenuItems }}
                    >
                        <Tooltip title="更多操作">
                            <Button
                                type="text"
                                size="small"
                                aria-label="更多操作"
                                icon={<MoreOutlined />}
                                style={{
                                    paddingInline: 4,
                                    color: token.colorTextSecondary,
                                }}
                            />
                        </Tooltip>
                    </Dropdown>
                </>
            )}
        </div>
    );
};

export default TableActions;
