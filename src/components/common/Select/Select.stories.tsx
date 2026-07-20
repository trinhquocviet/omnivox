import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Globe, Cpu, Zap, Languages, Box, Star, Heart, Music, Palette } from 'lucide-react';
import { Select } from './Select';
import type { SelectOption } from './types';

const meta: Meta<typeof Select> = {
  title: 'Components/Select',
  component: Select,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'A lightweight, hook-driven, daisyUI-styled select/combobox component. ' +
          'Supports single & multi-select, type-to-search, keyboard navigation, ' +
          'leading icons, and custom option renderers.',
      },
    },
  },
  argTypes: {
    size: {
      control: { type: 'select' },
      options: ['xs', 'sm', 'md', 'lg'],
    },
    multiple: { control: 'boolean' },
    searchable: { control: 'boolean' },
    disabled: { control: 'boolean' },
    placeholder: { control: 'text' },
  },
  decorators: [
    (Story) => (
      <div style={{ width: 320, minHeight: 350 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof Select>;

// ─── Sample data ─────────────────────────────────────────────
const languageOptions: SelectOption[] = [
  { value: 'auto', label: 'Auto Detect' },
  { value: 'en', label: 'English' },
  { value: 'vi', label: 'Vietnamese' },
  { value: 'ja', label: 'Japanese' },
  { value: 'ko', label: 'Korean' },
  { value: 'zh', label: 'Chinese' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'es', label: 'Spanish' },
  { value: 'pt', label: 'Portuguese' },
  { value: 'ru', label: 'Russian' },
  { value: 'ar', label: 'Arabic' },
];

const engineOptions: SelectOption[] = [
  { value: 'omnivoice', label: 'OmniVoice' },
  { value: 'experimental', label: 'Experimental', disabled: true },
];

const iconOptions: SelectOption[] = [
  { value: 'star', label: 'Favorites', icon: Star },
  { value: 'heart', label: 'Liked', icon: Heart },
  { value: 'music', label: 'Music', icon: Music },
  { value: 'palette', label: 'Art', icon: Palette },
  { value: 'zap', label: 'Performance', icon: Zap },
];

// ─── Stories ─────────────────────────────────────────────────

/** Default single-select with search enabled */
export const Default: Story = {
  render: function DefaultStory() {
    const [value, setValue] = useState('auto');
    return (
      <Select
        options={languageOptions}
        value={value}
        onChange={(val) => setValue(val as string)}
        placeholder="Select language..."
      />
    );
  },
};

/** Single-select with a leading icon on the trigger */
export const WithLeadingIcon: Story = {
  render: function WithLeadingIconStory() {
    const [value, setValue] = useState('en');
    return (
      <Select
        icon={Globe}
        options={languageOptions}
        value={value}
        onChange={(val) => setValue(val as string)}
        placeholder="Select language..."
        size="sm"
      />
    );
  },
};

/** Multi-select showing badge pills for selected items */
export const MultiSelect: Story = {
  render: function MultiSelectStory() {
    const [value, setValue] = useState<string[]>(['en', 'vi']);
    return (
      <Select
        icon={Languages}
        options={languageOptions}
        value={value}
        onChange={(val) => setValue(val as string[])}
        multiple
        placeholder="Select languages..."
      />
    );
  },
};

/** Options with per-item icons (Lucide components) */
export const WithOptionIcons: Story = {
  render: function WithOptionIconsStory() {
    const [value, setValue] = useState('star');
    return (
      <Select
        options={iconOptions}
        value={value}
        onChange={(val) => setValue(val as string)}
        placeholder="Pick a category..."
      />
    );
  },
};

/** Disabled options in the list */
export const WithDisabledOptions: Story = {
  render: function WithDisabledOptionsStory() {
    const [value, setValue] = useState('omnivoice');
    return (
      <Select
        icon={Cpu}
        options={engineOptions}
        value={value}
        onChange={(val) => setValue(val as string)}
        searchable={false}
        size="sm"
      />
    );
  },
};

/** Disabled entire component */
export const Disabled: Story = {
  render: function DisabledStory() {
    return (
      <Select
        icon={Globe}
        options={languageOptions}
        value="en"
        onChange={() => {}}
        disabled
        size="sm"
      />
    );
  },
};

/** Search disabled — simple dropdown */
export const NonSearchable: Story = {
  render: function NonSearchableStory() {
    const [value, setValue] = useState('omnivoice');
    return (
      <Select
        icon={Cpu}
        options={engineOptions}
        value={value}
        onChange={(val) => setValue(val as string)}
        searchable={false}
      />
    );
  },
};

/** All size variants side by side */
export const Sizes: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 320, minHeight: 500 }}>
        <Story />
      </div>
    ),
  ],
  render: function SizesStory() {
    const [values, setValues] = useState({
      xs: 'en',
      sm: 'en',
      md: 'en',
      lg: 'en',
    });

    return (
      <div className="flex flex-col gap-4">
        {(['xs', 'sm', 'md', 'lg'] as const).map((size) => (
          <div key={size} className="flex flex-col gap-1">
            <label className="text-xs font-mono text-base-content/50 uppercase">
              size="{size}"
            </label>
            <Select
              icon={Globe}
              options={languageOptions}
              value={values[size]}
              onChange={(val) =>
                setValues((prev) => ({ ...prev, [size]: val as string }))
              }
              size={size}
              searchable={false}
            />
          </div>
        ))}
      </div>
    );
  },
};

/** Custom option renderer */
export const CustomRenderer: Story = {
  render: function CustomRendererStory() {
    const [value, setValue] = useState('en');

    const flagMap: Record<string, string> = {
      auto: '🌍',
      en: '🇬🇧',
      vi: '🇻🇳',
      ja: '🇯🇵',
      ko: '🇰🇷',
      zh: '🇨🇳',
      fr: '🇫🇷',
      de: '🇩🇪',
      es: '🇪🇸',
      pt: '🇵🇹',
      ru: '🇷🇺',
      ar: '🇸🇦',
    };

    return (
      <Select
        options={languageOptions}
        value={value}
        onChange={(val) => setValue(val as string)}
        renderOption={(option, isSelected) => (
          <div className="flex items-center gap-3 w-full">
            <span className="text-lg">{flagMap[option.value] || '🏳️'}</span>
            <span className="flex-1">{option.label}</span>
            {isSelected && (
              <span className="text-primary text-xs font-bold">✓</span>
            )}
          </div>
        )}
      />
    );
  },
};

/** Form integration with hidden input and name prop */
export const FormIntegration: Story = {
  render: function FormIntegrationStory() {
    const [value, setValue] = useState('en');
    const [submitted, setSubmitted] = useState('');

    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          setSubmitted(JSON.stringify(Object.fromEntries(data)));
        }}
        className="flex flex-col gap-3"
      >
        <Select
          name="language"
          icon={Globe}
          options={languageOptions}
          value={value}
          onChange={(val) => setValue(val as string)}
          size="sm"
        />
        <button type="submit" className="btn btn-primary btn-sm">
          Submit
        </button>
        {submitted && (
          <pre className="text-xs bg-base-200 p-2 rounded-lg overflow-auto">
            {submitted}
          </pre>
        )}
      </form>
    );
  },
};
