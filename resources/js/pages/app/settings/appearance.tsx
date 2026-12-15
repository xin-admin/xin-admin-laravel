import { Head } from '@inertiajs/react';
import { Flex } from 'antd';
import AppearanceTabs from '@/components/appearance-tabs';
import Heading from '@/components/heading';
import { edit as editAppearance } from '@/routes/appearance';

export default function Appearance() {
    return (
        <>
            <Head title="外观设置" />

            <h1 className="sr-only">外观设置</h1>

            <Flex vertical gap="large">
                <Heading
                    variant="small"
                    title="外观设置"
                    description="更新您账户的外观偏好"
                />
                <AppearanceTabs />
            </Flex>
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [
        {
            title: '外观设置',
            href: editAppearance(),
        },
    ],
};
