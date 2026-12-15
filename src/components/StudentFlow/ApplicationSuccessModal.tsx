import React, { useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import type { ApplicationUserResponseDto } from '../../types';
import { Button } from '../ui/Button';
import { ErciyesScene } from '../ui/Erciyes';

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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-overlay/80 sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Başvuru Kaydedildi"
        className="max-h-full w-full max-w-lg overflow-y-auto rounded-t-3xl bg-ground shadow-2xl sm:rounded-3xl"
      >
        <div className="bg-winter relative h-44 overflow-hidden">
          <ErciyesScene className="absolute bottom-0 right-0 h-40 w-auto max-w-none" />
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          <div>
            <h2 className="text-4xl leading-none">Başvuru kaydedildi</h2>
            <p className="mt-3 text-muted">
              Takip kodunuzu saklayın. Başvurunuzu yalnızca bu kodla sorgulayabilirsiniz.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-soft py-4 pl-5 pr-4">
            <span className="break-all font-display text-3xl font-bold leading-none tabular-nums text-primary">
              {data.trackingCode}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              icon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            >
              {copied ? 'Kopyalandı' : 'Kopyala'}
            </Button>
          </div>

          {data.message && <p>{data.message}</p>}

          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <Button onClick={() => onTrack(data.trackingCode)} className="flex-1">
              Durumu Takip Et
              <ArrowRight className="h-5 w-5" />
            </Button>
            <Button variant="outline" onClick={onReset} className="flex-1">
              Yeni Başvuru
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
