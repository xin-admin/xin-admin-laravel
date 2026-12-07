<?php

namespace App\Enums;

enum FileType: int
{
    case Image = 10;
    case Audio = 20;
    case Video = 30;
    case Zip = 40;
    case Document = 50;
    case Annex = 99;

    public function label(): string
    {
        return match ($this) {
            self::Image => '图片',
            self::Audio => '音频',
            self::Video => '视频',
            self::Zip => '压缩包',
            self::Document => '文档',
            self::Annex => '附件',
        };
    }

    public function previewPath(): string
    {
        return match ($this) {
            self::Image => 'static/image.svg',
            self::Audio => 'static/audio.svg',
            self::Video => 'static/video.svg',
            self::Zip => 'static/zip.svg',
            self::Document => 'static/document.svg',
            self::Annex => 'static/annex.svg',
        };
    }

    /**
     * @return list<string>
     */
    public function extensions(): array
    {
        return match ($this) {
            self::Image => ['jpg', 'jpeg', 'png', 'bmp', 'gif', 'avif', 'webp', 'svg', 'ico'],
            self::Audio => ['mp3', 'wma', 'wav', 'ape', 'flac', 'ogg', 'aac'],
            self::Video => ['mp4', 'mov', 'wmv', 'flv', 'avl', 'webm', 'mkv'],
            self::Document => ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'md', 'csv'],
            self::Zip => ['zip', 'rar', '7z', 'tar', 'gz'],
            self::Annex => ['*'],
        };
    }

    public static function guessFromExtension(string $extension): self
    {
        $ext = strtolower($extension);

        foreach (self::cases() as $case) {
            if ($case === self::Annex) {
                continue;
            }

            if (in_array($ext, $case->extensions(), true)) {
                return $case;
            }
        }

        return self::Annex;
    }
}
