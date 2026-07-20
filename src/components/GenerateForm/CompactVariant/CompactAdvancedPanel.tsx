import React, { useRef, useEffect } from 'react';
import { GenerationSettings } from '@/types/audio-clone';
import { X } from 'lucide-react';
import { clsx } from 'clsx';
import { SliderRow } from '../Shared/SliderRow';

export interface CompactAdvancedPanelProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GenerationSettings;
  onChange: (partial: Partial<GenerationSettings>) => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

export const CompactAdvancedPanel = React.memo(function CompactAdvancedPanel({ isOpen, onClose, settings, onChange, triggerRef }: CompactAdvancedPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handle = (e: MouseEvent) => {
      if (triggerRef.current?.contains(e.target as Node)) return;
      if (!panelRef.current?.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [isOpen, onClose, triggerRef]);

  const onRange =
    (name: keyof GenerationSettings) => (e: React.ChangeEvent<HTMLInputElement>) =>
      onChange({ [name]: Number(e.target.value) });

  const onToggle =
    (name: keyof GenerationSettings) => (e: React.ChangeEvent<HTMLInputElement>) =>
      onChange({ [name]: e.target.checked });

  return (
    <div
      {...(!isOpen ? { inert: true } : {})}
      ref={panelRef}
      className={clsx(
        'absolute inset-x-0 bottom-0 z-30 bg-base-100 border-t border-base-200 rounded-b-2xl',
        'px-4 pt-4 pb-3 flex flex-col gap-3.5',
        'transition-all duration-200 ease-out origin-bottom',
        isOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none',
      )}
    >
      {/* Panel title + close */}
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-widest text-base-content/35 font-medium">
          Settings
        </span>
        <button
          type="button"
          onClick={onClose}
          className="w-5 h-5 flex items-center justify-center text-base-content/30 hover:text-base-content/60 transition-colors"
          aria-label="Close settings"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Sliders 2-col grid */}
      <div className="grid grid-cols-2 gap-x-5 gap-y-3">
        <SliderRow
          label="Speed"
          display={`${(settings.speed as number).toFixed(1)}×`}
          min={0.5} max={1.5} step={0.1}
          value={settings.speed as number}
          onChange={onRange('speed')}
        />
        {/* Duration number input */}
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-base-content/40">Duration</span>
          <div className="relative w-[72px]">
            <input
              type="number"
              value={(settings.duration as number) || ''}
              onChange={(e) => onChange({ duration: e.target.value ? Number(e.target.value) : null })}
              placeholder="Auto"
              min={0}
              className="w-full h-6 rounded-md bg-base-200/70 border border-transparent focus:border-primary/30 px-2 pr-6 text-[11px] text-base-content placeholder:text-base-content/30 outline-none transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-base-content/30 pointer-events-none">s</span>
          </div>
        </div>
        <SliderRow
          label="CFG"
          display={(settings.guidanceScale as number).toFixed(1)}
          min={0} max={4} step={0.1}
          value={settings.guidanceScale as number}
          onChange={onRange('guidanceScale')}
        />
        <SliderRow
          label="Steps"
          display={String(settings.inferenceSteps)}
          min={4} max={64} step={1}
          value={settings.inferenceSteps as number}
          onChange={onRange('inferenceSteps')}
        />
      </div>

      <div className="h-px bg-base-200" />

      {/* Toggles */}
      <div className="flex flex-col">
        {([
          ['denoise', 'Denoise audio'],
          ['preprocessPrompt', 'Preprocess text'],
          ['postprocessOutput', 'Postprocess output'],
        ] as const).map(([key, label]) => (
          <label
            key={key}
            className="flex items-center justify-between py-1.5 px-1 rounded-lg cursor-pointer hover:bg-base-200/50 transition-colors"
          >
            <span className="text-[11px] text-base-content/65">{label}</span>
            <input
              type="checkbox"
              checked={settings[key] as boolean}
              onChange={onToggle(key)}
              className="toggle toggle-primary toggle-xs"
            />
          </label>
        ))}
      </div>
    </div>
  );
});