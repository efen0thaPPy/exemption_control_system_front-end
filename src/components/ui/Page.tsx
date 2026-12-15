import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, description, actions }) => (
  <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
    <div className="min-w-0">
      <h1 className="text-4xl leading-none sm:text-5xl">{title}</h1>
      {description && <div className="mt-3 max-w-2xl text-lg text-muted">{description}</div>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </header>
);

export interface Figure {
  label: string;
  value: React.ReactNode;
  tone?: 'ink' | 'ok' | 'bad' | 'wait';
}

const FIGURE_TONES = {
  ink: 'text-ink',
  ok: 'text-ok',
  bad: 'text-bad',
  wait: 'text-wait',
};

/** Yan yana büyük rakamlar; kart yerine tek bir şerit. */
export const Figures: React.FC<{ items: Figure[] }> = ({ items }) => (
  <dl className="grid grid-cols-2 gap-x-6 gap-y-5 rounded-panel bg-panel px-6 py-5 sm:flex sm:flex-wrap sm:gap-x-14">
    {items.map((item) => (
      <div key={item.label} className="flex min-w-0 flex-col-reverse justify-end">
        <dt className="text-sm text-muted">{item.label}</dt>
        <dd
          className={`font-display text-3xl font-bold leading-tight tabular-nums ${FIGURE_TONES[item.tone ?? 'ink']}`}
        >
          {item.value}
        </dd>
      </div>
    ))}
  </dl>
);

/** Liste boşken ya da yüklenemediğinde gösterilen alan. */
export const EmptyState: React.FC<{ action?: React.ReactNode; children: React.ReactNode }> = ({
  action,
  children,
}) => (
  <div className="flex flex-col items-center gap-4 rounded-panel bg-panel px-6 py-16 text-center text-muted">
    <div className="max-w-md">{children}</div>
    {action}
  </div>
);
