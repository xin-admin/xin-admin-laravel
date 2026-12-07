<?php

namespace App\Http\Controllers\Admin\Concerns;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

trait AppliesTableQuery
{
    /**
     * Apply filter, searchField, keywordSearch, and sorter parameters to an Eloquent query.
     *
     * @template TModel of Model
     *
     * @param  Builder<TModel>  $query
     * @param  array<string, string>  $searchFields
     * @param  list<string>  $quickSearchFields
     * @return Builder<TModel>
     */
    protected function applyTableQuery(
        Request $request,
        Builder $query,
        array $searchFields = [],
        array $quickSearchFields = [],
    ): Builder {
        $params = $request->all();

        // 1. Multi-value filter (JSON or array)
        if (! empty($params['filter'])) {
            $filters = is_string($params['filter'])
                ? json_decode($params['filter'], true)
                : $params['filter'];

            if (is_array($filters)) {
                foreach ($filters as $column => $values) {
                    if (! is_string($column) || ! is_array($values) || $values === []) {
                        continue;
                    }

                    $query->whereIn($column, $values);
                }
            }
        }

        // 2. Explicit field searches
        foreach ($searchFields as $field => $operator) {
            if (! array_key_exists($field, $params) || $params[$field] === null || $params[$field] === '') {
                continue;
            }

            $value = $params[$field];

            match ($operator) {
                '=', '>', '<>', '<', '>=', '<=' => $query->where($field, $operator, $value),
                'like' => $query->where($field, 'like', '%'.$this->escapeLike((string) $value).'%'),
                'afterLike' => $query->where($field, 'like', $this->escapeLike((string) $value).'%'),
                'beforeLike' => $query->where($field, 'like', '%'.$this->escapeLike((string) $value)),
                'date' => $query->whereDate($field, (string) $value),
                'betweenDate' => is_array($value) && count($value) === 2
                    ? $query->whereDate($field, '>=', (string) $value[0])->whereDate($field, '<=', (string) $value[1])
                    : null,
                default => null,
            };
        }

        // 3. Quick keyword search across multiple columns
        if (! empty($params['keywordSearch']) && $quickSearchFields !== []) {
            $keyword = '%'.$this->escapeLike((string) $params['keywordSearch']).'%';
            $query->whereAny($quickSearchFields, 'like', $keyword);
        }

        // 4. Sorter (JSON or array: { column: 'ascend'|'descend' })
        if (! empty($params['sorter'])) {
            $sorter = is_string($params['sorter'])
                ? json_decode($params['sorter'], true)
                : $params['sorter'];

            if (is_array($sorter) && $sorter !== []) {
                $column = (string) array_key_first($sorter);
                $direction = $sorter[$column] === 'ascend' ? 'asc' : 'desc';
                $query->orderBy($column, $direction);
            }
        }

        return $query;
    }

    /**
     * Paginate an Eloquent query into the standard admin table response shape.
     *
     * @template TModel of Model
     *
     * @param  Builder<TModel>  $query
     */
    protected function paginateTable(Request $request, Builder $query, int $defaultPageSize = 15): JsonResponse
    {
        $pageSize = max(1, min(100, (int) $request->integer('pageSize', $defaultPageSize)));
        $paginator = $query->paginate($pageSize);

        return response()->json([
            'data' => array_values($paginator->items()),
            'total' => $paginator->total(),
            'pageSize' => $paginator->perPage(),
            'current' => $paginator->currentPage(),
        ]);
    }

    protected function escapeLike(string $value): string
    {
        return addcslashes($value, '\\%_');
    }
}
