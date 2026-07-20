// components/AudioEditor/ClipEditToolbar.tsx
import { useEffect, useRef } from 'react';
import { Trash2, Scissors, Copy } from 'lucide-react';

interface ClipEditToolbarProps {
  onDelete: () => void;
  onSplit: () => void;
  onCopy: () => void;
  onClose: () => void;
  position: { x: number; y: number };
}

export function ClipEditToolbar({ onDelete, onSplit, onCopy, onClose, position }: ClipEditToolbarProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="absolute z-50 flex items-center gap-0.5 bg-base-100 border border-base-300 rounded-2xl shadow-lg p-1"
      style={{
        left: Math.max(4, position.x - 45),
        top: position.y + 8,
      }}
      role="toolbar"
      aria-label="Clip actions"
    >
      <button
        className="btn btn-xs btn-ghost btn-circle text-error hover:bg-error/10"
        onClick={() => { onDelete(); onClose(); }}
        aria-label="Delete clip"
        title="Delete"
      >
        <Trash2 size={12} />
      </button>

      <button
        className="btn btn-xs btn-ghost btn-circle"
        onClick={() => { onSplit(); onClose(); }}
        aria-label="Split clip"
        title="Split at cursor"
      >
        <Scissors size={12} />
      </button>

      <button
        className="btn btn-xs btn-ghost btn-circle"
        onClick={() => { onCopy(); onClose(); }}
        aria-label="Copy clip"
        title="Copy"
      >
        <Copy size={12} />
      </button>

      {/* Pointer arrow pointing UP */}
      <div
        className="absolute left-1/2 -translate-x-1/2 -top-1.5 w-3 h-1.5 overflow-hidden"
      >
        <div className="w-3 h-3 bg-base-100 border-l border-t border-base-300 rotate-45 translate-y-1.5 mx-auto" />
      </div>
    </div>
  );
}
