import { useRef } from 'react';
import { Sparkles, Globe, Box, SlidersHorizontal, Eraser } from 'lucide-react';
import { clsx } from 'clsx';
import { AudioDesignSelect } from '@/components/AudioDesignSelect';
import { Select } from '@/components/common/Select';
import { ProfileSelect } from '@/components/Profile/ProfileSelect';
import { LayoutProps } from '../types';
import { ToolbarPopover } from '../Shared/ToolbarPopover';
import { CompactAdvancedPanel } from './CompactAdvancedPanel';

export function CompactLayout({
  profiles, selectedProfile, onSelectProfile,
  text, onInputTextChange, settings, onSettingsChange,
  isAdvancedOpen, onToggleAdvanced,
  onInstructFocus,
  languageOptions, modelOptions,
  onAreaFocus, onAreaBlur,
  onGenerateClick, onClear, onEngineChange,
  canGenerate, isEditable,
  className, footerExtra
}: LayoutProps) {
  const advancedBtnRef = useRef<HTMLButtonElement>(null);

  return (
    <div className={clsx("relative flex flex-col w-full h-full bg-base-100 rounded-2xl border border-base-300", className)}>
      <div className="px-3.5 pt-3 pb-2.5 flex flex-col gap-2">
        {/* Profile row */}
        <ProfileSelect
          profiles={profiles}
          selectedProfileId={selectedProfile?.id || ''}
          onChange={onSelectProfile}
          className="w-full"
        />

        {/* Meta row: language · model · ghost actions */}
        <div className="flex items-center gap-1 relative">
          <div>
            <span className="text-[11px] tabular-nums text-base-content/25 select-none">
              {text.length}
            </span>
          </div>

          <div className="flex-1" />
          <ToolbarPopover icon={Globe} title="Language">
            <Select
              icon={Globe}
              options={languageOptions}
              value={settings.language}
              onChange={(val) => onSettingsChange({ language: val as string })}
              placeholder="Auto"
              size="sm"
              searchable
              className="w-full"
            />
          </ToolbarPopover>
          <ToolbarPopover icon={Box} title="Model">
            <Select
              icon={Box}
              options={modelOptions}
              value={settings.modelId.toLowerCase()}
              onChange={(val) => onEngineChange(val as string)}
              placeholder="Engine"
              size="sm"
              searchable={false}
              className="w-full"
            />
          </ToolbarPopover>

          <div className="w-px h-4 bg-base-300 mx-1" />

          <button
            type="button"
            title="Reset"
            onClick={onClear}
            className="btn btn-ghost btn-circle btn-xs text-base-content/50"
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>

          <button
            ref={advancedBtnRef}
            type="button"
            title="Advanced settings"
            onClick={() => onToggleAdvanced()}
            className={clsx(
              'btn btn-circle btn-xs border-none',
              isAdvancedOpen
                ? 'bg-primary/10 text-primary hover:bg-primary/20'
                : 'btn-ghost text-base-content/50',
            )}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="h-px bg-base-200 mx-3.5" />

      <div
        className="flex-1 flex flex-col overflow-hidden px-3.5 py-2.5"
        onFocus={onAreaFocus}
        onBlur={onAreaBlur}
      >
        <AudioDesignSelect
          value={settings.instruct || ''}
          onChange={(val) => onSettingsChange({ instruct: val })}
          language={settings.language}
          isEditable={isEditable}
          onTextClick={() => onInstructFocus()}
          size="sm"
          className="!mb-2"
          dropdownClassName="max-h-[160px]"
        />
        <textarea
          className="flex-1 w-full resize-none bg-transparent outline-none ring-0 text-[13px] leading-relaxed text-base-content placeholder:text-base-content/30"
          placeholder="Type the text to synthesize…"
          value={text}
          onChange={(e) => onInputTextChange(e.target.value)}
        />
      </div>

      <div className="px-3.5 pb-3 flex items-center justify-end gap-2">
        <div className="flex-1 flex justify-end">{footerExtra}</div>
        <button
          type="button"
          title="Generate"
          disabled={!canGenerate}
          onClick={() => onGenerateClick()}
          className="btn btn-primary btn-circle btn-sm shrink-0"
        >
          <Sparkles className="w-4" />
        </button>
      </div>

      <CompactAdvancedPanel
        isOpen={isAdvancedOpen}
        onClose={() => onToggleAdvanced()}
        settings={settings}
        onChange={(partial) => onSettingsChange(partial)}
        triggerRef={advancedBtnRef}
      />
    </div>
  );
}
