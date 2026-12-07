import { Typography } from 'antd';
import type { HTMLAttributes } from 'react';

export default function InputError({
    message,
    ...props
}: HTMLAttributes<HTMLParagraphElement> & { message?: string }) {
    return message ? (
        <Typography.Text type="danger" {...props}>
            {message}
        </Typography.Text>
    ) : null;
}
