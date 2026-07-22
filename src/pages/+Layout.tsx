import React, { useEffect, useState } from 'react';
import clsx from 'clsx';
import { Toaster } from '@/pages/_components/Toaster';
import { useAppStatus } from '@/hooks/useAppStatus';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GlobalActivityStatus } from '@/pages/_components/GlobalActivityStatus';
import { MacOSTitleBar } from '@/pages/_components/MacOSTitleBar';
import { isMacOS } from '@/utils/platform';
import { SetupGuard } from '@/pages/_components/SetupGuard';

import '../styles/global.css';

const MACOS_CLASSES: string = 'h-[26px] [@media(-webkit-min-device-pixel-ratio:2)]:h-[32px]';
const MACOS_PT_CLASSES: string = 'pt-[26px] [@media(-webkit-min-device-pixel-ratio:2)]:pt-[32px]';

export default function Layout({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    isMacOS().then(setIsMac);
    useAppStatus.getState().connect();
    return () => {
      useAppStatus.getState().disconnect();
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <MacOSTitleBar isMac={isMac} className={MACOS_CLASSES}>
        <GlobalActivityStatus />
      </MacOSTitleBar>
      <div className={clsx(
        'flex h-screen w-screen font-sans bg-background text-on-background',
        { [MACOS_PT_CLASSES]: isMac }
      )}>
        <SetupGuard>
          {children}
        </SetupGuard>
      </div>
      <Toaster />
    </QueryClientProvider>
  );
}
