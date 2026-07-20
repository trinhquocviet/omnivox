import { useState, useMemo, useCallback, useRef } from 'react';
import { useDebounce } from '@uidotdev/usehooks';
import type { SelectOption } from './types';

interface UseSelectOptions<T> {
  options: SelectOption<T>[];
  value: T | T[];
  onChange: (value: T | T[]) => void;
  multiple?: boolean;
  searchable?: boolean;
}

export function useSelect<T = string>({
  options,
  value,
  onChange,
  multiple = false,
  searchable = true,
}: UseSelectOptions<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const interactionType = useRef<'mouse' | 'keyboard'>('keyboard');

  const debouncedSearchTerm = useDebounce(searchTerm, 200);

  // Memoized filtered options — only recomputes when options or debounced search changes
  const filteredOptions = useMemo(() => {
    if (!debouncedSearchTerm) return options;
    const term = debouncedSearchTerm.toLowerCase();
    return options.filter((opt) => {
      const matchLabel = opt.label.toLowerCase().includes(term);
      const matchGroup = opt.group ? opt.group.toLowerCase().includes(term) : false;
      return matchLabel || matchGroup;
    });
  }, [options, debouncedSearchTerm]);

  // Selection helpers
  const selectedValues = useMemo<T[]>(() => {
    if (Array.isArray(value)) return value;
    return value !== undefined && value !== null ? [value] : [];
  }, [value]);

  const isSelected = useCallback(
    (optionValue: T) => selectedValues.includes(optionValue),
    [selectedValues]
  );

  const selectedOptions = useMemo(
    () => options.filter((opt) => selectedValues.includes(opt.value)),
    [options, selectedValues]
  );

  // Actions
  const open = useCallback(() => {
    setIsOpen(true);
    setHighlightedIndex(-1);
    setSearchTerm('');
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    setSearchTerm('');
    setHighlightedIndex(-1);
  }, []);

  const toggle = useCallback(() => {
    if (isOpen) close();
    else open();
  }, [isOpen, open, close]);

  const select = useCallback(
    (optionValue: T) => {
      if (multiple) {
        const current = Array.isArray(value) ? value : [];
        if (current.includes(optionValue)) {
          // Deselect
          onChange(current.filter((v) => v !== optionValue));
        } else {
          onChange([...current, optionValue]);
        }
      } else {
        onChange(optionValue);
        close();
      }
    },
    [multiple, value, onChange, close]
  );

  const deselect = useCallback(
    (optionValue: T) => {
      if (multiple) {
        const current = Array.isArray(value) ? value : [];
        onChange(current.filter((v) => v !== optionValue));
      }
    },
    [multiple, value, onChange]
  );

  const handleArrowDown = useCallback(() => {
    interactionType.current = 'keyboard';
    setHighlightedIndex((prev) => {
      const next = prev + 1;
      let idx = next;
      while (idx < filteredOptions.length && filteredOptions[idx]?.disabled) {
        idx++;
      }
      return idx < filteredOptions.length ? idx : prev;
    });
  }, [filteredOptions]);

  const handleArrowUp = useCallback(() => {
    interactionType.current = 'keyboard';
    setHighlightedIndex((prev) => {
      const next = prev - 1;
      let idx = next;
      while (idx >= 0 && filteredOptions[idx]?.disabled) {
        idx--;
      }
      return idx >= 0 ? idx : prev;
    });
  }, [filteredOptions]);

  const handleEnter = useCallback(() => {
    if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
      const opt = filteredOptions[highlightedIndex];
      if (opt && !opt.disabled) {
        select(opt.value);
      }
    }
  }, [highlightedIndex, filteredOptions, select]);

  // Keyboard handler
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!isOpen) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
        return;
      }

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          handleArrowDown();
          break;
        case 'ArrowUp':
          e.preventDefault();
          handleArrowUp();
          break;
        case 'Enter':
          e.preventDefault();
          handleEnter();
          break;
        case 'Escape':
          e.preventDefault();
          close();
          break;
        case 'Tab':
          close();
          break;
      }
    },
    [isOpen, open, close, handleArrowDown, handleArrowUp, handleEnter]
  );

  // Active descendant ID for ARIA
  const activeDescendantId = useMemo(() => {
    if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
      const opt = filteredOptions[highlightedIndex];
      return opt ? `select-option-${String(opt.value)}` : undefined;
    }
    return undefined;
  }, [highlightedIndex, filteredOptions]);

  return {
    // State
    isOpen,
    searchTerm,
    highlightedIndex,
    filteredOptions,
    selectedValues,
    selectedOptions,
    activeDescendantId,
    inputRef,
    interactionType,

    // Actions
    open,
    close,
    toggle,
    select,
    deselect,
    isSelected,
    setSearchTerm,
    setHighlightedIndex,
    handleKeyDown,
  };
}
