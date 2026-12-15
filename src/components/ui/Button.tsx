import React from 'react';
import { Spinner } from './Spinner';

type Variant = 'primary' | 'outline' | 'quiet' | 'danger';
type Size = 'md' | 'sm';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: React.ReactNode;
  /** true iken ikon yerine dönen gösterge çizilir */
  busy?: boolean;
}

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-primary-on enabled:hover:bg-primary-hover',
  outline: 'border border-control text-ink enabled:hover:border-primary enabled:hover:bg-soft',
  quiet: 'text-muted enabled:hover:bg-soft enabled:hover:text-ink',
  danger: 'bg-bad text-ground enabled:hover:opacity-90',
};

const SIZES: Record<Size, string> = {
  md: 'h-11 px-5 text-base',
  sm: 'h-9 px-3.5 text-sm',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon,
  busy = false,
  className = '',
  children,
  ...rest
}) => (
  <button
    {...rest}
    className={`inline-flex flex-shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
  >
    {busy ? <Spinner /> : icon}
    {children}
  </button>
);
