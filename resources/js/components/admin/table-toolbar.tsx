import {
    BorderlessTableOutlined,
    BorderOutlined,
    ColumnHeightOutlined,
    ReloadOutlined,
    SettingOutlined,
} from '@ant-design/icons';
import {
    Button,
    Checkbox,
    Divider,
    Dropdown,
    Flex,
    Input,
    Popover,
    Space,
    type TableColumnsType,
    theme,
    Tooltip,
    Typography,
} from 'antd';
import React, { useCallback, useMemo, useState } from 'react';
import type { TableDensity } from '@/hooks/use-admin-table';

export interface ColumnOption {
    key: string;
    title: string;
}

function getColumnKey<T>(
    column: TableColumnsType<T>[number],
    index: number,
): string {
    if (column.key !== undefined && column.key !== null) {
        return String(column.key);
    }

    if ('dataIndex' in column && column.dataIndex !== undefined) {
        return Array.isArray(column.dataIndex)
            ? column.dataIndex.join('.')
            : String(column.dataIndex);
    }

    return `col_${index}`;
}

/**
 * 管理 Ant Design 表格列的显隐状态，配合 TableToolbar 使用
 */
export function useTableColumns<T>(columns: TableColumnsType<T>) {
    const [hiddenKeys, setHiddenKeys] = useState<string[]>([]);

    const columnOptions = useMemo<ColumnOption[]>(
        () =>
            columns.map((col, idx) => ({
                key: getColumnKey(col, idx),
                title:
                    typeof col.title === 'string'
                        ? col.title
                        : getColumnKey(col, idx),
            })),
        [columns],
    );

    const visibleColumns = useMemo<TableColumnsType<T>>(
        () =>
            columns.filter(
                (col, idx) => !hiddenKeys.includes(getColumnKey(col, idx)),
            ),
        [columns, hiddenKeys],
    );

    const toggleColumn = useCallback((key: string, visible: boolean) => {
        setHiddenKeys((prev) =>
            visible ? prev.filter((k) => k !== key) : [...prev, key],
        );
    }, []);

    const resetColumns = useCallback(() => {
        setHiddenKeys([]);
    }, []);

    return {
        visibleColumns,
        hiddenKeys,
        columnOptions,
        toggleColumn,
        resetColumns,
    };
}

export interface TableToolbarProps {
    left?: React.ReactNode;
    rightExtra?: React.ReactNode;
    keyword?: string;
    keywordPlaceholder?: string;
    onKeywordChange?: (value: string) => void;
    onSearch?: (value: string) => void;
    onReload?: () => void;
    density?: TableDensity;
    onDensityChange?: (density: TableDensity) => void;
    bordered?: boolean;
    onBorderedChange?: (bordered: boolean) => void;
    columnOptions?: ColumnOption[];
    hiddenColumnKeys?: string[];
    onToggleColumn?: (key: string, visible: boolean) => void;
    onResetColumns?: () => void;
}

export const TableToolbar: React.FC<TableToolbarProps> = ({
    left,
    rightExtra,
    keyword,
    keywordPlaceholder = '输入关键字搜索...',
    onKeywordChange,
    onSearch,
    onReload,
    density = 'middle',
    onDensityChange,
    bordered = false,
    onBorderedChange,
    columnOptions,
    hiddenColumnKeys = [],
    onToggleColumn,
    onResetColumns,
}) => {
    const { token } = theme.useToken();
    const hasHiddenColumns = hiddenColumnKeys.length > 0;

    const densityMenu = useMemo(
        () => ({
            selectedKeys: [density],
            items: [
                {
                    key: 'large',
                    label: '宽松',
                    onClick: () => onDensityChange?.('large'),
                },
                {
                    key: 'middle',
                    label: '默认',
                    onClick: () => onDensityChange?.('middle'),
                },
                {
                    key: 'small',
                    label: '紧凑',
                    onClick: () => onDensityChange?.('small'),
                },
            ],
        }),
        [density, onDensityChange],
    );

    const columnSettingContent =
        columnOptions && columnOptions.length > 0 ? (
            <div style={{ minWidth: 160 }}>
                <Flex justify="space-between" align="center">
                    <Typography.Text strong className="text-xs">
                        列显示设置
                    </Typography.Text>
                    {onResetColumns && (
                        <Button
                            type="link"
                            size="small"
                            style={{ padding: 0 }}
                            onClick={onResetColumns}
                        >
                            重置
                        </Button>
                    )}
                </Flex>
                <Divider style={{ margin: '8px 0' }} />
                <Flex vertical gap={6}>
                    {columnOptions.map((col) => {
                        const checked = !hiddenColumnKeys.includes(col.key);
                        return (
                            <Checkbox
                                key={col.key}
                                checked={checked}
                                onChange={(e) =>
                                    onToggleColumn?.(col.key, e.target.checked)
                                }
                            >
                                {col.title}
                            </Checkbox>
                        );
                    })}
                </Flex>
            </div>
        ) : null;

    return (
        <Flex justify="space-between" align="center" wrap gap={10}>
            <Space wrap size={8}>
                {left}
                {onSearch && (
                    <Input.Search
                        allowClear
                        value={keyword}
                        placeholder={keywordPlaceholder}
                        style={{ width: 240 }}
                        onChange={(e) => {
                            onKeywordChange?.(e.target.value);
                            if (e.target.value === '') {
                                onSearch('');
                            }
                        }}
                        onSearch={onSearch}
                    />
                )}
            </Space>

            <Space size={4}>
                {rightExtra}
                {onReload && (
                    <Tooltip title="刷新数据">
                        <Button
                            type="text"
                            icon={<ReloadOutlined />}
                            style={{ color: token.colorTextSecondary }}
                            onClick={onReload}
                        />
                    </Tooltip>
                )}
                {onDensityChange && (
                    <Dropdown menu={densityMenu} trigger={['click']}>
                        <Tooltip title="表格密度">
                            <Button
                                type="text"
                                icon={<ColumnHeightOutlined />}
                                style={{
                                    color:
                                        density !== 'middle'
                                            ? token.colorPrimary
                                            : token.colorTextSecondary,
                                }}
                            />
                        </Tooltip>
                    </Dropdown>
                )}
                {onBorderedChange && (
                    <Tooltip title={bordered ? '隐藏边框' : '显示边框'}>
                        <Button
                            type="text"
                            icon={
                                bordered ? (
                                    <BorderOutlined />
                                ) : (
                                    <BorderlessTableOutlined />
                                )
                            }
                            style={{
                                color: bordered
                                    ? token.colorPrimary
                                    : token.colorTextSecondary,
                            }}
                            onClick={() => onBorderedChange(!bordered)}
                        />
                    </Tooltip>
                )}
                {columnSettingContent && (
                    <Popover
                        trigger="click"
                        placement="bottomRight"
                        content={columnSettingContent}
                    >
                        <Tooltip
                            title={
                                hasHiddenColumns
                                    ? `列显隐设置（已隐藏 ${hiddenColumnKeys.length} 列）`
                                    : '列显隐设置'
                            }
                        >
                            <Button
                                type="text"
                                icon={<SettingOutlined />}
                                style={{
                                    color: hasHiddenColumns
                                        ? token.colorPrimary
                                        : token.colorTextSecondary,
                                }}
                            />
                        </Tooltip>
                    </Popover>
                )}
            </Space>
        </Flex>
    );
};

export default TableToolbar;
