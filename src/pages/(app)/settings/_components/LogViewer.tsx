import { useEffect, useRef, useState } from 'react';
import { useTauriEvent } from '@/hooks/useTauriEvent';
import { rpc } from '@/lib/rpc';
import { tauriCommands, tauriEvents } from '@/config/tauri';

export const LogViewer = () => {
  const [logs, setLogs] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const endOfLogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setError(null);

    // Load initial logs
    rpc(tauriCommands.getInitialLogs)
      .then((data) => {
        if (isMounted) {
          setLogs(prev => prev ? data + '\n' + prev : data);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err instanceof Error ? err : new Error(String(err)));
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useTauriEvent<string>(tauriEvents.logEmitted, (payload) => {
    setLogs((prev) => {
      const newLogs = prev + payload + '\n';
      // Limit logs to the last 50000 characters for performance
      return newLogs.length > 50000 ? newLogs.slice(-50000) : newLogs;
    });
  });

  useEffect(() => {
    // Auto-scroll
    endOfLogRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="card card-border bg-base-100 w-full mb-6 mt-6">
      <div className="card-body p-4">
        <div className="flex justify-between items-center mb-2">
          <h2 className="card-title text-base font-semibold">Application Logs (Errors & Warnings)</h2>
        </div>
        
        {error ? (
          <div className="p-4 rounded-lg bg-error/10 text-error text-sm mb-2 border border-error/20 flex flex-col gap-2">
            <div className="flex items-center gap-2 font-bold">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              Failed to load initial logs
            </div>
            <p className="opacity-80">{error.message}</p>
          </div>
        ) : null}

        <div className="bg-gray-900 text-gray-400 p-4 rounded-lg shadow-lg font-mono text-sm h-64 overflow-y-auto">
          {isLoading && !logs ? (
            <div className="flex justify-center items-center h-full">
              <span className="loading loading-spinner loading-md opacity-50"></span>
            </div>
          ) : logs ? (
            <pre><code>{logs}</code></pre>
          ) : (
            <pre><code>No logs available.</code></pre>
          )}
          <div ref={endOfLogRef} />
        </div>
      </div>
    </div>
  );
};
