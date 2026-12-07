import { useCallback, useEffect, useState } from 'react';
import { all as fetchAllDicts } from '@/actions/App/Http/Controllers/Admin/DictController';
import { adminHttp } from '@/lib/admin-http';
import type { ApiResponse, DictItemRecord, DictRecord } from '@/types';

let cachedDicts: DictRecord[] | null = null;
let inflightPromise: Promise<DictRecord[]> | null = null;
const listeners = new Set<(dicts: DictRecord[]) => void>();

async function loadDictsFromServer(force = false): Promise<DictRecord[]> {
    if (!force && cachedDicts !== null) {
        return cachedDicts;
    }

    if (!force && inflightPromise !== null) {
        return inflightPromise;
    }

    inflightPromise = adminHttp
        .get<ApiResponse<DictRecord[]>>(fetchAllDicts.url())
        .then((res) => {
            const list = res.data ?? [];
            cachedDicts = list;
            for (const notify of listeners) {
                notify(list);
            }
            return list;
        })
        .finally(() => {
            inflightPromise = null;
        });

    return inflightPromise;
}

export function useDict() {
    const [dicts, setDicts] = useState<DictRecord[]>(() => cachedDicts ?? []);
    const [loading, setLoading] = useState<boolean>(cachedDicts === null);

    useEffect(() => {
        listeners.add(setDicts);

        if (cachedDicts === null) {
            setLoading(true);
            void loadDictsFromServer()
                .catch(() => {})
                .finally(() => setLoading(false));
        } else {
            setDicts(cachedDicts);
            setLoading(false);
        }

        return () => {
            listeners.delete(setDicts);
        };
    }, []);

    const refreshDicts = useCallback(async () => {
        setLoading(true);
        try {
            await loadDictsFromServer(true);
        } finally {
            setLoading(false);
        }
    }, []);

    const getDictItems = useCallback(
        (code: string): DictItemRecord[] => {
            const target = dicts.find((item) => item.code === code);
            return target?.dict_items ?? [];
        },
        [dicts],
    );

    const getDictItem = useCallback(
        (
            code: string,
            value?: string | number | null,
        ): DictItemRecord | undefined => {
            if (value === undefined || value === null) {
                return undefined;
            }
            const strVal = String(value);
            return getDictItems(code).find((item) => item.value === strVal);
        },
        [getDictItems],
    );

    const getDictOptions = useCallback(
        (code: string) =>
            getDictItems(code).map((item) => ({
                label: item.label,
                value: item.value,
                color: item.color,
            })),
        [getDictItems],
    );

    return {
        dicts,
        loading,
        refreshDicts,
        getDictItems,
        getDictItem,
        getDictOptions,
    };
}
