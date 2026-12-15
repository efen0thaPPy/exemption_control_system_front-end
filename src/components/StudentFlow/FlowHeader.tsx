import React from 'react';
import { ErciyesScene } from '../ui/Erciyes';

const STEPS = [
  {
    name: 'Belge',
    title: 'İntibak başvurusu',
    text: 'Geçiş türünüzü seçin ve transkriptinizi yükleyin. Dersleriniz belgeden okunur.',
  },
  {
    name: 'Eşleştirme',
    title: 'Ders eşleştirme',
    text: 'Saydırmak istediğiniz dersleri Erciyes’teki karşılıklarıyla eşleştirin.',
  },
  {
    name: 'Gönderim',
    title: 'Son kontrol',
    text: 'Bilgileri gözden geçirin ve başvurunuzu komisyona gönderin.',
  },
] as const;

interface FlowHeaderProps {
  step: 1 | 2 | 3;
  action?: React.ReactNode;
}

/** Başvuru akışının başlığı: Erciyes'e tırmanan üç duraklı rota. */
export const FlowHeader: React.FC<FlowHeaderProps> = ({ step, action }) => {
  const current = STEPS[step - 1];

  return (
    <header className="bg-winter relative -mx-4 -mt-6 overflow-hidden text-white sm:mx-0 sm:mt-0 sm:rounded-3xl">
      <ErciyesScene
        step={step}
        className="absolute bottom-0 right-0 h-44 w-auto max-w-none lg:h-full"
      />

      <div
        className={`relative flex flex-col items-start gap-4 px-5 pb-44 pt-7 sm:px-9 sm:pt-9 lg:pb-9 ${
          step === 1 ? 'lg:min-h-[19rem]' : 'lg:min-h-[13rem]'
        }`}
      >
        <div className="max-w-sm">
          <p className="font-medium text-white/85">
            {step}. durak: {current.name}
          </p>
          <h1 className={`mt-1 leading-none ${step === 1 ? 'text-4xl sm:text-5xl' : 'text-4xl'}`}>
            {current.title}
          </h1>
          <p className="mt-3 text-lg leading-snug text-white/90">{current.text}</p>
        </div>
        {action}
      </div>
    </header>
  );
};
