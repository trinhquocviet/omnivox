import React, { Suspense, lazy } from 'react';
import { usePageContext } from 'vike-react/usePageContext';
import { useGenerationQueueEvents } from '@/hooks/useGenerationQueue';
import { Sidebar } from '@pagesApp/_components/Sidebar';
import { PageHeader } from '@pagesApp/_components/PageHeader';

const GlobalAudioPlayer = lazy(() => import('@/components/GlobalAudioPlayer').then(m => ({ default: m.GlobalAudioPlayer })));

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pageContext = usePageContext();
  const urlPathname = pageContext.urlPathname;

  useGenerationQueueEvents();

  return (
    <div className="flex w-full h-full overflow-hidden bg-background relative">
      <Sidebar urlPathname={urlPathname} />

      <div className="flex-1 flex flex-col min-w-0 bg-transparent z-0 relative">
        <main className="flex-1 overflow-y-auto p-4">
          <PageHeader />
          {children}
        </main>
        <Suspense fallback={null}>
          <GlobalAudioPlayer />
        </Suspense>
      </div>
    </div>
  );
}
