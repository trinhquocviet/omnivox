import React from 'react';
import { usePageContext } from 'vike-react/usePageContext';
import { Sidebar } from '../components/Sidebar';
import { GlobalAudioPlayer } from '../components/GlobalAudioPlayer';
import { AudioPlayerProvider } from '../contexts/AudioPlayerContext';
import '../styles/global.css';

export default function Layout({ children }: { children: React.ReactNode }) {
  const pageContext = usePageContext();
  const urlPathname = pageContext.urlPathname;
  return (
    <AudioPlayerProvider>
      <div className="flex h-screen w-screen p-0 font-[system-ui,sans-serif] bg-base-300">
        <div className="flex w-full h-full overflow-hidden border border-base-300 bg-base-100 relative">
          {/* Floating Sidebar */}
          <Sidebar urlPathname={urlPathname} />

          {/* Main Content Area */}
          <div className="flex-1 flex flex-col min-w-0 bg-base-100 z-0 relative">
            <main className="flex-1 overflow-y-auto px-10 py-10 pb-24">
              {children}
            </main>
            
            {/* Global Audio Player */}
            <GlobalAudioPlayer />
          </div>
        </div>
      </div>
    </AudioPlayerProvider>
  );
}
