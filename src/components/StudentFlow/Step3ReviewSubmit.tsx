import React from 'react';
import { 
  ArrowLeft, 
  Send, 
  FileText, 
  AlertCircle, 
  AlertTriangle,
  CheckCircle2, 
  User, 
  ArrowRightLeft,
  GraduationCap,
  BookOpenCheck
} from 'lucide-react';
import type { 
  ErciyesCourseResponseDto, 
  SelectedCourseRequestDto, 
  TranscriptDto, 
  TransferType 
} from '../../types';
import { getCourseTypeLabel, getTransferTypeLabel, isPassingGrade } from '../../types';

interface Step3Props {
  transcriptData: TranscriptDto;
  transcriptFile: File;
  transferType: TransferType;
  isGraduated?: boolean | null;
  isAssociated?: boolean | null;
  academicYear?: string;
  selectedCourses: SelectedCourseRequestDto[];
  courseFiles: Record<string, File>;
  erciyesCourses: ErciyesCourseResponseDto[];
  onBack: () => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  submitError: string | null;
}

export const Step3ReviewSubmit: React.FC<Step3Props> = ({
  transcriptData,
  transcriptFile,
  transferType,
  isGraduated,
  isAssociated,
  academicYear,
  selectedCourses,
  courseFiles,
  erciyesCourses,
  onBack,
  onSubmit,
  isSubmitting,
  submitError,
}) => {
  const totalAkts = selectedCourses.reduce((sum, c) => sum + (c.ects || 0), 0);

  const getTargetCourseInfo = (code: string) => {
    return erciyesCourses.find((c) => c.courseCode === code);
  };

  return (
    <div className="space-y-5 w-full">
      {/* Student & Transfer Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <User className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <span>Öğrenci Bilgileri</span>
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            <div className="flex justify-between py-2 gap-4">
              <span className="text-slate-500 dark:text-slate-400">Ad Soyad</span>
              <span className="font-semibold text-slate-900 dark:text-white text-right">
                {transcriptData.firstName} {transcriptData.lastName}
              </span>
            </div>
            <div className="flex justify-between py-2 gap-4">
              <span className="text-slate-500 dark:text-slate-400">Önceki Üniversite</span>
              <span className="font-semibold text-slate-900 dark:text-white text-right">
                {transcriptData.university}
              </span>
            </div>
            <div className="flex justify-between py-2 gap-4">
              <span className="text-slate-500 dark:text-slate-400">Transkript</span>
              <span className="font-semibold text-brand-600 dark:text-brand-400 flex items-center gap-1.5 truncate max-w-[18rem]">
                <FileText className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{transcriptFile.name}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            {transferType === 'LATERAL_TRANSFER' ? (
              <ArrowRightLeft className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            ) : transferType === 'PREVIOUS_EDUCATION' ? (
              <BookOpenCheck className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            ) : (
              <GraduationCap className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            )}
            <span>Başvuru Kapsamı</span>
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            <div className="flex justify-between py-2 gap-4">
              <span className="text-slate-500 dark:text-slate-400">Geçiş Türü</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {getTransferTypeLabel(transferType)}
              </span>
            </div>
            {transferType === 'PREVIOUS_EDUCATION' && (
              <>
                <div className="flex justify-between py-2 gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Mezuniyet</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {isGraduated ? 'Mezun' : 'Mezun Değil'}
                  </span>
                </div>
                <div className="flex justify-between py-2 gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Program Düzeyi</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {isAssociated ? 'Ön Lisans (2 Yıllık)' : 'Lisans (4 Yıllık)'}
                  </span>
                </div>
              </>
            )}
            {academicYear && (
              <div className="flex justify-between py-2 gap-4">
                <span className="text-slate-500 dark:text-slate-400">Müfredat Yılı</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white">
                  {academicYear} <span className="font-sans text-xs font-normal text-slate-400">(Otomatik)</span>
                </span>
              </div>
            )}
            <div className="flex justify-between py-2 gap-4 tabular-nums">
              <span className="text-slate-500 dark:text-slate-400">Ders / Toplam AKTS</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {selectedCourses.length} Ders • {totalAkts} AKTS
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Selected Courses Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Seçilen Dersler ve Eşleştirmeler
          </h3>
          <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-full font-semibold tabular-nums">
            {selectedCourses.length} Ders
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 text-xs uppercase font-semibold tracking-wider border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Kaynak Ders</th>
                <th className="px-4 py-3">Tür & Not</th>
                <th className="px-4 py-3">Hedef Erciyes Dersi</th>
                <th className="px-4 py-3">İçerik Belgesi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {selectedCourses.map((course) => {
                const targetObj = getTargetCourseInfo(course.targetCourseCode);
                const file = courseFiles[course.courseCode];

                return (
                  <tr key={course.courseCode} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {course.courseName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-1 tabular-nums">
                        <span className="font-mono bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded font-semibold">
                          {course.courseCode}
                        </span>
                        <span>{course.ects} AKTS</span>
                        {course.semester && <span>• {course.semester}</span>}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <span className="inline-block bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold px-2.5 py-0.5 rounded-md">
                        {course.courseType
                          ? getCourseTypeLabel(course.courseType)
                          : targetObj
                          ? `${getCourseTypeLabel(targetObj.courseType)} (Oto)`
                          : 'Otomatik'}
                      </span>
                      {course.grade && (
                        <div
                          className={`text-xs font-mono font-bold mt-1 ${
                            isPassingGrade(course.grade)
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          Not: {course.grade} {!isPassingGrade(course.grade) && '(Başarısız)'}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      {targetObj ? (
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">
                            <span className="font-mono">{targetObj.courseCode}</span> - {targetObj.courseName}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            {targetObj.semesterName ? `${targetObj.semesterName} • ` : ''}{targetObj.ects} AKTS
                          </div>
                        </div>
                      ) : (
                        <span className="text-rose-500 font-semibold">Eşleştirilmedi</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      {file ? (
                        <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                          <span className="truncate max-w-[14rem]" title={file.name}>
                            {file.name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-rose-500 font-semibold">Dosya Eksik</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Failing Courses Warning */}
      {selectedCourses.some((c) => c.grade && !isPassingGrade(c.grade)) && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-sm flex items-center gap-2.5 font-medium">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
          <span>Başarısız notlu (DC, DD, FD, FF, U) dersler gönderilemez.</span>
        </div>
      )}

      {/* Submission Error */}
      {submitError && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Başvuru Gönderilemedi</p>
            <p className="text-rose-700 dark:text-rose-300 mt-0.5">{submitError}</p>
          </div>
        </div>
      )}

      {/* Action Footer */}
      <div className="flex items-center justify-between pt-1">
        <button
          onClick={onBack}
          disabled={isSubmitting}
          className="h-10 px-5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold transition-colors flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Geri Dön</span>
        </button>

        <button
          onClick={onSubmit}
          disabled={isSubmitting || selectedCourses.some((c) => c.grade && !isPassingGrade(c.grade))}
          className="h-10 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-6 rounded-lg text-sm transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Gönderiliyor...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>Başvuruyu Gönder</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
