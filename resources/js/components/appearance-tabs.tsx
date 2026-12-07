import { DesktopOutlined, MoonOutlined, SunOutlined } from '@ant-design/icons';
import { Flex, Segmented } from 'antd';
import type { HTMLAttributes, ReactNode } from 'react';
import type { Appearance } from '@/hooks/use-appearance';
import { useAppearance } from '@/hooks/use-appearance';

export default function AppearanceToggleTab({
    className = '',
    ...props
}: HTMLAttributes<HTMLDivElement>) {
    const { appearance, updateAppearance } = useAppearance();

    const tabs: { value: Appearance; icon: ReactNode; label: string }[] = [
        { value: 'light', icon: <SunOutlined />, label: '浅色' },
        { value: 'dark', icon: <MoonOutlined />, label: '深色' },
        { value: 'system', icon: <DesktopOutlined />, label: '跟随系统' },
    ];

    return (
        <div className={className} {...props}>
            <Segmented
                value={appearance}
                onChange={(value) => updateAppearance(value as Appearance)}
                options={tabs.map(({ value, icon, label }) => ({
                    value,
                    label: (
                        <Flex
                            align="center"
                            gap={6}
                            style={{ padding: '0 4px' }}
                        >
                            {icon}
                            <span>{label}</span>
                        </Flex>
                    ),
                }))}
            />
        </div>
    );
}
