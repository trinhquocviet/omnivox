import { GenerationSettings, Profile } from '@/types/audio-clone';

export interface BaseGenerateFormProps {
  profiles: Profile[];
  selectedProfile: Profile | null;
  isProcessing: boolean;
  className?: string | undefined;
  onTextChange?: ((hasText: boolean) => void) | undefined;
  initialText?: string;
  initialSettings?: Partial<GenerationSettings>;
  footerExtra?: React.ReactNode;
  //
  onSubmit: (text: string, settings: GenerationSettings) => void;
  onSelectProfile: (profile: Profile | null) => void;
}

export interface NormalVariantProps {
  variant?: 'normal';
}

export interface CompactVariantProps {
  variant: 'compact';
}

export type GenerateFormProps = BaseGenerateFormProps & (NormalVariantProps | CompactVariantProps);

// State that the layout needs to render
export interface FormStateProps {
  text: string;
  settings: GenerationSettings;
  isAdvancedOpen: boolean;
  isAreaFocused: boolean;
  isInstructFocused: boolean;
  canGenerate: boolean;
  isEditable: boolean;
}

// Handlers for user interactions within the layout
export interface FormHandlerProps {
  onInputTextChange: (val: string) => void;
  onSettingsChange: (settings: Partial<GenerationSettings>) => void;
  onToggleAdvanced: () => void;
  onInstructFocus: () => void;
  onAreaFocus: () => void;
  onAreaBlur: (e: React.FocusEvent) => void;
  onGenerateClick: (e?: React.FormEvent) => void;
  onClear: () => void;
  onEngineChange: (val: string) => void;
}

export interface FormOptionProps {
  languageOptions: { value: string; label: string }[];
  modelOptions: { value: string; label: string }[];
}

export interface LayoutProps extends BaseGenerateFormProps, FormStateProps, FormHandlerProps, FormOptionProps { }
