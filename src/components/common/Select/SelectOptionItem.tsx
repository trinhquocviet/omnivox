import React, { memo, useCallback } from 'react';
import { clsx } from 'clsx';
import { Check } from 'lucide-react';
import type { SelectOption as SelectOptionType } from './types';
import { SelectIcon } from './SelectIcon';

export interface SelectOptionItemProps {
  option: SelectOptionType;
  isSelected: boolean;
  isHighlighted: boolean;
  onSelect: (value: unknown) => void;
  onMouseEnter: () => void;
  id: string;
  multiple: boolean;
  renderOption?: ((option: SelectOptionType, isSelected: boolean) => React.ReactNode) | undefined;
}

export const SelectOptionItem = memo(function SelectOptionItem({
  option,
  isSelected,
  isHighlighted,
  onSelect,
  onMouseEnter,
  id,
  multiple,
  renderOption,
}: SelectOptionItemProps) {
  const isChecked = !multiple && isSelected;

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!option.disabled) {
        onSelect(option.value);
      }
    },
    [onSelect, option.value, option.disabled]
  );



  return (
    <li
      id={id}
      role="option"
      aria-selected={isSelected}
      aria-disabled={option.disabled}
      className={clsx(
        'relative px-3 py-2 text-xs transition-colors duration-100 rounded-lg select-none',
        {
          'opacity-40 cursor-not-allowed': option.disabled,
          'cursor-pointer': !option.disabled,
          'bg-primary/10 text-primary': !option.disabled && isHighlighted,
          'hover:bg-base-200': !option.disabled && !isHighlighted,
          'bg-primary/5': !option.disabled && isSelected && !isHighlighted
        }
      )}
      onClick={handleClick}
      onMouseEnter={onMouseEnter}
    >
      { renderOption && (renderOption(option, isSelected)) }

      { !renderOption && (
        <>
          {multiple && (
            <span className={clsx(
              'w-4 h-4 rounded border-2 inline-grid place-items-center transition-colors align-middle mr-2',
              {
                'bg-primary border-primary': isSelected,
                'border-base-300': !isSelected,
              }
            )}>
              {isSelected && (
                <Check className="w-3 h-3 text-primary-content" />
              )}
            </span>
          )}
          <SelectIcon icon={option.icon} />
          <span className="inline-block align-middle truncate max-w-full">{option.label}</span>
          {isChecked && (<Check className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />)}
        </>
      )}
    </li>
  );
});
