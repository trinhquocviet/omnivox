import { useRef } from 'react';
import { Sparkles, Globe, Box, SlidersHorizontal, Eraser } from 'lucide-react';
import { clsx } from 'clsx';
import { AudioDesignSelect } from '@/components/AudioDesignSelect';
import { Select } from '@/components/common/Select';
import { ProfileSelect } from '@/components/Profile/ProfileSelect';
import { LayoutProps } from '../types';
import { AdvancedSettingsPopover } from './AdvancedSettingsPopover';

export function NormalLayout({
  profiles, selectedProfile, onSelectProfile,
  text, onInputTextChange, settings, onSettingsChange,
  isAdvancedOpen, onToggleAdvanced,
  isAreaFocused, onInstructFocus,
  languageOptions, modelOptions,
  onAreaFocus, onAreaBlur,
  onGenerateClick, onClear, onEngineChange,
  canGenerate, isEditable, className
}: LayoutProps) {
  const advancedBtnRef = useRef<HTMLButtonElement>(null);

  return (
    <form
      className={clsx(
        "relative flex flex-col w-full min-h-[360px] bg-base-100 rounded-[24px] shadow-sm transition-all duration-300",
        isAreaFocused ? "ring-2 ring-primary/20 shadow-md" : "border border-base-300 hover:border-base-content/20",
        className
      )}
      onSubmit={onGenerateClick}
    >
      {/* ── Textarea Body ── */}
      <div
        className="flex flex-1 flex-col px-5 pt-4 pb-3 cursor-text overflow-hidden"
        onClick={onAreaFocus}
      >
        <AudioDesignSelect
          value={settings.instruct || ''}
          onChange={(val) => onSettingsChange({ instruct: val })}
          language={settings.language}
          isEditable={isEditable}
          onTextClick={() => onInstructFocus()}
          size="sm"
          dropdownClassName="max-h-[200px]"
        />
        <textarea
          className="flex-1 w-full resize-none outline-none ring-0 placeholder:text-base-content/30"
          placeholder="Type the text you want to synthesize here..."
          value={text}
          onChange={(e) => onInputTextChange(e.target.value)}
          onFocus={onAreaFocus}
          onBlur={onAreaBlur}
          rows={3}
        />
      </div>

      {/* ── Action Toolbar ── */}
      <div className="flex items-center justify-between px-3 pb-3 pt-1">
        <div className="flex items-center gap-1.5">
          <ProfileSelect
            profiles={profiles}
            selectedProfileId={selectedProfile?.id || ''}
            onChange={onSelectProfile}
            className="w-56"
          />
          <div className="w-px h-4 bg-base-200 mx-0.5" />
          <Select
            icon={Globe}
            options={languageOptions}
            value={settings.language}
            onChange={(val) => onSettingsChange({ language: val as string })}
            placeholder="Auto"
            className="w-40"
            size="sm"
            searchable
          />
          <Select
            icon={Box}
            options={modelOptions}
            value={settings.modelId.toLowerCase()}
            onChange={(val) => onEngineChange(val as string)}
            placeholder="Model"
            className="w-40"
            size="sm"
            searchable={false}
          />
          <div className="w-px h-4 bg-base-200 mx-0.5" />
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-circle text-base-content/40 hover:text-base-content/80"
            onClick={onClear}
            title="Reset"
          >
            <Eraser className="w-4" />
          </button>
          <div className="relative">
            <button
              type="button"
              ref={advancedBtnRef}
              className={clsx(
                "btn btn-sm btn-circle transition-colors",
                isAdvancedOpen ? "bg-primary/10 text-primary hover:bg-primary/20" : "btn-ghost text-base-content/40 hover:text-base-content/80"
              )}
              onClick={() => onToggleAdvanced()}
              title="Advanced Settings"
            >
              <SlidersHorizontal className="w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs tabular-nums text-base-content/40 select-none">
            {text.length}
          </span>
          <button
            type="submit"
            disabled={!canGenerate}
            className="btn btn-primary rounded-full px-6 shadow-sm hover:shadow-md transition-all active:scale-[0.98] disabled:bg-base-200 disabled:text-base-content/30 disabled:border-transparent"
          >
            <Sparkles className={clsx("w-4 h-4", canGenerate && "fill-current")} />
            Generate
          </button>
        </div>
      </div>

      <AdvancedSettingsPopover
        isOpen={isAdvancedOpen}
        onClose={() => onToggleAdvanced()}
        settings={settings}
        onChange={(partial) => onSettingsChange(partial)}
        triggerRef={advancedBtnRef}
      />
    </form>
  );
}
