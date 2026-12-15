import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, X } from 'lucide-react';

type NoticeTone = 'ok' | 'bad' | 'wait';

interface NoticeProps {
  tone: NoticeTone;
  title?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  onClose?: () => void;
  className?: string;
  children?: React.ReactNode;
}

const TONES: Record<NoticeTone, { box: string; icon: React.ReactNode }> = {
  ok: { box: 'bg-ok-soft text-ok', icon: <CheckCircle2 className="h-5 w-5" /> },
  bad: { box: 'bg-bad-soft text-bad', icon: <AlertCircle className="h-5 w-5" /> },
  wait: { box: 'bg-wait-soft text-wait', icon: <AlertTriangle className="h-5 w-5" /> },
};

/** Sayfa içi bilgi, uyarı ve hata şeridi. */
export const Notice: React.FC<NoticeProps> = ({
  tone,
  title,
  icon,
  action,
  onClose,
  className = '',
  children,
}) => (
  <div
    role={tone === 'bad' ? 'alert' : 'status'}
    className={`flex items-start gap-3 rounded-2xl px-4 py-3.5 ${TONES[tone].box} ${className}`}
  >
    <span className="mt-0.5 flex-shrink-0">{icon ?? TONES[tone].icon}</span>
    <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="min-w-0 break-words">
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
      {action}
    </div>
    {onClose && (
      <button
        type="button"
        onClick={onClose}
        aria-label="Uyarıyı kapat"
        className="-m-1.5 flex-shrink-0 rounded-full p-1.5 hover:bg-ink/10"
      >
        <X className="h-5 w-5" />
      </button>
    )}
  </div>
);
