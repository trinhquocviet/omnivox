# `<Select>` — Lightweight React Select Component

> A zero-heavy-dependency, hook-driven, daisyUI-styled select/combobox component.  
> Inspired by [react-select](https://react-select.com) but ~90% smaller.

---

## Quick Start

```tsx
import { Select } from '@/components/common/Select';
import { Globe } from 'lucide-react';

const options = [
  { value: 'auto', label: 'Auto Detect' },
  { value: 'en', label: 'English' },
  { value: 'vi', label: 'Vietnamese' },
];

function MyComponent() {
  const [value, setValue] = useState('auto');

  return (
    <Select
      options={options}
      value={value}
      onChange={(val) => setValue(val as string)}
      icon={Globe}
      placeholder="Select language"
      searchable
      size="sm"
    />
  );
}
```

---

## Package Structure

```
Select/
├── index.ts        # Barrel export — import from here
├── Select.tsx      # Main component + memoized sub-components
├── useSelect.ts    # Core logic hook (search, keyboard, selection)
├── types.ts        # TypeScript interfaces
├── Select.stories.tsx  # Storybook stories
└── README.md       # This file
```

**To reuse in another project:** Copy the entire `Select/` folder. Only peer dependencies needed: `react`, `lucide-react`, `clsx`, `@uidotdev/usehooks`, and daisyUI CSS classes.

---

## API Reference

### `<Select>` Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `options` | `SelectOption<T>[]` | *required* | Array of options to display |
| `value` | `T \| T[]` | *required* | Current selected value(s) |
| `onChange` | `(value: T \| T[]) => void` | *required* | Callback when selection changes |
| `multiple` | `boolean` | `false` | Enable multi-select mode |
| `searchable` | `boolean` | `true` | Enable type-to-search filtering |
| `placeholder` | `string` | `'Select...'` | Placeholder text when no value selected |
| `disabled` | `boolean` | `false` | Disable the component |
| `className` | `string` | — | Additional CSS class on the container |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | `'md'` | Size variant (maps to daisyUI sizes) |
| `name` | `string` | — | Hidden input name for form submission |
| `icon` | `LucideIcon` | — | Leading icon on the trigger button |
| `renderOption` | `(option, isSelected) => ReactNode` | — | Custom option renderer |

### `SelectOption<T>` Interface

```ts
interface SelectOption<T = string> {
  value: T;        // Unique value identifier
  label: string;   // Display text
  icon?: LucideIcon | ReactNode;  // Optional leading icon per option
  disabled?: boolean;             // Disable this option
}
```

### `useSelect` Hook

For advanced use cases where you need the selection logic without the UI:

```ts
import { useSelect } from '@/components/common/Select';

const {
  isOpen, searchTerm, highlightedIndex,
  filteredOptions, selectedOptions,
  open, close, toggle, select, deselect,
  isSelected, handleKeyDown,
} = useSelect({
  options,
  value,
  onChange,
  multiple: false,
  searchable: true,
});
```

---

## Usage Examples

### Single Select with Icon

```tsx
<Select
  icon={Globe}
  options={[
    { value: 'en', label: 'English' },
    { value: 'vi', label: 'Vietnamese' },
  ]}
  value={language}
  onChange={(val) => setLanguage(val as string)}
  size="sm"
  searchable
/>
```

### Multi-Select

```tsx
<Select
  options={tagOptions}
  value={selectedTags}
  onChange={(val) => setSelectedTags(val as string[])}
  multiple
  placeholder="Select tags..."
/>
```

### With Per-Option Icons

```tsx
import { Globe, Cpu, Zap } from 'lucide-react';

const options = [
  { value: 'cpu', label: 'CPU Mode', icon: Cpu },
  { value: 'gpu', label: 'GPU Mode', icon: Zap },
];

<Select options={options} value={mode} onChange={setMode} />
```

### Disabled Options

```tsx
const options = [
  { value: 'free', label: 'Free Tier' },
  { value: 'pro', label: 'Pro (Coming Soon)', disabled: true },
];
```

### Custom Option Renderer

```tsx
<Select
  options={users}
  value={selectedUser}
  onChange={setSelectedUser}
  renderOption={(option, isSelected) => (
    <div className="flex items-center gap-2">
      <img src={option.avatar} className="w-6 h-6 rounded-full" />
      <span>{option.label}</span>
      {isSelected && <Check size={14} />}
    </div>
  )}
/>
```

---

## Keyboard Navigation

| Key | Action |
|-----|--------|
| `ArrowDown` / `ArrowUp` | Navigate through options (skips disabled) |
| `Enter` | Select highlighted option |
| `Escape` | Close dropdown |
| `Tab` | Close dropdown and move focus |
| Any character (when searchable) | Filter options |

---

## Accessibility (a11y)

- `role="combobox"` on trigger, `role="listbox"` on dropdown, `role="option"` on items
- `aria-expanded`, `aria-activedescendant`, `aria-selected`, `aria-disabled`
- Full keyboard support (see table above)
- Screen reader friendly labels on remove buttons

---

## Performance / Memo Strategy

| Sub-component | Memoized | Re-renders when |
|---|---|---|
| `SelectBadge` | `React.memo` | Its own `option.value` changes |
| `SelectOptionItem` | `React.memo` | `isSelected` or `isHighlighted` changes |
| `SelectDropdown` | `React.memo` | `filteredOptions`, `highlightedIndex`, or `isOpen` changes |
| `Select` (root) | No | Any prop change (orchestrator) |

Search filtering is debounced at **200ms** via `useDebounce` to prevent re-filtering on every keystroke.

---

## Peer Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `react` | `>=18` | Core framework |
| `lucide-react` | `>=1.0` | Icons (ChevronDown, X, and user icons) |
| `clsx` | `>=2.0` | Conditional class names |
| `@uidotdev/usehooks` | `>=2.4` | `useDebounce`, `useClickAway` |
| daisyUI | `>=5.0` | CSS classes (`badge`, `input`, `rounded-field`, etc.) |

---

## Agent Instructions

When using this component in code generation:

1. **Import from the barrel**: `import { Select, type SelectOption } from '@/components/common/Select';`
2. **Always memoize options arrays** with `useMemo` to prevent unnecessary re-renders.
3. **Type the onChange callback**: `onChange={(val) => setValue(val as string)}` for single, `onChange={(val) => setValue(val as string[])}` for multi.
4. **Set `searchable={false}`** for short option lists (< 5 items) to reduce complexity.
5. **Set `className="w-XX"`** to control width — the component is `w-full` by default.
