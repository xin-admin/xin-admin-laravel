import { Form, Head, router, usePage } from '@inertiajs/react';
import {
    Alert,
    Button,
    Divider,
    Flex,
    Form as AntdForm,
    Input,
    Typography,
} from 'antd';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import DeleteUser from '@/components/delete-user';
import Heading from '@/components/heading';
import { edit } from '@/routes/profile';
import { send } from '@/routes/verification';
import type { Auth } from '@/types';

type PageProps = {
    auth: Auth;
};

export default function Profile({
    mustVerifyEmail,
    status,
}: {
    mustVerifyEmail: boolean;
    status?: string;
}) {
    const { auth } = usePage<PageProps>().props;

    return (
        <>
            <Head title="个人资料" />

            <h1 className="sr-only">个人资料设置</h1>

            <Flex vertical gap={24}>
                <Flex vertical gap={16}>
                    <Heading
                        variant="small"
                        title="个人资料"
                        description="更新您的姓名和邮箱地址"
                    />

                    <Form
                        {...ProfileController.update.form()}
                        options={{
                            preserveScroll: true,
                        }}
                    >
                        {({ processing, errors }) => (
                            <Flex vertical gap={16} style={{ maxWidth: 480 }}>
                                <AntdForm.Item
                                    layout="vertical"
                                    label="姓名"
                                    htmlFor="name"
                                    required
                                    validateStatus={
                                        errors.name ? 'error' : undefined
                                    }
                                    help={errors.name}
                                    style={{ marginBottom: 0 }}
                                >
                                    <Input
                                        id="name"
                                        defaultValue={auth.user.name}
                                        name="name"
                                        required
                                        autoComplete="name"
                                        placeholder="请输入姓名"
                                    />
                                </AntdForm.Item>

                                <AntdForm.Item
                                    layout="vertical"
                                    label="邮箱"
                                    htmlFor="email"
                                    required
                                    validateStatus={
                                        errors.email ? 'error' : undefined
                                    }
                                    help={errors.email}
                                    style={{ marginBottom: 0 }}
                                >
                                    <Input
                                        id="email"
                                        type="email"
                                        defaultValue={auth.user.email}
                                        name="email"
                                        required
                                        autoComplete="username"
                                        placeholder="邮箱地址"
                                    />
                                </AntdForm.Item>

                                {mustVerifyEmail &&
                                    auth.user.email_verified_at === null && (
                                        <Alert
                                            type="warning"
                                            showIcon
                                            title="您的邮箱尚未验证。"
                                            description={
                                                <Typography.Text type="secondary">
                                                    <Button
                                                        type="link"
                                                        size="small"
                                                        style={{ padding: 0 }}
                                                        onClick={() =>
                                                            router.post(
                                                                send().url,
                                                                {},
                                                                {
                                                                    preserveScroll: true,
                                                                },
                                                            )
                                                        }
                                                    >
                                                        点击重新发送验证邮件。
                                                    </Button>
                                                </Typography.Text>
                                            }
                                        />
                                    )}

                                {status === 'verification-link-sent' && (
                                    <Alert
                                        type="success"
                                        showIcon
                                        title="新的验证链接已发送到您的邮箱。"
                                    />
                                )}

                                <div>
                                    <Button
                                        type="primary"
                                        htmlType="submit"
                                        loading={processing}
                                        data-test="update-profile-button"
                                    >
                                        保存
                                    </Button>
                                </div>
                            </Flex>
                        )}
                    </Form>
                </Flex>

                <Divider style={{ margin: 0 }} />

                <DeleteUser />
            </Flex>
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: '个人资料',
            href: edit(),
        },
    ],
};
