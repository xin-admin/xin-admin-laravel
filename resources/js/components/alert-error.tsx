import { Alert } from 'antd';

export default function AlertError({
    errors,
    title,
}: {
    errors: string[];
    title?: string;
}) {
    return (
        <Alert
            type="error"
            showIcon
            message={title || '出错了'}
            description={
                <ul className="list-inside list-disc">
                    {Array.from(new Set(errors)).map((error, index) => (
                        <li key={index}>{error}</li>
                    ))}
                </ul>
            }
        />
    );
}
