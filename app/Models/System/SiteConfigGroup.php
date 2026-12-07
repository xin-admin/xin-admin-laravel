<?php

namespace App\Models\System;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * 站点配置分组表
 *
 * @property int $id
 * @property string $title
 * @property string $key
 * @property string|null $remark
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Collection<int, SiteConfigItem> $configs
 */
#[Fillable(['title', 'key', 'remark'])]
class SiteConfigGroup extends Model
{
    protected $table = 'sys_site_config_group';

    /**
     * 分组下的配置项
     *
     * @return HasMany<SiteConfigItem, $this>
     */
    public function configs(): HasMany
    {
        return $this->hasMany(SiteConfigItem::class, 'group_id');
    }
}
