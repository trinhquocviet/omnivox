import React, { useRef, useEffect } from 'react';
import { GenerationSettings } from '@/types/audio-clone';
import { Info, X } from 'lucide-react';
import { clsx } from 'clsx';

export interface AdvancedSettingsPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GenerationSettings;
  onChange: (settings: Partial<GenerationSettings>) => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

const tooltipClass = "tooltip tooltip-top before:max-w-[12rem] before:whitespace-normal before:content-[attr(data-tip)] before:z-[100]";

// --- Extracted Sub-Components ---

interface SettingSliderProps {
  label: string;
  tooltip: string;
  displayValue: string | number;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}

const SettingSlider = React.memo(function SettingSlider({
  label, tooltip, displayValue, min, max, step, value, onChange
}: SettingSliderProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-1.5">
          <label className="text-xs font-semibold text-base-content/90">{label}</label>
          <div className={tooltipClass} data-tip={tooltip}>
            <Info className="w-3.5 h-3.5 text-base-content/40 hover:text-base-content/80 transition-colors cursor-help outline-none" />
          </div>
        </div>
        <span className="text-xs font-mono bg-base-200 text-base-content/70 px-1.5 py-0.5 rounded-md">{displayValue}</span>
      </div>
      <input 
        type="range" 
        min={min} max={max} step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="range range-xs range-primary" 
      />
    </div>
  );
});

interface SettingToggleProps {
  label: string;
  tooltip: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const SettingToggle = React.memo(function SettingToggle({
  label, tooltip, checked, onChange
}: SettingToggleProps) {
  return (
    <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-base-200/60 bg-base-200/30 hover:bg-base-200/60 transition-colors cursor-pointer group">
      <input 
        type="checkbox" 
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="toggle toggle-primary toggle-xs shadow-sm shrink-0" 
      />
      <div className="flex items-center gap-1.5 flex-1">
        <span className={clsx(
          "text-xs font-semibold transition-colors", 
          checked ? 'text-primary' : 'text-base-content/90 group-hover:text-primary'
        )}>
          {label}
        </span>
        <div className={tooltipClass} data-tip={tooltip}>
          <Info className="w-3.5 h-3.5 text-base-content/40 hover:text-base-content/80 transition-colors outline-none" />
        </div>
      </div>
    </label>
  );
});

// --- Main Component ---

export const AdvancedSettingsPopover = React.memo(function AdvancedSettingsPopover({ 
  isOpen, onClose, settings, onChange, triggerRef 
}: AdvancedSettingsPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Ignore clicks on the trigger button so it can toggle properly
      if (triggerRef.current?.contains(event.target as Node)) {
        return;
      }
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose, triggerRef]);

  const onRange = (name: keyof GenerationSettings) => (value: number) => onChange({ [name]: value });
  const onToggle = (name: keyof GenerationSettings) => (checked: boolean) => onChange({ [name]: checked });

  return (
    <div 
      {...(!isOpen ? { inert: true } : {})}
      className={clsx(
        "absolute inset-x-0 bottom-0 z-50 bg-base-100/95 backdrop-blur-2xl border-t border-base-300 shadow-2xl rounded-b-[24px] px-5 py-4 origin-bottom transition-all duration-300 ease-out",
        isOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
      )} 
      ref={popoverRef}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-[11px] uppercase tracking-widest text-base-content/40 font-semibold">
          Advanced Settings
        </span>
        <button
          type="button"
          onClick={onClose}
          className="w-6 h-6 flex items-center justify-center rounded-full bg-base-200/50 hover:bg-base-200 text-base-content/50 hover:text-base-content/80 transition-colors"
          aria-label="Close settings"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-7 gap-3">
        
        {/* Pacing Group (Speed & Duration) */}
        <div className="lg:col-span-3 p-3 rounded-xl border border-base-200/60 bg-base-200/20">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-full items-center">
            
            <SettingSlider 
              label="Speed"
              tooltip="Adjust speaking rate. Overridden if duration is set."
              displayValue={`${(settings.speed as number)?.toFixed(1)}x`}
              min={0.5} max={1.5} step={0.1}
              value={settings.speed as number}
              onChange={onRange('speed')}
            />

            {/* Duration */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-1.5">
                  <label className="text-xs font-semibold text-base-content/90">Target Duration</label>
                  <div className={tooltipClass} data-tip="Force exact audio length. Leave empty for natural pacing.">
                    <Info className="w-3.5 h-3.5 text-base-content/40 hover:text-base-content/80 transition-colors cursor-help outline-none" />
                  </div>
                </div>
              </div>
              <div className="relative">
                <input 
                  type="number" 
                  value={(settings.duration as number) || ''}
                  onChange={(e) => onChange({ duration: e.target.value ? Number(e.target.value) : null })}
                  placeholder="Auto"
                  min="0"
                  className="input input-xs input-bordered w-full pr-10 bg-base-100/50 focus:bg-base-100 transition-colors h-7" 
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[9px] uppercase text-base-content/40 font-bold pointer-events-none">SEC</span>
              </div>
            </div>
          </div>
        </div>

        {/* Quality Steps */}
        <div className="lg:col-span-2 p-3 rounded-xl border border-base-200/60 bg-base-200/20 flex flex-col justify-center">
          <SettingSlider 
            label="Quality Steps"
            tooltip="Higher values improve quality but increase generation time."
            displayValue={settings.inferenceSteps as number}
            min={4} max={64} step={1}
            value={settings.inferenceSteps as number}
            onChange={onRange('inferenceSteps')}
          />
        </div>

        {/* Guidance Scale */}
        <div className="lg:col-span-2 p-3 rounded-xl border border-base-200/60 bg-base-200/20 flex flex-col justify-center">
          <SettingSlider 
            label="Guidance (CFG)"
            tooltip="How strictly the AI follows the provided text and voice profile."
            displayValue={(settings.guidanceScale as number)?.toFixed(1)}
            min={0.0} max={4.0} step={0.1}
            value={settings.guidanceScale as number}
            onChange={onRange('guidanceScale')}
          />
        </div>

      </div>

      <div className="divider my-1.5 opacity-40"></div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <SettingToggle 
          label="Denoise Audio"
          tooltip="Clean up background noise from the reference sample."
          checked={settings.denoise as boolean}
          onChange={onToggle('denoise')}
        />
        <SettingToggle 
          label="Preprocess Text"
          tooltip="Automatically fix punctuation and trim silences."
          checked={settings.preprocessPrompt as boolean}
          onChange={onToggle('preprocessPrompt')}
        />
        <SettingToggle 
          label="Postprocess Output"
          tooltip="Remove unnatural pauses from generated speech."
          checked={settings.postprocessOutput as boolean}
          onChange={onToggle('postprocessOutput')}
        />
      </div>
    </div>
  );
});
