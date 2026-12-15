import React from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Başlığın sağındaki ek düğmeler */
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  /** Verilmezse pencere yalnızca içindeki düğmelerle kapanır */
  onClose?: () => void;
  /** Arka plana tıklayınca kapansın mı */
  closeOnBackdrop?: boolean;
  size?: 'sm' | 'md' | 'lg';
  children?: React.ReactNode;
}

const SIZES = {
  sm: 'max-w-md',
  md: 'max-w-2xl',
  lg: 'max-w-6xl',
};

/** Tüm pencerelerin ortak çerçevesi; telefonda ekranın altına yaslanır. */
export const Modal: React.FC<ModalProps> = ({
  title,
  subtitle,
  actions,
  footer,
  onClose,
  closeOnBackdrop = false,
  size = 'sm',
  children,
}) => (
  <div
    className="fixed inset-0 z-50 !mt-0 flex items-end justify-center bg-overlay/70 sm:items-center sm:p-6"
    onClick={closeOnBackdrop ? onClose : undefined}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-label={typeof title === 'string' ? title : undefined}
      onClick={(e) => e.stopPropagation()}
      className={`flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-ground text-ink shadow-2xl sm:rounded-3xl ${SIZES[size]}`}
    >
      <header className="flex items-start justify-between gap-4 px-6 pb-4 pt-6">
        <div className="min-w-0">
          <h2 className="text-2xl leading-tight">{title}</h2>
          {subtitle && <div className="mt-1 text-muted">{subtitle}</div>}
        </div>
        <div className="flex flex-shrink-0 items-center gap-2">
          {actions}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="-mr-2 inline-flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-soft hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">{children}</div>

      {footer && (
        <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4">
          {footer}
        </footer>
      )}
    </div>
  </div>
);
