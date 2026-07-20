import { useEffect, useRef } from 'react';
import { listen } from '@tauri-apps/api/event';
import { TaskEventPayload } from '@/types/events';

export function useTauriEvent<T>(
  eventName: string,
  handler: (payload: T) => void
) {
  const handlerRef = useRef(handler);

  // Keep handler reference up to date without triggering re-subscribes
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    const unlistenPromise = listen<T>(eventName, (event) => {
      handlerRef.current(event.payload);
    }).catch((err) => {
      console.error(`Failed to setup listener for event: ${eventName}`, err);
      return null;
    });

    return () => {
      unlistenPromise.then((unlisten) => {
        if (unlisten) {
          unlisten();
        }
      });
    };
  }, [eventName]);
}
