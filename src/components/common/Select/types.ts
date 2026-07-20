import { type LucideIcon } from 'lucide-react';
import { type ReactNode } from 'react';

export interface SelectOption<T = string> {
  value: T;
  label: string;
  icon?: LucideIcon | ReactNode;
  disabled?: boolean;
  group?: string;
}

export interface SelectProps<T = string> {
  options: SelectOption<T>[];
  value: T | T[];
  onChange: (value: T | T[]) => void;
  multiple?: boolean | undefined;
  searchable?: boolean | undefined;
  placeholder?: string | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
  size?: 'xs' | 'sm' | 'md' | 'lg' | undefined;
  name?: string | undefined;
  icon?: LucideIcon | undefined;
  renderOption?: ((option: SelectOption<T>, isSelected: boolean) => ReactNode) | undefined;
  dropdownClassName?: string | undefined;
}
