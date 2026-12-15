import { Breadcrumb, type BreadcrumbProps } from 'antd';
import { useState } from 'react';
import { HomeOutlined } from '@ant-design/icons';

const defaultBreadcrumb: BreadcrumbProps['items'] = [
    {
        title: <HomeOutlined />,
    },
];

const BreadcrumbRender = () => {
    const [breadcrumbItems, _] =
        useState<BreadcrumbProps['items']>(defaultBreadcrumb);

    return <Breadcrumb items={breadcrumbItems} />;
};

export default BreadcrumbRender;
