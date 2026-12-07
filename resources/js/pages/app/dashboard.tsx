import { Head } from '@inertiajs/react';
import { Card, Col, Empty, Flex, Row, Skeleton } from 'antd';
import { dashboard } from '@/routes';

export default function Dashboard() {
    return (
        <>
            <Head title="仪表盘" />
            <Flex vertical gap="large" style={{ flex: 1 }}>
                <Row gutter={[16, 16]}>
                    {Array.from({ length: 3 }, (_, index) => (
                        <Col key={index} xs={24} md={8}>
                            <Card>
                                <Skeleton
                                    active
                                    title={false}
                                    paragraph={{ rows: 2 }}
                                />
                            </Card>
                        </Col>
                    ))}
                </Row>
                <Card style={{ flex: 1 }}>
                    <Empty
                        description="暂无数据"
                        style={{ padding: '64px 0' }}
                    />
                </Card>
            </Flex>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: '仪表盘',
            href: dashboard(),
        },
    ],
};
