import { Flex, Typography } from 'antd';

export default function Heading({
    title,
    description,
    variant = 'default',
}: {
    title: string;
    description?: string;
    variant?: 'default' | 'small';
}) {
    return (
        <Flex
            vertical
            gap={2}
            style={variant === 'default' ? { marginBottom: 20 } : undefined}
        >
            <Typography.Title
                level={variant === 'small' ? 5 : 4}
                style={{ margin: 0 }}
            >
                {title}
            </Typography.Title>
            {description && (
                <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                    {description}
                </Typography.Text>
            )}
        </Flex>
    );
}
