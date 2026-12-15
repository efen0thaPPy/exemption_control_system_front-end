import React from 'react';
import { Search, UploadCloud } from 'lucide-react';

interface FieldProps {
  label: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** Etiket + form elemanı. Etiket, htmlFor ile eşlenen elemana bağlanır. */
export const Field: React.FC<FieldProps> = ({ label, htmlFor, hint, className = '', children }) => (
  <div className={`min-w-0 space-y-1.5 ${className}`}>
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <label htmlFor={htmlFor} className="font-medium text-ink">
        {label}
      </label>
      {hint && <span className="text-muted tabular-nums">{hint}</span>}
    </div>
    {children}
  </div>
);

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onChange,
  placeholder,
  className = '',
}) => (
  <div className={`relative min-w-0 ${className}`}>
    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className="input pl-11"
    />
  </div>
);

interface PdfPickerProps {
  id: string;
  file: File | null;
  onSelect: (file: File) => void;
  required?: boolean;
}

/** Tek PDF seçtiren kesik çizgili alan. */
export const PdfPicker: React.FC<PdfPickerProps> = ({ id, file, onSelect, required }) => (
  <label
    htmlFor={id}
    className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors focus-within:border-primary hover:border-primary hover:bg-soft ${
      file ? 'border-ok bg-ok-soft text-ok' : 'border-control text-muted'
    }`}
  >
    <input
      id={id}
      type="file"
      accept="application/pdf"
      required={required}
      className="sr-only"
      onChange={(e) => {
        if (e.target.files && e.target.files[0]) {
          onSelect(e.target.files[0]);
        }
      }}
    />
    <UploadCloud className="h-6 w-6" />
    <span className="max-w-full break-all font-medium">
      {file
        ? `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`
        : 'PDF seçmek için tıklayınız'}
    </span>
  </label>
);
