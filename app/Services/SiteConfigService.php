<?php

namespace App\Services;

use App\Models\System\SiteConfigGroup;
use App\Models\System\SiteConfigItem;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class SiteConfigService
{
    public const string CACHE_KEY = 'site_config';

    public const int CACHE_TTL = 60 * 60 * 24 * 30;

    /**
     * Request-level memoized config array.
     *
     * @var array<string, array<string, mixed>>|null
     */
    private static ?array $memoized = null;

    /**
     * 刷新站点配置缓存
     */
    public static function refresh(): bool
    {
        $groups = SiteConfigGroup::query()
            ->with('configs')
            ->get();

        $config = [];

        foreach ($groups as $group) {
            $items = [];

            foreach ($group->configs as $item) {
                $items[$item->key] = $item->values;
            }

            $config[$group->key] = $items;
        }

        self::$memoized = $config;

        return Cache::put(self::CACHE_KEY, $config, self::CACHE_TTL);
    }

    /**
     * 清除进程内记忆缓存（便于测试或手动刷新）
     */
    public static function flushMemoized(): void
    {
        self::$memoized = null;
    }

    /**
     * 获取站点配置（支持 null / 'group' / 'group.key'）
     */
    public static function get(?string $name = null, mixed $default = null): mixed
    {
        if (self::$memoized === null) {
            $cached = Cache::get(self::CACHE_KEY);

            if (! is_array($cached) || $cached === []) {
                self::refresh();
            } else {
                self::$memoized = $cached;
            }
        }

        $config = self::$memoized ?? [];

        if ($name === null || $name === '') {
            return $config;
        }

        if (str_contains($name, '.')) {
            [$groupKey, $itemKey] = explode('.', $name, 2);

            return $config[$groupKey][$itemKey] ?? $default;
        }

        return $config[$name] ?? $default;
    }

    /**
     * 获取规范化的网站基础设置（web 分组），用于全局页面与模板渲染
     *
     * @return array{
     *     title: string,
     *     logo: string,
     *     subtitle: string,
     *     describe: string
     * }&array<string, mixed>
     */
    public static function webConfig(): array
    {
        $fallbackTitle = trim((string) config('app.name', 'XinAdmin'));

        if ($fallbackTitle === '') {
            $fallbackTitle = 'XinAdmin';
        }

        $defaults = [
            'title' => $fallbackTitle,
            'logo' => '',
            'subtitle' => '',
            'describe' => '',
        ];

        try {
            $raw = self::get('web', []);
        } catch (\Throwable) {
            return $defaults;
        }

        if (! is_array($raw)) {
            return $defaults;
        }

        $title = is_scalar($raw['title'] ?? null) ? trim((string) $raw['title']) : '';
        $logo = is_scalar($raw['logo'] ?? null) ? trim((string) $raw['logo']) : '';
        $subtitle = is_scalar($raw['subtitle'] ?? null) ? trim((string) $raw['subtitle']) : '';
        $describe = is_scalar($raw['describe'] ?? null) ? trim((string) $raw['describe']) : '';

        return [
            ...$raw,
            'title' => $title !== '' ? $title : $fallbackTitle,
            'logo' => $logo,
            'subtitle' => $subtitle,
            'describe' => $describe,
        ];
    }

    /**
     * 批量保存站点配置项
     *
     * @param  list<array{id: int, value: mixed}>  $configs
     * @return array{success: bool, errors: list<string>}
     */
    public static function batchSave(array $configs): array
    {
        $ids = array_values(array_unique(array_map(static fn (array $item): int => (int) $item['id'], $configs)));
        $existing = SiteConfigItem::query()->whereIn('id', $ids)->get()->keyBy('id');
        $errors = [];

        foreach ($configs as $item) {
            $id = (int) $item['id'];

            if (! $existing->has($id)) {
                $errors[] = "配置项 #{$id} 不存在";
            }
        }

        if ($errors !== []) {
            return ['success' => false, 'errors' => $errors];
        }

        DB::transaction(function () use ($configs, $existing): void {
            foreach ($configs as $item) {
                /** @var SiteConfigItem $model */
                $model = $existing->get((int) $item['id']);
                $rawValue = $item['value'] ?? '';

                if (is_array($rawValue) || is_object($rawValue)) {
                    $storedValue = json_encode($rawValue, JSON_UNESCAPED_UNICODE) ?: '';
                } elseif (is_bool($rawValue)) {
                    $storedValue = $rawValue ? '1' : '0';
                } else {
                    $storedValue = (string) $rawValue;
                }

                $model->update(['values' => $storedValue]);
            }
        });

        self::refresh();

        return ['success' => true, 'errors' => []];
    }
}
