import { Badge, Tag } from 'antd';
import React, { useMemo } from 'react';
import { useDict } from '@/hooks/use-dict';

export interface DictTagProps {
    /** 字典编码（如 sys_user_sex） */
    code: string;
    /** 字典项值 */
    value?: string | number | null;
    /** 渲染样式 */
    renderType?: 'text' | 'tag' | 'badge';
    /** 未命中时的默认文案 */
    defaultText?: string;
    /** 未命中时的默认颜色 */
    defaultColor?: string;
}

export const DictTag: React.FC<DictTagProps> = ({
    code,
    value,
    renderType = 'tag',
    defaultText = '-',
    defaultColor = 'default',
}) => {
    const { getDictItem } = useDict();

    const item = useMemo(
        () => getDictItem(code, value),
        [code, value, getDictItem],
    );

    const label = item?.label ?? defaultText;
    const color = item?.color || defaultColor;

    if (renderType === 'text') {
        return <span>{label}</span>;
    }

    if (renderType === 'badge') {
        return <Badge color={color} text={label} />;
    }

    return <Tag color={color}>{label}</Tag>;
};

export default DictTag;
