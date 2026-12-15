<?php

namespace App\Enums;

enum SiteConfigType: string
{
    case Input = 'Input';
    case TextArea = 'TextArea';
    case InputNumber = 'InputNumber';
    case Switch = 'Switch';
    case Radio = 'Radio';
    case Checkbox = 'Checkbox';
    case Image = 'Image';

    public function castValue(mixed $value): mixed
    {
        if ($value === null) {
            return null;
        }

        return match ($this) {
            self::InputNumber => $this->castNumber($value),
            self::Switch => $this->castBoolean($value),
            self::Checkbox => $this->castArray($value),
            default => $value,
        };
    }

    private function castNumber(mixed $value): int|float|null
    {
        if (is_int($value) || is_float($value)) {
            return $value;
        }

        if (is_string($value) && is_numeric($value)) {
            return str_contains($value, '.') ? (float) $value : (int) $value;
        }

        return null;
    }

    private function castBoolean(mixed $value): bool
    {
        if (is_bool($value)) {
            return $value;
        }

        if (is_int($value)) {
            return $value !== 0;
        }

        if (is_string($value)) {
            $normalized = strtolower(trim($value));

            if (in_array($normalized, ['1', 'true', 'on', 'yes', 'y'], true)) {
                return true;
            }

            if (in_array($normalized, ['0', 'false', 'off', 'no', 'n', ''], true)) {
                return false;
            }
        }

        return (bool) $value;
    }

    /**
     * @return array<int|string, mixed>
     */
    private function castArray(mixed $value): array
    {
        if (is_array($value)) {
            return $value;
        }

        if (is_string($value)) {
            $trimmed = trim($value);

            if ($trimmed === '') {
                return [];
            }

            $decoded = json_decode($trimmed, true);

            if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                return $decoded;
            }

            if (str_contains($trimmed, ',') || str_contains($trimmed, '，')) {
                $parts = preg_split('/[,，]/u', $trimmed) ?: [];

                return array_values(array_filter(array_map('trim', $parts), static fn (string $item): bool => $item !== ''));
            }

            return [$trimmed];
        }

        return [];
    }
}
