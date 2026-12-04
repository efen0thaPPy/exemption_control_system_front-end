import React, { useRef } from 'react';
import { 
  UploadCloud, 
  FileText, 
  AlertCircle, 
  CheckCircle2, 
  ArrowRight,
  School,
  User,
  ArrowRightLeft,
  GraduationCap,
  Calendar,
  FileSearch,
  BookOpenCheck
} from 'lucide-react';
import type { TranscriptDto, TransferType } from '../../types';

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
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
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
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch w-full">
      {/* Left Column: Transfer Type */}
      <section className="bg-white dark:bg-slate-900/95 rounded-2xl p-6 border border-slate-200/90 dark:border-slate-800 shadow-sm dark:shadow-none dark:ring-1 dark:ring-white/[0.04] flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Geçiş Türü
          </h2>

          {academicYear && (
            <div className="flex items-center gap-1.5 text-sm font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
              <Calendar className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <span>{academicYear}</span>
            </div>
          )}
        </div>

        <div className="space-y-3 flex-1">
          {/* Lateral Transfer */}
          <button
            type="button"
            onClick={() => setTransferType('LATERAL_TRANSFER')}
            className={`w-full text-left rounded-xl p-4 border transition-all flex items-center justify-between gap-3 ${
              transferType === 'LATERAL_TRANSFER'
                ? 'border-brand-600 dark:border-brand-400 bg-brand-50/70 dark:bg-brand-950/60 ring-1 ring-brand-600/20 dark:ring-brand-400/25 shadow-sm'
                : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50/40 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800/70'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                  transferType === 'LATERAL_TRANSFER'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700'
                }`}
              >
                <ArrowRightLeft className="w-5 h-5" />
              </div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="font-semibold text-slate-900 dark:text-white text-base">
                  Yatay Geçiş
                </span>
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                  Tüm Müfredat
                </span>
              </div>
            </div>

            <div
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                transferType === 'LATERAL_TRANSFER'
                  ? 'border-brand-600 dark:border-brand-400 bg-brand-600 dark:bg-brand-500'
                  : 'border-slate-300 dark:border-slate-500'
              }`}
            >
              {transferType === 'LATERAL_TRANSFER' && (
                <div className="w-2 h-2 rounded-full bg-white" />
              )}
            </div>
          </button>

          {/* Vertical Transfer */}
          <button
            type="button"
            onClick={() => setTransferType('VERTICAL_TRANSFER')}
            className={`w-full text-left rounded-xl p-4 border transition-all flex items-center justify-between gap-3 ${
              transferType === 'VERTICAL_TRANSFER'
                ? 'border-brand-600 dark:border-brand-400 bg-brand-50/70 dark:bg-brand-950/60 ring-1 ring-brand-600/20 dark:ring-brand-400/25 shadow-sm'
                : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50/40 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800/70'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                  transferType === 'VERTICAL_TRANSFER'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700'
                }`}
              >
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="font-semibold text-slate-900 dark:text-white text-base">
                  Dikey Geçiş (DGS)
                </span>
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  İlk 4 Yarıyıl
                </span>
              </div>
            </div>

            <div
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                transferType === 'VERTICAL_TRANSFER'
                  ? 'border-brand-600 dark:border-brand-400 bg-brand-600 dark:bg-brand-500'
                  : 'border-slate-300 dark:border-slate-500'
              }`}
            >
              {transferType === 'VERTICAL_TRANSFER' && (
                <div className="w-2 h-2 rounded-full bg-white" />
              )}
            </div>
          </button>

          {/* Previous Education */}
          <button
            type="button"
            onClick={() => setTransferType('PREVIOUS_EDUCATION')}
            className={`w-full text-left rounded-xl p-4 border transition-all flex items-center justify-between gap-3 ${
              transferType === 'PREVIOUS_EDUCATION'
                ? 'border-brand-600 dark:border-brand-400 bg-brand-50/70 dark:bg-brand-950/60 ring-1 ring-brand-600/20 dark:ring-brand-400/25 shadow-sm'
                : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50/40 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800/70'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                  transferType === 'PREVIOUS_EDUCATION'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700'
                }`}
              >
                <BookOpenCheck className="w-5 h-5" />
              </div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="font-semibold text-slate-900 dark:text-white text-base">
                  Önceki Öğrenim
                </span>
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                  Koşullu Filtre
                </span>
              </div>
            </div>

            <div
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                transferType === 'PREVIOUS_EDUCATION'
                  ? 'border-brand-600 dark:border-brand-400 bg-brand-600 dark:bg-brand-500'
                  : 'border-slate-300 dark:border-slate-500'
              }`}
            >
              {transferType === 'PREVIOUS_EDUCATION' && (
                <div className="w-2 h-2 rounded-full bg-white" />
              )}
            </div>
          </button>

          {/* Conditional Required Fields for PREVIOUS_EDUCATION */}
          {transferType === 'PREVIOUS_EDUCATION' && (
            <div className="rounded-xl p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/90 space-y-4">
              {/* isGraduated */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    Mezuniyet Durumu <span className="text-rose-500">*</span>
                  </label>
                  {isGraduated === true && (
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-800">
                      Sadece Ortak Zorunlu
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsGraduated(true)}
                    className={`h-11 px-3 rounded-lg text-sm font-semibold border transition-all ${
                      isGraduated === true
                        ? 'border-brand-600 dark:border-brand-400 bg-brand-600 text-white shadow-sm'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-100 hover:border-brand-500 dark:hover:border-brand-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    Mezun
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsGraduated(false)}
                    className={`h-11 px-3 rounded-lg text-sm font-semibold border transition-all ${
                      isGraduated === false
                        ? 'border-brand-600 dark:border-brand-400 bg-brand-600 text-white shadow-sm'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-100 hover:border-brand-500 dark:hover:border-brand-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    Mezun Değil
                  </button>
                </div>
              </div>

              {/* isAssociated */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    Önceki Program Düzeyi <span className="text-rose-500">*</span>
                  </label>
                  {isAssociated === true && (
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950/80 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800">
                      İlk 4 Yarıyıl
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsAssociated(true)}
                    className={`h-11 px-3 rounded-lg text-sm font-semibold border transition-all ${
                      isAssociated === true
                        ? 'border-brand-600 dark:border-brand-400 bg-brand-600 text-white shadow-sm'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-100 hover:border-brand-500 dark:hover:border-brand-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    Ön Lisans (2 Yıllık)
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAssociated(false)}
                    className={`h-11 px-3 rounded-lg text-sm font-semibold border transition-all ${
                      isAssociated === false
                        ? 'border-brand-600 dark:border-brand-400 bg-brand-600 text-white shadow-sm'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-100 hover:border-brand-500 dark:hover:border-brand-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    Lisans (4 Yıllık)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Right Column: Transcript Upload */}
      <section className="bg-white dark:bg-slate-900/95 rounded-2xl p-6 border border-slate-200/90 dark:border-slate-800 shadow-sm dark:shadow-none dark:ring-1 dark:ring-white/[0.04] flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Transkript PDF
          </h2>
          {transcriptFile && (
            <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              {(transcriptFile.size / 1024 / 1024).toFixed(2)} MB
            </span>
          )}
        </div>

        {/* Upload Dropzone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center w-full ${
            transcriptData ? 'min-h-[9.5rem]' : 'flex-1 min-h-[14rem]'
          } ${
            transcriptFile
              ? 'border-emerald-500 dark:border-emerald-500/80 bg-emerald-50/40 dark:bg-emerald-950/25'
              : 'border-slate-300 dark:border-slate-600/80 hover:border-brand-500 dark:hover:border-brand-400 bg-slate-50/70 dark:bg-slate-800/35 hover:bg-white dark:hover:bg-slate-800/65'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            className="hidden"
          />

          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-3.5 border ${
              transcriptFile
                ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                : 'bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 border-brand-200/80 dark:border-brand-800/70'
            }`}
          >
            {transcriptFile ? (
              <FileText className="w-7 h-7" />
            ) : (
              <UploadCloud className="w-7 h-7" />
            )}
          </div>

          {transcriptFile ? (
            <div className="space-y-1.5">
              <p className="text-base font-semibold text-slate-900 dark:text-white break-all">
                {transcriptFile.name}
              </p>
              <p className="text-sm text-brand-600 dark:text-brand-400 font-semibold">
                Değiştirmek için tıklayın
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <p className="text-base font-semibold text-slate-900 dark:text-white">
                PDF Yükle / Sürükle
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                PDF • Maks. 25 MB
              </p>
            </div>
          )}
        </div>

        {/* Trigger Extraction Button */}
        {transcriptFile && !transcriptData && (
          <div className="flex justify-end">
            <button
              onClick={onAnalyzeTranscript}
              disabled={isAnalyzing}
              className="w-full sm:w-auto h-10 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-6 rounded-lg text-sm transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isAnalyzing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Okunuyor...</span>
                </>
              ) : (
                <>
                  <FileSearch className="w-4 h-4" />
                  <span>Transkripti Oku</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Error message */}
        {analyzeError && (
          <div className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 flex items-center gap-2.5 text-sm font-medium">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0" />
            <span>{analyzeError}</span>
          </div>
        )}

        {/* Analyzed Result Summary */}
        {transcriptData && (
          <div className="border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/20 rounded-xl p-4 space-y-3.5">
            <div className="flex items-center justify-between pb-2.5 border-b border-emerald-200/60 dark:border-emerald-800/60">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Transkript Okundu</span>
              </div>
              <button
                onClick={onAnalyzeTranscript}
                disabled={isAnalyzing}
                className="text-xs text-emerald-700 dark:text-emerald-300 hover:underline font-semibold"
              >
                Yeniden Oku
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-emerald-100 dark:border-slate-800 flex items-center gap-2.5">
                <User className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-slate-400 font-medium">Öğrenci</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {transcriptData.firstName} {transcriptData.lastName}
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-emerald-100 dark:border-slate-800 flex items-center gap-2.5">
                <School className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-slate-400 font-medium">Üniversite</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {transcriptData.university}
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-emerald-100 dark:border-slate-800 flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <div>
                  <p className="text-xs text-slate-400 font-medium">Ders Sayısı</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                    {transcriptData.transcriptCourses?.length || 0} Ders
                  </p>
                </div>
              </div>
            </div>

            {isPrevEduIncomplete && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-sm font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                <span>Mezuniyet ve ön lisans seçeneklerini belirleyiniz.</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                onClick={onNext}
                disabled={isPrevEduIncomplete}
                className="w-full sm:w-auto h-10 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-6 rounded-lg text-sm transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>Ders Seçimine Geç</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
