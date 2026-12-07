import { App, type TableProps } from 'antd';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PaginatedResponse } from '@/types';
import type { QueryParams } from '@/wayfinder';

export type TableDensity = 'large' | 'middle' | 'small';

export type AdminTableBaseQuery = {
    page: number;
    pageSize: number;
    keywordSearch?: string;
    filter?: string;
    sorter?: string;
};

export interface UseAdminTableOptions<
    T,
    TParams extends QueryParams = QueryParams,
> {
    request: (
        params: AdminTableBaseQuery & Partial<TParams>,
    ) => Promise<PaginatedResponse<T>>;
    initialParams?: Partial<TParams>;
    defaultPageSize?: number;
    defaultDensity?: TableDensity;
    defaultBordered?: boolean;
    immediate?: boolean;
}

export function useAdminTable<
    T extends Record<string, unknown>,
    TParams extends QueryParams = QueryParams,
>(options: UseAdminTableOptions<T, TParams>) {
    const {
        request,
        initialParams = {} as Partial<TParams>,
        defaultPageSize = 15,
        defaultDensity = 'middle',
        defaultBordered = false,
        immediate = true,
    } = options;

    const { message } = App.useApp();
    const requestRef = useRef(request);
    requestRef.current = request;

    const initialParamsRef = useRef(initialParams);

    const [loading, setLoading] = useState(false);
    const [dataSource, setDataSource] = useState<T[]>([]);
    const [total, setTotal] = useState(0);
    const [current, setCurrent] = useState(1);
    const [pageSize, setPageSize] = useState(defaultPageSize);
    const [params, setParams] = useState<Partial<TParams>>(initialParams);
    const [keyword, setKeyword] = useState('');
    const [filterJson, setFilterJson] = useState<string | undefined>();
    const [sorterJson, setSorterJson] = useState<string | undefined>();
    const [density, setDensity] = useState<TableDensity>(defaultDensity);
    const [bordered, setBordered] = useState(defaultBordered);

    const fetchData = useCallback(
        async (overrides?: {
            page?: number;
            pageSize?: number;
            params?: Partial<TParams>;
            keyword?: string;
            filter?: string | undefined;
            sorter?: string | undefined;
        }) => {
            const nextPage = overrides?.page ?? current;
            const nextSize = overrides?.pageSize ?? pageSize;
            const nextParams = overrides?.params ?? params;
            const nextKeyword =
                overrides && 'keyword' in overrides
                    ? (overrides.keyword ?? '')
                    : keyword;
            const nextFilter =
                overrides && 'filter' in overrides
                    ? overrides.filter
                    : filterJson;
            const nextSorter =
                overrides && 'sorter' in overrides
                    ? overrides.sorter
                    : sorterJson;

            const query: AdminTableBaseQuery & Partial<TParams> = {
                ...nextParams,
                page: nextPage,
                pageSize: nextSize,
            };

            if (nextKeyword.trim() !== '') {
                query.keywordSearch = nextKeyword.trim();
            }

            if (nextFilter) {
                query.filter = nextFilter;
            }

            if (nextSorter) {
                query.sorter = nextSorter;
            }

            setLoading(true);
            try {
                const res = await requestRef.current(query);
                setDataSource(res.data);
                setTotal(res.total);
                setCurrent(res.current);
                setPageSize(res.pageSize);
            } catch (error) {
                message.error(
                    error instanceof Error ? error.message : '加载列表数据失败',
                );
            } finally {
                setLoading(false);
            }
        },
        [current, pageSize, params, keyword, filterJson, sorterJson, message],
    );

    useEffect(() => {
        if (immediate) {
            void fetchData({ page: 1 });
        }
    }, [immediate]);

    const reload = useCallback(async () => {
        await fetchData();
    }, [fetchData]);

    const search = useCallback(
        async (nextParams?: Partial<TParams>, nextKeyword?: string) => {
            const mergedParams =
                nextParams !== undefined
                    ? { ...params, ...nextParams }
                    : params;
            const resolvedKeyword =
                nextKeyword !== undefined ? nextKeyword : keyword;

            setParams(mergedParams);
            setKeyword(resolvedKeyword);

            await fetchData({
                page: 1,
                params: mergedParams,
                keyword: resolvedKeyword,
            });
        },
        [params, keyword, fetchData],
    );

    const searchByKeyword = useCallback(
        async (value: string) => {
            setKeyword(value);
            await fetchData({ page: 1, keyword: value });
        },
        [fetchData],
    );

    const reset = useCallback(async () => {
        const defaults = initialParamsRef.current;
        setParams(defaults);
        setKeyword('');
        setFilterJson(undefined);
        setSorterJson(undefined);
        await fetchData({
            page: 1,
            pageSize: defaultPageSize,
            params: defaults,
            keyword: '',
            filter: undefined,
            sorter: undefined,
        });
    }, [defaultPageSize, fetchData]);

    const handleTableChange = useCallback<
        NonNullable<TableProps<T>['onChange']>
    >(
        (newPagination, filters, sorter) => {
            const nextPage = newPagination.current ?? 1;
            const nextSize = newPagination.pageSize ?? pageSize;

            const activeFilters: Record<string, unknown[]> = {};
            for (const [key, values] of Object.entries(filters)) {
                if (Array.isArray(values) && values.length > 0) {
                    activeFilters[key] = values;
                }
            }
            const nextFilter =
                Object.keys(activeFilters).length > 0
                    ? JSON.stringify(activeFilters)
                    : undefined;

            let nextSorter: string | undefined;
            if (
                !Array.isArray(sorter) &&
                sorter.field &&
                (sorter.order === 'ascend' || sorter.order === 'descend')
            ) {
                nextSorter = JSON.stringify({
                    [String(sorter.field)]: sorter.order,
                });
            }

            setFilterJson(nextFilter);
            setSorterJson(nextSorter);

            void fetchData({
                page: nextPage,
                pageSize: nextSize,
                filter: nextFilter,
                sorter: nextSorter,
            });
        },
        [pageSize, fetchData],
    );

    const pagination = useMemo<NonNullable<TableProps<T>['pagination']>>(
        () => ({
            current,
            pageSize,
            total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (t) => `共 ${t} 条`,
        }),
        [current, pageSize, total],
    );

    const tableProps = useMemo<
        Pick<
            TableProps<T>,
            | 'loading'
            | 'dataSource'
            | 'size'
            | 'bordered'
            | 'pagination'
            | 'onChange'
        >
    >(
        () => ({
            loading,
            dataSource,
            size: density,
            bordered,
            pagination,
            onChange: handleTableChange,
        }),
        [loading, dataSource, density, bordered, pagination, handleTableChange],
    );

    return {
        loading,
        dataSource,
        total,
        current,
        pageSize,
        params,
        setParams,
        keyword,
        setKeyword,
        density,
        setDensity,
        bordered,
        setBordered,
        pagination,
        tableProps,
        reload,
        search,
        searchByKeyword,
        reset,
        handleTableChange,
    };
}
