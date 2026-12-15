import React from 'react';
import { ArrowRight, FileSearch, FileText, UploadCloud } from 'lucide-react';
import type { TranscriptDto, TransferType } from '../../types';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { Segmented } from '../ui/Segmented';

interface Step1Props {
  transferType: TransferType;
  setTransferType: (t: TransferType) => void;
  isGraduated: boolean | null;
  setIsGraduated: (v: boolean | null) => void;
  isAssociated: boolean | null;
  setIsAssociated: (v: boolean | null) => void;
  academicYear?: string;
  transcriptFile: File | null;
  setTranscriptFile: (f: File | null) => void;
  transcriptData: TranscriptDto | null;
  setTranscriptData: (d: TranscriptDto | null) => void;
  onAnalyzeTranscript: () => void;
  isAnalyzing: boolean;
  analyzeError: string | null;
  onNext: () => void;
}

const TRANSFER_OPTIONS: { value: TransferType; name: string; text: string }[] = [
  {
    value: 'LATERAL_TRANSFER',
    name: 'Yatay Geçiş',
    text: 'Hedef dersler tüm müfredattan seçilir.',
  },
  {
    value: 'VERTICAL_TRANSFER',
    name: 'Dikey Geçiş (DGS)',
    text: 'Hedef dersler ilk 4 yarıyıldan seçilir.',
  },
  {
    value: 'PREVIOUS_EDUCATION',
    name: 'Önceki Öğrenim',
    text: 'Hedef dersler mezuniyet ve program düzeyine göre süzülür.',
  },
];

export const Step1TransferAndUpload: React.FC<Step1Props> = ({
  transferType,
  setTransferType,
  isGraduated,
  setIsGraduated,
  isAssociated,
  setIsAssociated,
  academicYear,
  transcriptFile,
  setTranscriptFile,
  transcriptData,
  onAnalyzeTranscript,
  isAnalyzing,
  analyzeError,
  onNext,
}) => {
  const isPrevEduIncomplete =
    transferType === 'PREVIOUS_EDUCATION' && (isGraduated === null || isAssociated === null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type !== 'application/pdf') {
        alert('Lütfen geçerli bir PDF dosyası seçiniz.');
        return;
      }
      setTranscriptFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type !== 'application/pdf') {
        alert('Lütfen geçerli bir PDF dosyası seçiniz.');
        return;
      }
      setTranscriptFile(file);
    }
  };

  return (
    <div className="grid w-full grid-cols-1 items-start gap-x-14 gap-y-10 lg:grid-cols-2">
      {/* Geçiş türü */}
      <section>
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className="text-2xl">Geçiş türü</h2>
          {academicYear && (
            <span className="text-muted tabular-nums">{academicYear} müfredatı</span>
          )}
        </div>

        <div role="radiogroup" aria-label="Geçiş türü" className="space-y-2">
          {TRANSFER_OPTIONS.map((option) => {
            const selected = transferType === option.value;
            return (
              <div
                key={option.value}
                className={`rounded-panel transition-colors ${
                  selected ? 'bg-soft' : 'bg-panel hover:bg-soft/70'
                }`}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setTransferType(option.value)}
                  className="flex w-full items-start gap-4 rounded-panel p-5 text-left"
                >
                  <span
                    className={`mt-0.5 h-6 w-6 flex-shrink-0 rounded-full border-2 transition-all ${
                      selected ? 'border-[7px] border-primary bg-ground' : 'border-control bg-ground'
                    }`}
                  />
                  <span className="min-w-0">
                    <span className="block font-display text-xl font-semibold leading-snug">
                      {option.name}
                    </span>
                    <span className="mt-0.5 block text-muted">{option.text}</span>
                  </span>
                </button>

                {/* Önceki öğrenim seçiliyken zorunlu iki soru */}
                {selected && option.value === 'PREVIOUS_EDUCATION' && (
                  <div className="space-y-5 px-5 pb-6 sm:pl-[3.75rem]">
                    <div className="space-y-2">
                      <p className="font-medium">Mezuniyet durumunuz *</p>
                      <Segmented
                        label="Mezuniyet durumu"
                        fill
                        value={isGraduated === null ? '' : String(isGraduated)}
                        onChange={(v) => setIsGraduated(v === 'true')}
                        options={[
                          { value: 'true', label: 'Mezun' },
                          { value: 'false', label: 'Mezun Değil' },
                        ]}
                      />
                      {isGraduated === true && (
                        <p className="text-sm text-muted">Yalnızca ortak zorunlu dersler listelenir.</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <p className="font-medium">Önceki program düzeyi *</p>
                      <Segmented
                        label="Önceki program düzeyi"
                        fill
                        value={isAssociated === null ? '' : String(isAssociated)}
                        onChange={(v) => setIsAssociated(v === 'true')}
                        options={[
                          { value: 'true', label: 'Ön Lisans (2 Yıllık)' },
                          { value: 'false', label: 'Lisans (4 Yıllık)' },
                        ]}
                      />
                      {isAssociated === true && (
                        <p className="text-sm text-muted">Yalnızca ilk 4 yarıyılın dersleri listelenir.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Transkript */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-2xl">Transkript</h2>
          {transcriptFile && (
            <span className="text-muted tabular-nums">
              {(transcriptFile.size / 1024 / 1024).toFixed(2)} MB
            </span>
          )}
        </div>

        <label
          htmlFor="transcript-file"
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center justify-center gap-4 rounded-panel border-2 border-dashed px-6 text-center transition-colors focus-within:border-primary hover:border-primary hover:bg-soft ${
            transcriptData ? 'py-6' : 'min-h-[17rem] py-10'
          } ${transcriptFile ? 'border-ok bg-ok-soft' : 'border-control'}`}
        >
          <input
            id="transcript-file"
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            className="sr-only"
          />
          {transcriptFile ? (
            <>
              <FileText className="h-9 w-9 text-ok" strokeWidth={1.75} />
              <span>
                <span className="block break-all text-lg font-semibold">{transcriptFile.name}</span>
                <span className="mt-1 block text-muted">Değiştirmek için tıklayın</span>
              </span>
            </>
          ) : (
            <>
              <UploadCloud className="h-12 w-12 text-primary" strokeWidth={1.5} />
              <span>
                <span className="block font-display text-xl font-semibold">
                  PDF’i buraya sürükleyin
                </span>
                <span className="mt-1 block text-muted">ya da seçmek için tıklayın. En fazla 25 MB.</span>
              </span>
            </>
          )}
        </label>

        {transcriptFile && !transcriptData && (
          <Button
            onClick={onAnalyzeTranscript}
            disabled={isAnalyzing}
            busy={isAnalyzing}
            icon={<FileSearch className="h-5 w-5" />}
            className="w-full"
          >
            {isAnalyzing ? 'Okunuyor...' : 'Transkripti Oku'}
          </Button>
        )}

        {analyzeError && <Notice tone="bad">{analyzeError}</Notice>}

        {/* Okunan transkriptin özeti */}
        {transcriptData && (
          <div className="rounded-panel bg-panel p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="break-words font-display text-2xl font-bold leading-tight">
                  {transcriptData.firstName} {transcriptData.lastName}
                </p>
                <p className="mt-1 text-muted">{transcriptData.university}</p>
              </div>
              <p className="flex-shrink-0 text-right leading-none">
                <span className="block font-display text-4xl font-bold tabular-nums">
                  {transcriptData.transcriptCourses?.length || 0}
                </span>
                <span className="text-sm text-muted">ders okundu</span>
              </p>
            </div>

            {isPrevEduIncomplete && (
              <Notice tone="wait" className="mt-5">
                Mezuniyet ve ön lisans seçeneklerini belirleyiniz.
              </Notice>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <Button
                variant="quiet"
                onClick={onAnalyzeTranscript}
                disabled={isAnalyzing}
                busy={isAnalyzing}
                className="sm:-ml-5"
              >
                Yeniden Oku
              </Button>
              <Button onClick={onNext} disabled={isPrevEduIncomplete}>
                Ders Seçimine Geç
                <ArrowRight className="h-5 w-5" />
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
