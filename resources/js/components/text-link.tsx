import { Link } from '@inertiajs/react';
import { Button, Typography } from 'antd';
import type { ComponentPropsWithRef } from 'react';

type Props = ComponentPropsWithRef<typeof Link>;
type ActionProps = Omit<ComponentPropsWithRef<typeof Button>, 'type'> & {
    type?: ComponentPropsWithRef<typeof Button>['htmlType'];
};

function TextLinkAction({
    href: _href,
    type = 'button',
    ...props
}: ActionProps) {
    // Inertia passes href to custom renderers; omit it so Ant Design renders a button.
    return <Button {...props} type="link" htmlType={type} />;
}

export default function TextLink({ as, href, method, ...props }: Props) {
    const requestMethod =
        typeof href === 'object' ? href.method : (method ?? 'get');
    const component =
        as ??
        (requestMethod.toLowerCase() === 'get'
            ? Typography.Link
            : TextLinkAction);

    return <Link {...props} as={component} href={href} method={method} />;
}
