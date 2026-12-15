import React from 'react';

interface SimilarityMeterProps {
  label: string;
  percent?: number;
  large?: boolean;
}

/** Benzerlik yüzdesini büyük rakam ve dolan çubukla gösterir. */
export const SimilarityMeter: React.FC<SimilarityMeterProps> = ({ label, percent, large = false }) => {
  const value = Math.min(100, Math.max(0, percent || 0));

  return (
    <div>
      <p
        className={`font-display font-bold leading-none tabular-nums ${large ? 'text-5xl' : 'text-2xl'}`}
      >
        %{percent?.toFixed(1) || '0.0'}
      </p>
      <p className="mt-1 text-sm text-muted">{label}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink/10">
        <div className="h-full rounded-full bg-primary" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
};
