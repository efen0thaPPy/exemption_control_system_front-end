import React from 'react';

export type Tone = 'neutral' | 'brand' | 'ok' | 'bad' | 'wait';

const TONES: Record<Tone, string> = {
  neutral: 'bg-ink/[0.07] text-ink',
  brand: 'bg-soft text-primary',
  ok: 'bg-ok-soft text-ok',
  bad: 'bg-bad-soft text-bad',
  wait: 'bg-wait-soft text-wait',
};

interface TagProps {
  tone?: Tone;
  icon?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export const Tag: React.FC<TagProps> = ({ tone = 'neutral', icon, className = '', children }) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-sm font-medium tabular-nums ${TONES[tone]} ${className}`}
  >
    {icon}
    {children}
  </span>
);

/** Ders kodu ve takip kodu gibi kısa kimlikler. */
export const Code: React.FC<{ className?: string; children: React.ReactNode }> = ({
  className = '',
  children,
}) => (
  <span className={`whitespace-nowrap font-display font-semibold tabular-nums text-primary ${className}`}>
    {children}
  </span>
);
