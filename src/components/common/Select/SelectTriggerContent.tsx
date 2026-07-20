import { memo } from 'react';
import { SelectBadge } from './SelectBadge';
import { SelectIcon } from './SelectIcon';
import type { SelectOption as SelectOptionType } from './types';

export interface SelectTriggerContentProps {
  multiple: boolean;
  selectedOptions: SelectOptionType[];
  deselect: (value: unknown) => void;
  size: 'xs' | 'sm' | 'md' | 'lg';
  placeholder?: string;
}

export const SelectTriggerContent = memo(function SelectTriggerContent({
  multiple,
  selectedOptions,
  deselect,
  size,
  placeholder = 'Select...',
}: SelectTriggerContentProps) {
  if (multiple && selectedOptions.length > 0) {
    return (
      <div className="w-full">
        {selectedOptions.map((opt) => (
          <div key={String(opt.value)} className="inline-block align-middle mr-1 mb-1">
            <SelectBadge
              option={opt}
              onRemove={deselect}
              size={size}
            />
          </div>
        ))}
      </div>
    );
  }

  if (!multiple && selectedOptions.length === 1) {
    const selected = selectedOptions[0];
    if (!selected) return <span className="inline-block align-middle text-base-content/40 truncate w-full">{placeholder}</span>;
    return (
      <span className="inline-block align-middle w-full">
        <SelectIcon icon={selected.icon} />
        <span className="inline-block align-middle truncate w-full">{selected.label}</span>
      </span>
    );
  }

  return (
    <span className="inline-block align-middle text-base-content/40 truncate w-full">{placeholder}</span>
  );
});
