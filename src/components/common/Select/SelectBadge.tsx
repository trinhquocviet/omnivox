import React, { memo, useCallback } from 'react';
import { X } from 'lucide-react';
import { clsx } from 'clsx';
import type { SelectOption as SelectOptionType } from './types';

const BADGE_SIZE_CLASS = {
  xs: 'badge-xs',
  sm: 'badge-sm',
  md: 'badge-sm',
  lg: 'badge-md',
} as const;

export interface SelectBadgeProps {
  option: SelectOptionType;
  onRemove: (value: unknown) => void;
  size: 'xs' | 'sm' | 'md' | 'lg';
}

export const SelectBadge = memo(function SelectBadge({ option, onRemove, size }: SelectBadgeProps) {
  const handleRemove = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onRemove(option.value);
    },
    [onRemove, option.value]
  );

  return (
    <span className={clsx('badge badge-primary gap-1', BADGE_SIZE_CLASS[size])}>
      {option.label}
      <button
        type="button"
        className="cursor-pointer opacity-70 hover:opacity-100 transition-opacity"
        onClick={handleRemove}
        aria-label={`Remove ${option.label}`}
      >
        <X size={10} />
      </button>
    </span>
  );
});
