import { router } from '@inertiajs/react';
import { App } from 'antd';
import { useEffect } from 'react';
import type { FlashToast } from '@/types/ui';

export function useFlashToast(): void {
    const { message } = App.useApp();

    useEffect(() => {
        return router.on('flash', (event) => {
            const flash = (event as CustomEvent).detail?.flash;
            const data = flash?.toast as FlashToast | undefined;

            if (!data) {
                return;
            }

            void message[data.type](data.message);
        });
    }, [message]);
}
