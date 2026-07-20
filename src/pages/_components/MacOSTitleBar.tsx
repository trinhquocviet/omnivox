import clsx from 'clsx';
import React from 'react';

export function MacOSTitleBar({ isMac = false, className = '', children }: { isMac: boolean, className?: string, children?: React.ReactNode }) {
  if (!isMac) return <>{children}</>;

  return (
    <div
      className={clsx(
        "absolute top-0 left-0 right-0 z-[9999] select-none",
        className,
      )}>
      {/* Background layer strictly for dragging */}
      <div data-tauri-drag-region="true" className="absolute inset-0" />
      
      {/* Content layer that won't intercept dragging unexpectedly but allows children to be interactive */}
      <div className="absolute inset-0 flex items-center justify-end pointer-events-none px-4">
        <div className="pointer-events-auto flex items-center gap-2">
          {children}
        </div>
      </div>
    </div>
  );
}
