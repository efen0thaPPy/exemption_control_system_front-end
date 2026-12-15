import React from 'react';

/** Bulunduğu metnin rengini alan dönen gösterge. */
export const Spinner: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <span
    aria-hidden="true"
    className={`inline-block flex-shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
  />
);

/** Sayfa veya bölüm yüklenirken gösterilen alan. */
export const LoadingBlock: React.FC<{ label: string }> = ({ label }) => (
  <div role="status" className="flex flex-col items-center gap-4 py-20 text-muted">
    <Spinner className="h-7 w-7 text-primary" />
    <p>{label}</p>
  </div>
);
