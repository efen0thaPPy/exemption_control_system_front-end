import React, { useState, useEffect } from 'react';
import { FileText, Search } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { exemptionApi } from '../../api/exemptionApi';
import { useAuth } from '../../context/AuthContext';
import { PdfViewerModal } from '../Common/PdfViewerModal';
import type { PdfPreviewRequest } from '../Common/PdfViewerModal';
import {
  getAssignedGradeLabel,
  getCourseTypeLabel,
  getTransferTypeLabel,
} from '../../types';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { Figures, PageHeader } from '../ui/Page';
import { ApplicationTag, ExemptionTag } from '../ui/StatusTag';
import { Code } from '../ui/Tag';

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

  return (
    <div className="w-full space-y-10">
      <PageHeader
        title="Başvuru sorgulama"
        description="Başvurunuzu gönderdiğinizde verilen takip kodunu girin."
      />

      <form onSubmit={handleSearch} className="flex max-w-3xl flex-col gap-3 sm:flex-row">
        <input
          type="text"
          aria-label="Takip kodu"
          placeholder="APP-A1B2C3D4"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="input h-16 flex-shrink-0 rounded-2xl sm:flex-1 px-5 font-display text-2xl font-semibold tabular-nums"
        />
        <Button
          type="submit"
          disabled={!searchInput.trim() || isLoading}
          busy={isLoading}
          icon={<Search className="h-5 w-5" />}
          className="h-16 px-8 text-lg"
        >
          Sorgula
        </Button>
      </form>

      {isError && (
        <Notice tone="bad" title="Başvuru Bulunamadı">
          <p>{(error as Error)?.message || 'Girilen takip koduna ait kayıt bulunamadı.'}</p>
        </Notice>
      )}

      {application && (
        <div className="space-y-8">
          <section className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <ApplicationTag status={application.applicationStatus} pendingLabel="İncelemede" />
                <Code>{application.trackingCode}</Code>
              </div>
              <h2 className="mt-3 break-words text-3xl">
                {application.student.firstName} {application.student.lastName}
              </h2>
              <p className="mt-1 text-lg text-muted">
                {application.student.university}
                {application.academicYear && `, ${application.academicYear} müfredatı`}
              </p>
            </div>

            {isStaff && (
              <Button
                variant="outline"
                icon={<FileText className="h-5 w-5" />}
                onClick={() =>
                  setPdfPreview({
                    title: `Transkript — ${application.student.firstName} ${application.student.lastName}`,
                    filename: `transkript-${application.trackingCode}.pdf`,
                    fetcher: () => exemptionApi.fetchTranscriptPdf(application.trackingCode),
                  })
                }
              >
                Transkript PDF
              </Button>
            )}
          </section>

          <Figures
            items={[
              {
                label: 'kabul edilen ders',
                value: `${application.selectedCourses.filter((c) => c.exemptionStatus === 'PASSED').length} / ${application.selectedCourses.length}`,
                tone: 'ok',
              },
              {
                label: 'atanan sınıf',
                value: getAssignedGradeLabel(application.assignedInfo?.assignedGrade),
              },
              ...(application.assignedInfo?.sumOfCredits != null
                ? [{ label: 'toplam AKTS', value: application.assignedInfo.sumOfCredits }]
                : []),
              { label: 'geçiş türü', value: getTransferTypeLabel(application.transferType) },
            ]}
          />

          <section className="space-y-4">
            <h2 className="text-2xl">Ders değerlendirme sonuçları</h2>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ders</th>
                  <th>Not</th>
                  <th>Hedef ders</th>
                  <th>Sonuç</th>
                  {isStaff && (
                    <th>
                      <span className="sr-only">İçerik belgesi</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {application.selectedCourses.map((c, idx) => (
                  <tr key={c.id ?? `${c.courseCode}-${idx}`}>
                    <td className="cell-title">
                      <div>
                        <p className="font-display text-lg font-semibold leading-snug">{c.courseName}</p>
                        <p className="flex flex-wrap gap-x-3 text-sm text-muted tabular-nums">
                          <Code>{c.courseCode}</Code>
                          <span>{c.ects} AKTS</span>
                          {c.courseType && <span>{getCourseTypeLabel(c.courseType)}</span>}
                        </p>
                      </div>
                    </td>
                    <td data-label="Not">
                      <span className="font-display text-lg font-bold">{c.grade || '-'}</span>
                    </td>
                    <td data-label="Hedef ders">
                      {c.targetCourseCode ? (
                        <Code>{c.targetCourseCode}</Code>
                      ) : (
                        <span className="font-medium text-wait">Eşleştirilmedi</span>
                      )}
                    </td>
                    <td data-label="Sonuç">
                      <ExemptionTag status={c.exemptionStatus} />
                    </td>
                    {isStaff && (
                      <td className="sm:text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={<FileText className="h-4 w-4" />}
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
                        >
                          İçerik PDF
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      <PdfViewerModal request={pdfPreview} onClose={() => setPdfPreview(null)} />
    </div>
  );
};
