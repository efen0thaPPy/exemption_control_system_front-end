import React, { useState } from 'react';
import { CheckCircle2, Copy, Check, ExternalLink, ArrowRight } from 'lucide-react';
import type { ApplicationUserResponseDto } from '../../types';

interface SuccessModalProps {
  data: ApplicationUserResponseDto;
  onTrack: (trackingCode: string) => void;
  onReset: () => void;
}

export const ApplicationSuccessModal: React.FC<SuccessModalProps> = ({
  data,
  onTrack,
  onReset,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(data.trackingCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 text-center space-y-5">
        <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>

        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Başvuru Kaydedildi
        </h2>

        {/* Tracking Code Card */}
        <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-4 text-left space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Takip Kodu
            </span>
            <span className="text-amber-600 dark:text-amber-400">
              Kodu saklayınız
            </span>
          </div>

          <div className="flex items-center justify-between bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3.5 py-2.5">
            <span className="font-mono text-xl font-bold text-brand-700 dark:text-brand-400 tracking-wider">
              {data.trackingCode}
            </span>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 px-3 py-1.5 rounded-md transition-colors border border-slate-200 dark:border-slate-700"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-700 dark:text-emerald-400">Kopyalandı</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Kopyala</span>
                </>
              )}
            </button>
          </div>

          {data.message && (
            <p className="text-xs text-slate-600 dark:text-slate-300 pt-0.5">
              {data.message}
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            onClick={() => onTrack(data.trackingCode)}
            className="w-full h-10 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-4 rounded-lg text-sm transition-colors shadow-sm flex items-center justify-center gap-2"
          >
            <span>Durumu Takip Et</span>
            <ExternalLink className="w-4 h-4" />
          </button>

          <button
            onClick={onReset}
            className="w-full h-10 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold px-4 rounded-lg text-sm transition-colors border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-2"
          >
            <span>Yeni Başvuru</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
