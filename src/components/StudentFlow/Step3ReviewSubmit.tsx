import React from 'react';
import { ArrowLeft, FileCheck2, Send } from 'lucide-react';
import type {
  ErciyesCourseResponseDto,
  SelectedCourseRequestDto,
  TranscriptDto,
  TransferType
} from '../../types';
import { getCourseTypeLabel, getTransferTypeLabel, isPassingGrade } from '../../types';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { Code } from '../ui/Tag';

interface Step3Props {
  transcriptData: TranscriptDto;
  transcriptFile: File;
  transferType: TransferType;
  isGraduated?: boolean | null;
  isAssociated?: boolean | null;
  academicYear?: string;
  selectedCourses: SelectedCourseRequestDto[];
  courseFiles: Record<string, File>;
  combinedCourseFile: File | null;
  erciyesCourses: ErciyesCourseResponseDto[];
  onBack: () => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  submitError: string | null;
}

const SummaryRow: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="min-w-0">
    <dt className="text-sm text-muted">{label}</dt>
    <dd className="mt-0.5 break-words font-medium">{children}</dd>
  </div>
);

export const Step3ReviewSubmit: React.FC<Step3Props> = ({
  transcriptData,
  transcriptFile,
  transferType,
  isGraduated,
  isAssociated,
  academicYear,
  selectedCourses,
  courseFiles,
  combinedCourseFile,
  erciyesCourses,
  onBack,
  onSubmit,
  isSubmitting,
  submitError,
}) => {
  const totalAkts = selectedCourses.reduce((sum, c) => sum + (c.ects || 0), 0);
  const hasFailingCourse = selectedCourses.some((c) => !isPassingGrade(c.grade));

  const getTargetCourseInfo = (code: string) => {
    return erciyesCourses.find((c) => c.courseCode === code);
  };

  return (
    <div className="w-full space-y-10">
      <section className="grid gap-8 rounded-panel bg-panel p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <h2 className="break-words text-3xl">
            {transcriptData.firstName} {transcriptData.lastName}
          </h2>
          <p className="mt-1 text-lg text-muted">{transcriptData.university}</p>

          <dl className="mt-6 grid grid-cols-1 gap-x-10 gap-y-4 sm:grid-cols-2">
            <SummaryRow label="Geçiş türü">{getTransferTypeLabel(transferType)}</SummaryRow>
            {transferType === 'PREVIOUS_EDUCATION' && (
              <>
                <SummaryRow label="Mezuniyet">{isGraduated ? 'Mezun' : 'Mezun Değil'}</SummaryRow>
                <SummaryRow label="Program düzeyi">
                  {isAssociated ? 'Ön Lisans (2 Yıllık)' : 'Lisans (4 Yıllık)'}
                </SummaryRow>
              </>
            )}
            {academicYear && (
              <SummaryRow label="Müfredat yılı">{academicYear} (otomatik)</SummaryRow>
            )}
            <SummaryRow label="Transkript">{transcriptFile.name}</SummaryRow>
          </dl>
        </div>

        <dl className="flex gap-10 lg:flex-col lg:gap-5 lg:text-right">
          <div className="flex flex-col-reverse justify-end">
            <dt className="text-muted">ders</dt>
            <dd className="font-display text-6xl font-bold leading-none tabular-nums">
              {selectedCourses.length}
            </dd>
          </div>
          <div className="flex flex-col-reverse justify-end">
            <dt className="text-muted">toplam AKTS</dt>
            <dd className="font-display text-6xl font-bold leading-none tabular-nums">{totalAkts}</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl">Seçilen dersler ve eşleştirmeler</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Kaynak ders</th>
              <th>Not</th>
              <th>Tür</th>
              <th>Hedef Erciyes dersi</th>
              <th>İçerik belgesi</th>
            </tr>
          </thead>
          <tbody>
            {selectedCourses.map((course) => {
              const targetObj = getTargetCourseInfo(course.targetCourseCode);
              const file = courseFiles[course.courseCode] ?? combinedCourseFile;
              const passing = isPassingGrade(course.grade);

              return (
                <tr key={course.courseCode}>
                  <td className="cell-title">
                    <div>
                      <p className="font-display font-semibold">{course.courseName}</p>
                      <p className="flex flex-wrap gap-x-3 text-sm text-muted tabular-nums">
                        <Code>{course.courseCode}</Code>
                        <span>{course.ects} AKTS</span>
                        {course.semester && <span>{course.semester}</span>}
                      </p>
                    </div>
                  </td>
                  <td data-label="Not">
                    {course.grade && (
                      <span className={`font-display text-lg font-bold ${passing ? 'text-ok' : 'text-bad'}`}>
                        {course.grade}
                        {!passing && ' (Başarısız)'}
                      </span>
                    )}
                  </td>
                  <td data-label="Tür">
                    {course.courseType
                      ? getCourseTypeLabel(course.courseType)
                      : targetObj
                      ? `${getCourseTypeLabel(targetObj.courseType)} (Oto)`
                      : 'Otomatik'}
                  </td>
                  <td data-label="Hedef">
                    {targetObj ? (
                      <div className="min-w-0">
                        <p className="font-display font-semibold">{targetObj.courseName}</p>
                        <p className="flex flex-wrap justify-end gap-x-3 text-sm text-muted tabular-nums sm:justify-start">
                          <Code>{targetObj.courseCode}</Code>
                          <span>{targetObj.ects} AKTS</span>
                          {targetObj.semesterName && <span>{targetObj.semesterName}</span>}
                        </p>
                      </div>
                    ) : (
                      <span className="font-semibold text-bad">Eşleştirilmedi</span>
                    )}
                  </td>
                  <td data-label="İçerik">
                    {file ? (
                      <span className="inline-flex min-w-0 max-w-[14rem] items-center gap-2 text-ok">
                        <FileCheck2 className="h-5 w-5 flex-shrink-0" />
                        <span className="truncate" title={file.name}>
                          {file.name}
                        </span>
                      </span>
                    ) : (
                      <span className="font-semibold text-bad">Dosya Eksik</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {hasFailingCourse && (
        <Notice tone="wait">Başarısız notlu (DC, DD, FD, FF, U) veya notu okunamayan dersler gönderilemez.</Notice>
      )}

      {submitError && (
        <Notice tone="bad" title="Başvuru Gönderilemedi">
          <p>{submitError}</p>
        </Notice>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button
          variant="outline"
          onClick={onBack}
          disabled={isSubmitting}
          icon={<ArrowLeft className="h-5 w-5" />}
        >
          Geri Dön
        </Button>
        <Button
          onClick={onSubmit}
          disabled={isSubmitting || hasFailingCourse}
          busy={isSubmitting}
          icon={<Send className="h-5 w-5" />}
        >
          {isSubmitting ? 'Gönderiliyor...' : 'Başvuruyu Gönder'}
        </Button>
      </div>
    </div>
  );
};
