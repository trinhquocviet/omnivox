import { GenerateFormProps } from './types';
import { useGenerateForm } from './useGenerateForm';
import { NormalLayout } from './NormalVariant/NormalLayout';
import { CompactLayout } from './CompactVariant/CompactLayout';

export function GenerateForm({
  profiles,
  selectedProfile,
  onSelectProfile,
  onSubmit,
  isProcessing,
  className,
  onTextChange,
  initialText,
  initialSettings,
  footerExtra,
  ...variantProps
}: GenerateFormProps) {
  const isCompact = 'variant' in variantProps && variantProps.variant === 'compact';

  const hookProps = useGenerateForm(
    selectedProfile,
    isProcessing,
    onSubmit,
    onSelectProfile,
    onTextChange,
    initialText,
    initialSettings
  );

  const layoutProps = {
    profiles,
    selectedProfile,
    onSelectProfile,
    onSubmit,
    isProcessing,
    className,
    onTextChange,
    footerExtra,

    // State
    text: hookProps.text,
    settings: hookProps.settings,
    isAdvancedOpen: hookProps.isAdvancedOpen,
    isAreaFocused: hookProps.isAreaFocused,
    isInstructFocused: hookProps.isInstructFocused,
    canGenerate: hookProps.canGenerate,
    isEditable: hookProps.isEditable,

    // Handlers
    onInputTextChange: hookProps.onInputTextChange,
    onSettingsChange: hookProps.onSettingsChange,
    onToggleAdvanced: hookProps.onToggleAdvanced,
    onInstructFocus: hookProps.onInstructFocus,
    onAreaFocus: hookProps.onAreaFocus,
    onAreaBlur: hookProps.onAreaBlur,
    onGenerateClick: hookProps.onGenerateClick,
    onClear: hookProps.onClear,
    onEngineChange: hookProps.onEngineChange,

    // Options
    languageOptions: hookProps.languageOptions,
    modelOptions: hookProps.modelOptions,
  };

  return isCompact ? (
    <CompactLayout {...layoutProps} />
  ) : (
    <NormalLayout {...layoutProps} />
  );
}
