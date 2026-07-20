import { memo } from 'react';

export interface SliderRowProps {
  label: string;
  display: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const SliderRow = memo(function SliderRow({ label, display, min, max, step, value, onChange }: SliderRowProps) {
  const percentage = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-base-content/40">{label}</span>
        <span className="text-[10px] tabular-nums text-base-content/55 font-medium">{display}</span>
      </div>
      <input
        type="range"
        min={min} max={max} step={step}
        value={value}
        onChange={onChange}
        className="w-full h-[2px] bg-base-content/20 text-primary appearance-none outline-none cursor-pointer
              [&::-webkit-slider-thumb]:appearance-none 
              [&::-webkit-slider-thumb]:w-[3px] 
              [&::-webkit-slider-thumb]:h-3.5 
              [&::-webkit-slider-thumb]:bg-primary 
              [&::-webkit-slider-thumb]:rounded-sm
              [&::-moz-range-thumb]:appearance-none 
              [&::-moz-range-thumb]:w-[3px] 
              [&::-moz-range-thumb]:h-3.5 
              [&::-moz-range-thumb]:bg-primary
              [&::-moz-range-thumb]:rounded-sm
              [&::-moz-range-thumb]:border-none"
        style={{
          backgroundImage: `linear-gradient(to right, currentColor ${percentage}%, transparent ${percentage}%)`
        }}
      />
    </div>
  );
});