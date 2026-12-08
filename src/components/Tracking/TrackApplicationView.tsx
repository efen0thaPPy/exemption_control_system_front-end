import React, { useState, useEffect } from 'react';
import { 
  Search, 
  FileText, 
  ExternalLink, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  GraduationCap, 
  ArrowRightLeft,
  BookOpenCheck,
  Award
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { exemptionApi } from '../../api/exemptionApi';
import { useAuth } from '../../context/AuthContext';
import { PdfViewerModal } from '../Common/PdfViewerModal';
import type { PdfPreviewRequest } from '../Common/PdfViewerModal';
import type { ExemptionStatus } from '../../types';
import {
  getAssignedGradeLabel,
  getCourseTypeLabel,
  getTransferTypeLabel,
} from '../../types';

interface TrackApplicationViewProps {
  initialTrackingCode?: string;
}

export const TrackApplicationView: React.FC<TrackApplicationViewProps> = ({
  initialTrackingCode = '',
}) => {
  const { trackingCode: paramCode } = useParams<{ trackingCode?: string }>();
  const navigate = useNavigate();
  const { isStaff } = useAuth();
  const [pdfPreview, setPdfPreview] = useState<PdfPreviewRequest | null>(null);

  const savedTrackingCode = sessionStorage.getItem('last_tracking_code') || '';
  const activeTrackingCode = paramCode || initialTrackingCode || savedTrackingCode || '';
  const [searchInput, setSearchInput] = useState(activeTrackingCode);

  useEffect(() => {
    if (activeTrackingCode) {
      sessionStorage.setItem('last_tracking_code', activeTrackingCode);
    }
  }, [activeTrackingCode]);

  const {
    data: application,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['application', activeTrackingCode],
    queryFn: () => exemptionApi.getApplication(activeTrackingCode),
    enabled: !!activeTrackingCode.trim(),
    retry: 1,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      navigate(`/sorgula/${searchInput.trim()}`);
    }
  };

  const getStatusBadge = (status: ExemptionStatus) => {
    switch (status) {
      case 'PASSED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Muaf (Kabul)
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            <XCircle className="w-3.5 h-3.5" />
            Reddedildi
          </span>
        );
      case 'PENDING':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Clock className="w-3.5 h-3.5" />
            İnceleniyor
          </span>
        );
    }
  };

  return (
    <div className="space-y-4 w-full">
      {/* Search Card */}
      <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3.5">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Başvuru Sorgulama
        </h1>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Takip Kodu (Örn: APP-A1B2C3D4)"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full h-10 pl-10 pr-4 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>
          <button
            type="submit"
            disabled={!searchInput.trim() || isLoading}
            className="h-10 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-6 rounded-lg text-sm transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            <span>Sorgula</span>
          </button>
        </form>
      </div>

      {/* Error */}
      {isError && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0" />
          <div>
            <p className="font-semibold">Başvuru Bulunamadı</p>
            <p className="text-rose-700 dark:text-rose-300 mt-0.5">
              {(error as Error)?.message || 'Girilen takip koduna ait kayıt bulunamadı.'}
            </p>
          </div>
        </div>
      )}

      {/* Result */}
      {application && (
        <div className="space-y-4">
          {/* Header Banner */}
          <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-sm font-bold bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 px-2.5 py-0.5 rounded-md">
                  {application.trackingCode}
                </span>
                <span
                  className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                    application.applicationStatus === 'CONCLUDED'
                      ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                  }`}
                >
                  {application.applicationStatus === 'CONCLUDED' ? 'Sonuçlandı' : 'İncelemede'}
                </span>
                {application.assignedInfo?.assignedGrade && (
                  <span className="text-xs px-2.5 py-0.5 rounded-md font-semibold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800 inline-flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>{getAssignedGradeLabel(application.assignedInfo.assignedGrade)}</span>
                  </span>
                )}
                {application.assignedInfo?.sumOfCredits != null && (
                  <span className="text-xs px-2.5 py-0.5 rounded-md font-semibold bg-sky-50 dark:bg-sky-950/70 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800 tabular-nums">
                    {application.assignedInfo.sumOfCredits} AKTS
                  </span>
                )}
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {application.student.firstName} {application.student.lastName}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {application.student.university}
                {application.academicYear && ` • ${application.academicYear}`}
              </p>
            </div>

            {isStaff && (
              <button
                type="button"
                onClick={() =>
                  setPdfPreview({
                    title: `Transkript — ${application.student.firstName} ${application.student.lastName}`,
                    filename: `transkript-${application.trackingCode}.pdf`,
                    fetcher: () => exemptionApi.fetchTranscriptPdf(application.trackingCode),
                  })
                }
                className="h-9 inline-flex items-center gap-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold px-4 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors self-start md:self-auto"
              >
                <FileText className="w-4 h-4 text-slate-500" />
                <span>Transkript PDF</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </button>
            )}
          </div>

          {/* Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-3 shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center flex-shrink-0">
                {application.transferType === 'LATERAL_TRANSFER' ? (
                  <ArrowRightLeft className="w-5 h-5" />
                ) : application.transferType === 'PREVIOUS_EDUCATION' ? (
                  <BookOpenCheck className="w-5 h-5" />
                ) : (
                  <GraduationCap className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-400 uppercase">Geçiş Türü</p>
                <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                  {getTransferTypeLabel(application.transferType)}
                </p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-3 shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center flex-shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase">Atanan Sınıf</p>
                <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  {getAssignedGradeLabel(application.assignedInfo?.assignedGrade)}
                </p>
                {application.assignedInfo?.sumOfCredits != null && (
                  <p className="text-xs font-semibold text-sky-700 dark:text-sky-300 tabular-nums">
                    Toplam {application.assignedInfo.sumOfCredits} AKTS
                  </p>
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-3 shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center justify-center flex-shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase">Toplam Ders</p>
                <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tabular-nums">
                  {application.selectedCourses.length} Ders
                </p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-3 shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase">Kabul Edilen</p>
                <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tabular-nums">
                  {application.selectedCourses.filter((c) => c.exemptionStatus === 'PASSED').length} / {application.selectedCourses.length}
                </p>
              </div>
            </div>
          </div>

          {/* Courses Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Ders Değerlendirme Sonuçları
              </h3>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {application.selectedCourses.map((c, idx) => (
                <div
                  key={c.id ?? `${c.courseCode}-${idx}`}
                  className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-3.5 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                        {c.courseCode}
                      </span>
                      <h4 className="font-semibold text-slate-900 dark:text-white text-base">
                        {c.courseName}
                      </h4>
                    </div>

                    <div className="flex items-center gap-2.5 text-sm text-slate-500 dark:text-slate-400 flex-wrap tabular-nums">
                      <span>AKTS: <strong className="text-slate-800 dark:text-slate-200">{c.ects}</strong></span>
                      {c.grade && (
                        <>
                          <span>•</span>
                          <span>Not: <strong className="font-mono text-slate-800 dark:text-slate-200">{c.grade}</strong></span>
                        </>
                      )}
                      {c.courseType && (
                        <>
                          <span>•</span>
                          <span>{getCourseTypeLabel(c.courseType)}</span>
                        </>
                      )}
                      <span>•</span>
                      <span className="text-slate-400">Hedef:</span>
                      <span
                        className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
                          c.targetCourseCode
                            ? 'text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/60'
                            : 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60'
                        }`}
                      >
                        {c.targetCourseCode || 'Eşleştirilmedi'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 self-start md:self-center">
                    {isStaff && (
                      <button
                        type="button"
                        onClick={() =>
                          setPdfPreview({
                            title: `Ders İçeriği — ${c.courseCode} ${c.courseName}`,
                            filename: `ders-icerigi-${application.trackingCode}-${c.courseCode}.pdf`,
                            fetcher: () =>
                              exemptionApi.fetchCourseContentPdf(
                                application.trackingCode,
                                c.id ?? idx + 1
                              ),
                          })
                        }
                        className="h-8 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3 rounded-lg inline-flex items-center gap-1.5 transition-colors border border-slate-200 dark:border-slate-700"
                      >
                        <FileText className="w-3.5 h-3.5 text-slate-500" />
                        <span>İçerik PDF</span>
                      </button>
                    )}
                    {getStatusBadge(c.exemptionStatus)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <PdfViewerModal request={pdfPreview} onClose={() => setPdfPreview(null)} />
    </div>
  );
};
