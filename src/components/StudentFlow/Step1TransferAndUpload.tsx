import React from 'react';
import { AlertTriangle, ArrowRight, FileSearch, FileText, RotateCcw, UploadCloud } from 'lucide-react';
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
  onReset?: () => void;
}

const TRANSFER_OPTIONS: { value: TransferType; name: string; text: string }[] = [
  {
    value: 'LATERAL_TRANSFER',
    name: 'Yatay Geçiş',
    text: 'Tüm müfredattaki dersler seçilebilir.',
  },
  {
    value: 'VERTICAL_TRANSFER',
    name: 'Dikey Geçiş (DGS)',
    text: 'İlk 4 yarıyılın dersleri seçilebilir.',
  },
  {
    value: 'PREVIOUS_EDUCATION',
    name: 'Önceki Öğrenim',
    text: 'Seçilebilir dersler iki soruya göre belirlenir.',
  },
];

const getPreviousEducationText = (isGraduated: boolean | null, isAssociated: boolean | null) => {
  if (isGraduated && isAssociated) return 'İlk 4 yarıyılın ortak zorunlu dersleri listelenir.';
  if (isGraduated) return 'Yalnızca ortak zorunlu dersler listelenir.';
  if (isAssociated) return 'Yalnızca ilk 4 yarıyılın dersleri listelenir.';
  return 'Seçilebilir dersler bu iki soruya göre belirlenir.';
};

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
  onReset,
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

  const questionsOpen = transferType === 'PREVIOUS_EDUCATION';

  return (
    <div className="grid w-full grid-cols-1 gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
      <section className="flex flex-col">
        <div className="mb-3 flex min-h-9 items-center justify-between gap-4">
          <h2 className="text-2xl">Geçiş türü</h2>
          {academicYear && (
            <span className="text-muted tabular-nums">{academicYear} müfredatı</span>
          )}
        </div>

        <div
          role="radiogroup"
          aria-label="Geçiş türü"
          className="flex flex-1 flex-col gap-2 lg:min-h-[19.5rem]"
        >
          {TRANSFER_OPTIONS.map((option) => {
            const selected = transferType === option.value;
            const expanded = selected && questionsOpen;
            return (
              <div
                key={option.value}
                className={`flex flex-col justify-center rounded-panel transition-colors ${
                  selected ? 'bg-soft' : 'bg-panel hover:bg-soft/70'
                } ${expanded ? 'flex-[1_0_auto]' : questionsOpen ? 'flex-none' : 'flex-1'}`}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setTransferType(option.value)}
                  className={`flex w-full items-center gap-4 rounded-panel px-5 text-left ${
                    expanded ? 'pb-3 pt-4' : questionsOpen ? 'py-4 lg:py-3' : 'flex-1 py-4'
                  }`}
                >
                  <span
                    className={`h-6 w-6 flex-shrink-0 rounded-full border-2 transition-all ${
                      selected ? 'border-[7px] border-primary bg-ground' : 'border-control bg-ground'
                    }`}
                  />
                  <span className="min-w-0">
                    <span className="block font-display text-xl font-semibold leading-snug">
                      {option.name}
                    </span>
                    <span
                      className={`mt-0.5 block text-muted ${
                        questionsOpen && !selected ? 'lg:hidden' : ''
                      }`}
                    >
                      {expanded ? getPreviousEducationText(isGraduated, isAssociated) : option.text}
                    </span>
                  </span>
                </button>

                {expanded && (
                  <div className="grid items-center gap-x-4 gap-y-2 px-5 pb-4 sm:grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-1 xl:grid-cols-[auto_minmax(0,1fr)]">
                    <p className="font-medium">Mezuniyet *</p>
                    <Segmented
                      label="Mezuniyet durumu"
                      fill
                      onTint
                      value={isGraduated === null ? '' : String(isGraduated)}
                      onChange={(v) => setIsGraduated(v === 'true')}
                      options={[
                        { value: 'true', label: 'Mezun' },
                        { value: 'false', label: 'Mezun Değil' },
                      ]}
                    />
                    <p className="mt-2 font-medium sm:mt-0">Önceki program *</p>
                    <Segmented
                      label="Önceki program düzeyi"
                      fill
                      onTint
                      value={isAssociated === null ? '' : String(isAssociated)}
                      onChange={(v) => setIsAssociated(v === 'true')}
                      options={[
                        { value: 'true', label: 'Ön Lisans (2 yıl)' },
                        { value: 'false', label: 'Lisans (4 yıl)' },
                      ]}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col">
        <div className="mb-3 flex min-h-9 items-center justify-between gap-4">
          <h2 className="text-2xl">Transkript</h2>
          {onReset && (
            <Button
              type="button"
              variant="quiet"
              size="sm"
              onClick={onReset}
              icon={<RotateCcw className="h-4 w-4" />}
              className="-mr-3.5"
            >
              Formu Sıfırla
            </Button>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-3">
          <label
            htmlFor="transcript-file"
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className={`flex cursor-pointer items-center rounded-panel border-2 border-dashed px-5 transition-colors focus-within:border-primary hover:border-primary hover:bg-soft ${
              transcriptData
                ? 'gap-4 py-3 text-left'
                : 'min-h-[15rem] flex-1 flex-col justify-center gap-4 py-5 text-center lg:min-h-[9rem]'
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
                <FileText className="h-8 w-8 flex-shrink-0 text-ok" strokeWidth={1.75} />
                <span className="min-w-0 max-w-full">
                  <span className="block truncate text-lg font-semibold" title={transcriptFile.name}>
                    {transcriptFile.name}
                  </span>
                  <span className="block text-muted">
                    {(transcriptFile.size / 1024 / 1024).toFixed(2)} MB, değiştirmek için tıklayın
                  </span>
                </span>
              </>
            ) : (
              <>
                <UploadCloud className="h-12 w-12 flex-shrink-0 text-primary" strokeWidth={1.5} />
                <span>
                  <span className="block font-display text-xl font-semibold">
                    PDF’i buraya sürükleyin
                  </span>
                  <span className="mt-1 block text-muted">
                    ya da seçmek için tıklayın. En fazla 25 MB.
                  </span>
                </span>
              </>
            )}
          </label>

          {analyzeError && <Notice tone="bad">{analyzeError}</Notice>}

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

          {transcriptData && (
            <div className="flex flex-1 flex-col justify-between gap-4 rounded-panel bg-panel p-5">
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
                <p className="flex items-center gap-2 font-medium text-wait">
                  <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                  Önce geçiş türündeki iki soruyu yanıtlayın.
                </p>
              )}

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap-reverse sm:items-center sm:justify-between">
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
        </div>
      </section>
    </div>
  );
};
