import React, { memo, useEffect, useRef } from 'react';
import clsx from 'clsx';
import type { SelectOption as SelectOptionType } from './types';
import { SelectOptionItem } from './SelectOptionItem';

export interface SelectDropdownProps {
  isOpen: boolean;
  filteredOptions: SelectOptionType[];
  highlightedIndex: number;
  isSelected: (value: unknown) => boolean;
  onSelect: (value: unknown) => void;
  onHighlight: (index: number) => void;
  instanceId: string;
  multiple: boolean;
  searchable: boolean;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  renderOption?: ((option: SelectOptionType, isSelected: boolean) => React.ReactNode) | undefined;
  interactionType: React.MutableRefObject<'mouse' | 'keyboard'>;
  className?: string | undefined;
}

export const SelectDropdown = memo(function SelectDropdown({
  isOpen,
  filteredOptions,
  highlightedIndex,
  isSelected,
  onSelect,
  onHighlight,
  instanceId,
  multiple,
  searchable,
  searchTerm,
  onSearchChange,
  inputRef,
  renderOption,
  interactionType,
  className,
}: SelectDropdownProps) {
  const listRef = useRef<HTMLUListElement>(null);

  // Scroll highlighted option into view only if interaction was via keyboard
  useEffect(() => {
    if (interactionType.current === 'keyboard' && highlightedIndex >= 0 && listRef.current) {
      const el = listRef.current.children[searchable ? highlightedIndex + 1 : highlightedIndex] as HTMLElement | undefined;
      el?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIndex, searchable, interactionType]);

  if (!isOpen) return null;

  return (
    <div
      className={clsx(
        "absolute left-0 right-0 top-full mt-1 z-50 bg-base-100 border border-base-300 rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150 flex flex-col",
        className
      )}
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).tagName !== 'INPUT') {
          e.preventDefault();
        }
      }}
    >
      {/* Search input */}
      {searchable && (
        <div className="p-2 border-b border-base-200">
          <input
            ref={inputRef}
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Type to search..."
            className="input input-sm input-bordered w-full focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20"
            autoComplete="off"
            autoCorrect="off"
            spellCheck="false"
          />
        </div>
      )}

      {/* Options list */}
      <ul
        ref={listRef}
        role="listbox"
        aria-multiselectable={multiple}
        className={clsx("flex-1 min-h-0 overflow-y-auto p-1", !className?.includes('max-h-') && "max-h-60")}
        id={`${instanceId}-listbox`}
      >
        {filteredOptions.length === 0 ? (
          <li className="px-3 py-4 text-sm text-base-content/50 text-center select-none">
            No options found
          </li>
        ) : (
          filteredOptions.map((option, index) => {
            const isFirstInGroup = option.group && (index === 0 || option.group !== filteredOptions[index - 1]?.group);

            return (
              <React.Fragment key={String(option.value)}>
                {isFirstInGroup && (
                  <li className="px-3 py-1.5 text-xs font-semibold text-primary/50 uppercase tracking-wider mt-1 mb-0.5 pointer-events-none select-none">
                    {option.group}
                  </li>
                )}
                <SelectOptionItem
                  option={option}
                  isSelected={isSelected(option.value)}
                  isHighlighted={index === highlightedIndex}
                  onSelect={onSelect}
                  onMouseEnter={() => {
                    interactionType.current = 'mouse';
                    onHighlight(index);
                  }}
                  id={`${instanceId}-option-${String(option.value)}`}
                  multiple={multiple}
                  renderOption={renderOption}
                />
              </React.Fragment>
            );
          })
        )}
      </ul>
    </div>
  );
});
