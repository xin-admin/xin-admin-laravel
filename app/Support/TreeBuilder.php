<?php

namespace App\Support;

class TreeBuilder
{
    /**
     * Build a nested tree structure from a flat list of associative arrays.
     *
     * @param  array<int, array<string, mixed>>  $items
     * @return list<array<string, mixed>>
     */
    public static function build(
        array $items,
        int|string $parentId = 0,
        string $idKey = 'id',
        string $parentKey = 'parent_id',
        string $childrenKey = 'children',
    ): array {
        $tree = [];

        foreach ($items as $item) {
            if (($item[$parentKey] ?? 0) != $parentId) {
                continue;
            }

            $children = self::build($items, $item[$idKey], $idKey, $parentKey, $childrenKey);

            if ($children !== []) {
                $item[$childrenKey] = $children;
            }

            $tree[] = $item;
        }

        return $tree;
    }
}
