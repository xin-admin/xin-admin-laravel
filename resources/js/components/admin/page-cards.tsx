import type {CardProps} from 'antd';
import {Badge, Card, Flex, Space, theme} from 'antd';
import React, {useMemo} from 'react';

type CardSemanticStyles = Exclude<
  NonNullable<CardProps['styles']>,
  (...args: never[]) => unknown
>;

function resolveCardStyles(
  defaults: CardSemanticStyles,
  incoming: CardProps['styles'],
): CardProps['styles'] {
  if (!incoming) {
    return defaults;
  }

  if (typeof incoming === 'function') {
    return (info) => {
      const resolved = incoming(info) ?? {};
      return {
        ...defaults,
        ...resolved,
        header: {...defaults.header, ...resolved.header},
        body: {...defaults.body, ...resolved.body},
      };
    };
  }

  return {
    ...defaults,
    ...incoming,
    header: {...defaults.header, ...incoming.header},
    body: {...defaults.body, ...incoming.body},
  };
}

export interface AdminFilterCardProps extends Omit<
  CardProps,
  'size' | 'variant'
> {
  children: React.ReactNode;
}

/**
 * 统一的后台列表筛选查询区卡片
 */
export const AdminFilterCard: React.FC<AdminFilterCardProps> = ({
                                                                  children,
                                                                  styles,
                                                                  ...rest
                                                                }) => (
  <Card
    size="small"
    variant="outlined"
    styles={resolveCardStyles({body: {padding: '12px 16px'}}, styles)}
    {...rest}
  >
    {children}
  </Card>
);

export interface AdminTableCardProps extends Omit<
  CardProps,
  'size' | 'variant'
> {
  children: React.ReactNode;
  gap?: number;
}

/**
 * 统一的后台主数据表 / 工作区卡片
 */
export const AdminTableCard: React.FC<AdminTableCardProps> = ({
                                                                children,
                                                                gap = 12,
                                                                styles,
                                                                ...rest
                                                              }) => (
  <Card
    size="small"
    variant="outlined"
    styles={resolveCardStyles({body: {padding: 16}}, styles)}
    {...rest}
  >
    <Flex vertical gap={gap}>
      {children}
    </Flex>
  </Card>
);

export interface AdminSidePanelProps extends Omit<
  CardProps,
  'size' | 'variant' | 'title'
> {
  title: React.ReactNode;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * 统一的后台左侧分类 / 树形导航面板卡片
 */
export const AdminSidePanel: React.FC<AdminSidePanelProps> = ({
                                                                title,
                                                                icon,
                                                                extra,
                                                                className = '',
                                                                styles,
                                                                children,
                                                                ...rest
                                                              }) => {
  const {token} = theme.useToken();

  const mergedStyles = useMemo(
    () =>
      resolveCardStyles(
        {
          header: {
            backgroundColor: token.colorFillAlter,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
          },
          body: {padding: 12},
        },
        styles,
      ),
    [styles, token.colorBorderSecondary, token.colorFillAlter],
  );

  return (
    <Card
      size="small"
      variant="outlined"
      className={`w-full shrink-0 lg:w-64 ${className}`.trim()}
      title={
        <Space size={6}>
          {icon && (
            <span
              className="inline-flex items-center"
              style={{color: token.colorPrimary}}
            >
                            {icon}
                        </span>
          )}
          <span>{title}</span>
        </Space>
      }
      extra={extra}
      styles={mergedStyles}
      {...rest}
    >
      {children}
    </Card>
  );
};

export interface AdminStatusBadgeProps {
  active: boolean;
  activeText?: string;
  inactiveText?: string;
}

/**
 * 统一的后台启停状态标识
 */
export const AdminStatusBadge: React.FC<AdminStatusBadgeProps> = ({
                                                                    active,
                                                                    activeText = '正常',
                                                                    inactiveText = '停用',
                                                                  }) => (
  <Badge
    status={active ? 'success' : 'error'}
    text={active ? activeText : inactiveText}
  />
);
