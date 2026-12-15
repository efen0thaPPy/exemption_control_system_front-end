import React from 'react';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

interface SegmentedProps<T extends string> {
  label: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Seçenekler satırı eşit paylaşsın */
  fill?: boolean;
}

/** Birkaç seçenekten birini seçtiren bölmeli düğme. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  fill = false,
}: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex max-w-full gap-1 overflow-x-auto rounded-full bg-soft p-1 ${fill ? 'w-full' : 'w-fit'}`}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={`inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors ${
              fill ? 'flex-1' : 'flex-shrink-0'
            } ${selected ? 'bg-primary text-primary-on' : 'text-ink hover:bg-ink/[0.07]'}`}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
