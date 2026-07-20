import { Select } from '../common/Select';
import { useAudioDesign } from './useAudioDesign';
import clsx from 'clsx';

interface AudioDesignSelectProps {
  value: string;
  onChange: (value: string) => void;
  language?: string;
  isEditable?: boolean;
  onTextClick?: () => void;
  dropdownClassName?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export function AudioDesignSelect({
  value,
  onChange,
  language = 'en',
  isEditable = true,
  onTextClick,
  dropdownClassName,
  size = 'md',
  className,
}: AudioDesignSelectProps) {
  const { options, selectedValues, handleSelectChange } = useAudioDesign(value, language, onChange);

  const isVisible = isEditable || !!value;
  const showTextMode = !isEditable && !!value;

  return (
    <div
      className={clsx("w-full transition-all duration-300 ease-in-out", className, {
        "mb-4": isVisible,
        "mb-0 opacity-0 pointer-events-none": !isVisible,
      })}
    >
      <div className="grid min-w-0">
        {/* Input Mode */}
        <div
          className={clsx("col-start-1 row-start-1 grid transition-all duration-300 min-w-0", {
            "grid-rows-[1fr] opacity-100 z-10": isEditable,
            "grid-rows-[0fr] opacity-0 z-0 pointer-events-none": !isEditable,
          })}
        >
          <div className="min-w-0">
            <div className="mt-2 mb-1">
              <div className="relative">
                <Select
                  options={options}
                  value={selectedValues}
                  onChange={handleSelectChange}
                  multiple={true}
                  searchable={true}
                  placeholder="Select audio design attributes (e.g. female, low pitch)"
                  className="w-full"
                  dropdownClassName={dropdownClassName}
                  size={size}
                />
                <span
                  className={clsx(
                    "absolute -top-2 left-3 bg-base-100 px-1 text-[10px] leading-[1em] font-semibold text-primary/70 uppercase tracking-wide pointer-events-none transition-opacity duration-300 z-10",
                    {
                      "opacity-100": value,
                      "opacity-0": !value,
                    }
                  )}
                >
                  Audio Design
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Text Mode */}
        <div
          className={clsx("col-start-1 row-start-1 grid transition-all duration-300 min-w-0", {
            "grid-rows-[1fr] opacity-100 z-10": showTextMode,
            "grid-rows-[0fr] opacity-0 z-0 pointer-events-none": !showTextMode,
          })}
        >
          <div className="min-w-0">
            <div
              className="text-xs leading-relaxed text-base-content/70 cursor-text hover:text-base-content transition-colors px-1 py-1"
              onClick={onTextClick}
            >
              <span className="font-semibold text-primary/70 uppercase">Audio Design:</span> {value}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
