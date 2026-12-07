import React from 'react';
import {
    FileUploader,
    type FileUploaderProps,
} from '@/components/admin/file-uploader';

export type ImageUploaderProps = Omit<
    FileUploaderProps,
    'variant' | 'avatarUrl' | 'avatarSize'
>;

export const ImageUploader: React.FC<ImageUploaderProps> = ({
    maxSize = 5,
    uploadText = '上传图片',
    accept = 'image/*',
    ...rest
}) => (
    <FileUploader
        variant="picture-card"
        accept={accept}
        maxSize={maxSize}
        uploadText={uploadText}
        {...rest}
    />
);

export default ImageUploader;
