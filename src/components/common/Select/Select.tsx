import React, { useEffect, useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { useClickAway } from '@uidotdev/usehooks';
import { clsx } from 'clsx';
import { useSelect } from './useSelect';
import type { SelectOption as SelectOptionType, SelectProps } from './types';
import { SelectTriggerContent } from './SelectTriggerContent';
import { SelectDropdown } from './SelectDropdown';

// ─── Size map ────────────────────────────────────────────────
const SIZE_CLASS = {
  xs: 'min-h-6 text-xs py-0.5',
  sm: 'min-h-8 text-sm py-1',
  md: 'min-h-10 text-sm py-2',
  lg: 'min-h-12 text-base py-2.5',
} as const;

// ─── Select (root component) ─────────────────────────────────
export function Select<T = string>({
  options,
  value,
  onChange,
  multiple = false,
  searchable = true,
  placeholder = 'Select...',
  disabled = false,
  className,
  size = 'md',
  name,
  icon: LeadingIcon,
  renderOption,
  dropdownClassName,
}: SelectProps<T>) {
  const instanceId = useId();
  const containerRef = useClickAway<HTMLDivElement>(() => {
    if (selectState.isOpen) selectState.close();
  });

  const selectState = useSelect<T>({
    options,
    value,
    onChange,
    multiple,
    searchable,
  });

  const {
    isOpen,
    searchTerm,
    highlightedIndex,
    filteredOptions,
    selectedOptions,
    activeDescendantId,
    inputRef,
    interactionType,
    toggle,
    select,
    deselect,
    isSelected,
    setSearchTerm,
    setHighlightedIndex,
    handleKeyDown,
  } = selectState;

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchable && inputRef.current) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [isOpen, searchable, inputRef]);



  return (
    <div
      ref={containerRef}
      className={clsx('relative', className)}
      onKeyDown={handleKeyDown}
    >
      {/* Hidden input for form integration */}
      {name && (
        <input
          type="hidden"
          name={name}
          value={multiple ? JSON.stringify(value) : String(value ?? '')}
        />
      )}

      {/* Trigger */}
      <div
        role="combobox"
        tabIndex={disabled ? -1 : 0}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={`${instanceId}-listbox`}
        aria-activedescendant={activeDescendantId}
        onClick={disabled ? undefined : toggle}
        className={clsx(
          'relative block w-full text-left border rounded-field bg-base-100 cursor-pointer transition-all',
          'border-base-300 hover:border-base-content/30',
          'focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20',
          SIZE_CLASS[size],
          'pr-9',
          {
            'pl-9': !!LeadingIcon,
            'pl-3': !LeadingIcon,
            'opacity-50 cursor-not-allowed': disabled,
            'border-primary/50 ring-1 ring-primary/20': isOpen,
          }
        )}
      >
        {/* Leading icon */}
        {LeadingIcon && (
          <LeadingIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-base-content/50 shrink-0" />
        )}

        <SelectTriggerContent
          multiple={multiple}
          selectedOptions={selectedOptions as unknown as SelectOptionType[]}
          deselect={deselect as (value: unknown) => void}
          size={size}
          placeholder={placeholder}
        />

        {/* Chevron */}
        <ChevronDown
          className={clsx(
            'absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-base-content/40 shrink-0 transition-transform duration-200',
            { 'rotate-180': isOpen }
          )}
        />
      </div>

      {/* Dropdown */}
      <SelectDropdown
        isOpen={isOpen}
        filteredOptions={filteredOptions as unknown as SelectOptionType[]}
        highlightedIndex={highlightedIndex}
        isSelected={isSelected as unknown as (value: unknown) => boolean}
        onSelect={select as unknown as (value: unknown) => void}
        onHighlight={setHighlightedIndex}
        instanceId={instanceId}
        multiple={multiple}
        searchable={searchable}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        inputRef={inputRef}
        renderOption={renderOption as ((option: SelectOptionType, isSelected: boolean) => React.ReactNode) | undefined}
        interactionType={interactionType}
        className={dropdownClassName}
      />
    </div>
  );
}
