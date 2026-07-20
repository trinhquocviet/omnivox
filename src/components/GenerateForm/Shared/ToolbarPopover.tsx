import { useState } from 'react';
import { useClickAway } from '@uidotdev/usehooks';
import { clsx } from 'clsx';

export function ToolbarPopover({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ElementType;
  title: string;
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useClickAway<HTMLDivElement>(() => setIsOpen(false));

  return (
    <div ref={ref}>
      <button
        type="button"
        title={title}
        onClick={() => setIsOpen(prev => !prev)}
        className={clsx(
          'w-6 h-6 rounded-full flex items-center justify-center transition-colors',
          isOpen
            ? 'text-primary bg-primary/10'
            : 'text-base-content/25 hover:text-base-content/60 hover:bg-base-200'
        )}
      >
        <Icon className="w-3.5 h-3.5" />
      </button>

      <div
        // @ts-ignore
        inert={!isOpen ? true : undefined}
        className={clsx(
          'absolute top-full left-0 right-0 mt-2 z-50 bg-base-100 border border-base-200 rounded-lg shadow-lg p-1.5 transition-all duration-150 origin-top',
          isOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 -translate-y-1 pointer-events-none'
        )}
      >
        {children}
      </div>
    </div>
  );
}
