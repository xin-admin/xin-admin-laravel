import { Select, type SelectProps, Tag } from 'antd';
import React, { useMemo } from 'react';
import { useDict } from '@/hooks/use-dict';

export interface DictSelectProps extends Omit<
    SelectProps<string | string[]>,
    'options'
> {
    /** 字典编码 */
    code: string;
    /** 下拉项是否以彩色 Tag 展示 */
    colorful?: boolean;
}

export const DictSelect: React.FC<DictSelectProps> = ({
    code,
    colorful = false,
    placeholder = '请选择',
    allowClear = true,
    ...rest
}) => {
    const { loading, getDictOptions } = useDict();

    const options = useMemo(
        () =>
            getDictOptions(code).map((item) => ({
                value: item.value,
                label: colorful ? (
                    <Tag color={item.color || 'default'}>{item.label}</Tag>
                ) : (
                    item.label
                ),
            })),
        [code, colorful, getDictOptions],
    );

    return (
        <Select
            loading={loading}
            allowClear={allowClear}
            placeholder={placeholder}
            options={options}
            {...rest}
        />
    );
};

export default DictSelect;
