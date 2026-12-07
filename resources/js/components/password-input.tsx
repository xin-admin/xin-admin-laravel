import { Input } from 'antd';
import type { ComponentProps } from 'react';

export default function PasswordInput(
    props: ComponentProps<typeof Input.Password>,
) {
    return <Input.Password {...props} />;
}
