import React, { useState } from 'react';
import { 
  Check, 
  Upload, 
  FileText, 
  Trash2, 
  AlertTriangle, 
  ArrowLeft, 
  ArrowRight
} from 'lucide-react';
import type { 
  ContentMode,
  CourseType, 
  ErciyesCourseResponseDto, 
  SelectedCourseRequestDto, 
  TranscriptCourses, 
  TransferType 
} from '../../types';
import { getTransferTypeLabel, isPassingGrade } from '../../types';
import { getCourseAgeError } from '../../utils/courseAge';
import { Button } from '../ui/Button';
import { Field, PdfPicker, SearchInput } from '../ui/Field';
import { Notice } from '../ui/Notice';
import { Segmented } from '../ui/Segmented';
import { Code } from '../ui/Tag';

const MAX_PDF_SIZE = 25 * 1024 * 1024;

interface Step2Props {
  parsedCourses: TranscriptCourses[];
  selectedCoursesMap: Map<string, SelectedCourseRequestDto>;
  setSelectedCoursesMap: React.Dispatch<React.SetStateAction<Map<string, SelectedCourseRequestDto>>>;
  courseFiles: Record<string, File>;
  setCourseFiles: React.Dispatch<React.SetStateAction<Record<string, File>>>;
  contentMode: ContentMode;
  setContentMode: (mode: ContentMode) => void;
  combinedCourseFile: File | null;
  setCombinedCourseFile: (file: File | null) => void;
  coursesWithoutContent: string[];
  isCheckingContents: boolean;
  contentCheckError: string | null;
  erciyesCourses: ErciyesCourseResponseDto[];
  isFetchingCourses?: boolean;
  transferType: TransferType;
  isGraduated?: boolean | null;
  isAssociated?: boolean | null;
  onBack: () => void;
  onNext: () => void;
}

export const Step2CourseSelection: React.FC<Step2Props> = ({
  parsedCourses,
  selectedCoursesMap,
  setSelectedCoursesMap,
  courseFiles,
  setCourseFiles,
  contentMode,
  setContentMode,
  combinedCourseFile,
  setCombinedCourseFile,
  coursesWithoutContent,
  isCheckingContents,
  contentCheckError,
  erciyesCourses,
  isFetchingCourses = false,
  transferType,
  isGraduated,
  isAssociated,
  onBack,
  onNext,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSemesterFilter, setSelectedSemesterFilter] = useState<string>('ALL');

  const filteredCourses = parsedCourses.filter((c) => {
    const matchesSearch = 
      c.courseName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.courseCode.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSemester = 
      selectedSemesterFilter === 'ALL' || c.semester === selectedSemesterFilter;
    return matchesSearch && matchesSemester;
  });

  const availableSemesters = Array.from(
    new Set(parsedCourses.map((c) => c.semester).filter(Boolean))
  );

  const toggleSelectCourse = (course: TranscriptCourses) => {
    const nextMap = new Map(selectedCoursesMap);
    if (nextMap.has(course.courseCode)) {
      nextMap.delete(course.courseCode);
      const nextFiles = { ...courseFiles };
      delete nextFiles[course.courseCode];
      setCourseFiles(nextFiles);
    } else {
      nextMap.set(course.courseCode, {
        courseCode: course.courseCode,
        courseName: course.courseName,
        semester: course.semester || '1',
        courseLanguage: course.courseLanguage || 'TURKISH',
        ects: course.ects,
        grade: course.grade,
        targetCourseCode: '',
      });
    }
    setSelectedCoursesMap(nextMap);
  };

  const updateCourseType = (courseCode: string, type: CourseType | '') => {
    const nextMap = new Map(selectedCoursesMap);
    const existing = nextMap.get(courseCode);
    if (existing) {
      if (type) {
        nextMap.set(courseCode, { ...existing, courseType: type });
      } else {
        const rest = { ...existing };
        delete rest.courseType;
        nextMap.set(courseCode, rest);
      }
      setSelectedCoursesMap(nextMap);
    }
  };

  const updateTargetCourse = (courseCode: string, targetCode: string) => {
    const nextMap = new Map(selectedCoursesMap);
    const existing = nextMap.get(courseCode);
    if (existing) {
      nextMap.set(courseCode, { ...existing, targetCourseCode: targetCode });
      setSelectedCoursesMap(nextMap);
    }
  };

  const handleFileUpload = (courseCode: string, file: File | null) => {
    const nextFiles = { ...courseFiles };
    if (file) {
      if (file.type !== 'application/pdf') {
        alert('Ders içeriği sadece PDF formatında olmalıdır.');
        return;
      }
      nextFiles[courseCode] = file;
    } else {
      delete nextFiles[courseCode];
    }
    setCourseFiles(nextFiles);
  };

  const handleCombinedFile = (file: File) => {
    if (file.type !== 'application/pdf') {
      alert('Ders içerikleri sadece PDF formatında olmalıdır.');
      return;
    }
    if (file.size > MAX_PDF_SIZE) {
      alert('PDF en fazla 25 MB olabilir.');
      return;
    }
    setCombinedCourseFile(file);
  };

  const isCombined = contentMode === 'COMBINED';
  const selectedCount = selectedCoursesMap.size;
  const missingTargets = Array.from(selectedCoursesMap.values()).filter(
    (c) => !c.targetCourseCode
  );
  const missingFiles = Array.from(selectedCoursesMap.keys()).filter(
    (code) => !courseFiles[code] && (!isCombined || coursesWithoutContent.includes(code))
  );
  const isCombinedFileMissing = isCombined && !combinedCourseFile;
  const missingGrades = Array.from(selectedCoursesMap.values()).filter((c) => !c.grade);
  const agedCourses = Array.from(selectedCoursesMap.values()).filter((c) =>
    getCourseAgeError(
      c.semester,
      transferType,
      erciyesCourses.find((ec) => ec.courseCode === c.targetCourseCode)?.courseType
    )
  );
  const isValid =
    selectedCount > 0 &&
    missingGrades.length === 0 &&
    missingTargets.length === 0 &&
    agedCourses.length === 0 &&
    !isCombinedFileMissing &&
    missingFiles.length === 0;

  const scope = [
    getTransferTypeLabel(transferType),
    transferType === 'PREVIOUS_EDUCATION' && isGraduated ? 'ortak zorunlu dersler' : null,
    transferType === 'VERTICAL_TRANSFER' || (transferType === 'PREVIOUS_EDUCATION' && isAssociated)
      ? 'ilk 4 yarıyıl'
      : null,
    !isFetchingCourses ? `${erciyesCourses.length} seçilebilir ders` : null,
  ].filter(Boolean);

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <p className="font-display text-2xl font-bold tabular-nums">
            {selectedCount} / {parsedCourses.length} ders seçili
          </p>
          <p className="mt-1 text-muted tabular-nums">{scope.join(', ')}</p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const nextMap = new Map<string, SelectedCourseRequestDto>();
              parsedCourses.forEach((c) => {
                nextMap.set(c.courseCode, {
                  courseCode: c.courseCode,
                  courseName: c.courseName,
                  semester: c.semester || '1',
                  courseLanguage: c.courseLanguage || 'TURKISH',
                  ects: c.ects,
                  grade: c.grade,
                  targetCourseCode: '',
                });
              });
              setSelectedCoursesMap(nextMap);
            }}
          >
            Tümünü Seç
          </Button>
          <Button
            variant="quiet"
            size="sm"
            onClick={() => {
              setSelectedCoursesMap(new Map());
              setCourseFiles({});
            }}
          >
            Temizle
          </Button>
        </div>
      </div>

      <section className="space-y-4 rounded-panel bg-panel p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div>
            <h2 className="text-xl">Ders içerikleri</h2>
            <p className="mt-0.5 text-muted">
              {isCombined
                ? 'Tüm derslerin içeriği tek PDF’te. Her dersin bölümü otomatik bulunur.'
                : 'Seçtiğiniz her ders için ayrı bir PDF yükleyin.'}
            </p>
          </div>
          <Segmented
            label="Ders içeriği yükleme biçimi"
            onTint
            value={contentMode}
            onChange={setContentMode}
            options={[
              { value: 'SEPARATE', label: 'Ayrı PDF’ler' },
              { value: 'COMBINED', label: 'Tek PDF' },
            ]}
          />
        </div>

        {isCombined && (
          <PdfPicker id="combined-course-file" file={combinedCourseFile} onSelect={handleCombinedFile} />
        )}

        {isCombined && contentCheckError && <Notice tone="bad">{contentCheckError}</Notice>}

        {isCombined && missingFiles.length > 0 && (
          <Notice tone="wait">
            {missingFiles.length === selectedCount
              ? 'Bu PDF’te seçtiğiniz derslerin içeriği bulunamadı. PDF taranmış bir belge olabilir. Başka bir PDF seçin veya ayrı PDF yükleyin.'
              : `${missingFiles.length} dersin içeriği bu PDF’te bulunamadı. Aşağıda bu dersler için ayrı PDF yükleyin.`}
          </Notice>
        )}
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchInput
          value={searchTerm}
          onChange={setSearchTerm}
          label="Ders kodu veya adı ile ara"
          className="flex-1"
        />
        {availableSemesters.length > 0 && (
          <select
            value={selectedSemesterFilter}
            onChange={(e) => setSelectedSemesterFilter(e.target.value)}
            aria-label="Yarıyıla göre süz"
            className="input sm:w-56"
          >
            <option value="ALL">Tüm Yarıyıllar</option>
            {availableSemesters.map((sem) => (
              <option key={sem} value={sem}>
                {sem}
              </option>
            ))}
          </select>
        )}
      </div>

      <ul className="space-y-2">
        {filteredCourses.map((course) => {
          const isSelected = selectedCoursesMap.has(course.courseCode);
          const currentConfig = selectedCoursesMap.get(course.courseCode);
          const currentFile = courseFiles[course.courseCode];
          const isContentMissing = isCombined && coursesWithoutContent.includes(course.courseCode);
          const showFileField = !isCombined || isContentMissing || Boolean(currentFile);
          const targetCourseObj = erciyesCourses.find(
            (ec) => ec.courseCode === currentConfig?.targetCourseCode
          );

          const hasEctsWarning =
            targetCourseObj &&
            course.ects < targetCourseObj.ects &&
            targetCourseObj.courseType !== 'COMMON_MANDATORY';
          const isFailing = Boolean(course.grade && !isPassingGrade(course.grade));
          const ageError =
            currentConfig && !isFetchingCourses
              ? getCourseAgeError(currentConfig.semester, transferType, targetCourseObj?.courseType)
              : null;

          return (
            <li
              key={course.courseCode}
              className={`rounded-panel transition-colors ${
                isSelected ? 'bg-soft' : 'bg-panel hover:bg-soft/70'
              }`}
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={isSelected}
                onClick={() => toggleSelectCourse(course)}
                className="flex w-full items-center gap-4 rounded-panel px-4 py-4 text-left sm:px-5"
              >
                <span
                  className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg border-2 transition-colors ${
                    isSelected
                      ? 'border-primary bg-primary text-primary-on'
                      : 'border-control bg-raised'
                  }`}
                >
                  {isSelected && <Check className="h-4 w-4" strokeWidth={3} />}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-semibold leading-snug">
                    {course.courseName}
                  </span>
                  <span className="mt-0.5 flex flex-wrap gap-x-4 text-muted tabular-nums">
                    <Code>{course.courseCode}</Code>
                    <span>{course.ects} AKTS</span>
                    {course.semester && <span>{course.semester}</span>}
                    {course.courseLanguage && (
                      <span>{course.courseLanguage === 'ENGLISH' ? 'İngilizce' : 'Türkçe'}</span>
                    )}
                  </span>
                </span>

                {course.grade && (
                  <span
                    className={`flex-shrink-0 text-right font-display text-2xl font-bold leading-none ${
                      isFailing ? 'text-bad' : 'text-ok'
                    }`}
                  >
                    {course.grade}
                    {isFailing && (
                      <span className="mt-1 block font-sans text-sm font-medium">Başarısız</span>
                    )}
                  </span>
                )}
              </button>

              {isSelected && currentConfig && (
                <div className="space-y-4 px-4 pb-5 sm:pl-16 sm:pr-5">
                  {isFailing && (
                    <p className="flex items-center gap-2 font-medium text-bad">
                      <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                      Başarısız not ({course.grade}): muafiyet talep edilemez
                    </p>
                  )}

                  {!currentConfig.grade && (
                    <p className="flex items-start gap-2 font-medium text-bad">
                      <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
                      Bu dersin notu transkriptten okunamadı. Transkripti yeniden okutun veya dersin seçimini kaldırın.
                    </p>
                  )}

                  {ageError && (
                    <p className="flex items-start gap-2 font-medium text-bad">
                      <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
                      {ageError}
                    </p>
                  )}

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                    <Field
                      label="Seçilebilir ders *"
                      htmlFor={`target-${course.courseCode}`}
                      hint={targetCourseObj && `${targetCourseObj.ects} AKTS`}
                      className={showFileField ? 'md:col-span-5' : 'md:col-span-8'}
                    >
                      <select
                        id={`target-${course.courseCode}`}
                        value={currentConfig.targetCourseCode}
                        disabled={isFetchingCourses}
                        onChange={(e) => updateTargetCourse(course.courseCode, e.target.value)}
                        className={`input ${!currentConfig.targetCourseCode ? 'border-wait' : ''}`}
                      >
                        <option value="">
                          {isFetchingCourses ? 'Yükleniyor...' : 'Ders seçiniz'}
                        </option>
                        {erciyesCourses.map((ec) => (
                          <option key={ec.courseCode} value={ec.courseCode}>
                            {ec.courseCode} - {ec.courseName} ({ec.ects} AKTS)
                          </option>
                        ))}
                      </select>
                      {hasEctsWarning && (
                        <p className="flex items-center gap-2 text-sm font-medium text-wait">
                          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                          AKTS düşük ({course.ects} &lt; {targetCourseObj.ects})
                        </p>
                      )}
                    </Field>

                    {showFileField && (
                      <Field
                        label="Ders içeriği (PDF) *"
                        htmlFor={`syllabus-${course.courseCode}`}
                        className="md:col-span-4"
                      >
                        {currentFile ? (
                          <div className="flex h-11 items-center gap-2 rounded-xl bg-ok-soft pl-3.5 pr-1 text-ok">
                            <FileText className="h-5 w-5 flex-shrink-0" />
                            <span className="min-w-0 flex-1 truncate font-medium" title={currentFile.name}>
                              {currentFile.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleFileUpload(course.courseCode, null)}
                              className="flex-shrink-0 rounded-lg p-2 hover:bg-ink/10"
                              title="Dosyayı Kaldır"
                              aria-label="Dosyayı Kaldır"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="relative flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-control bg-raised font-medium text-primary transition-colors focus-within:border-primary hover:border-primary">
                            <Upload className="h-5 w-5" />
                            PDF Seç
                            <input
                              id={`syllabus-${course.courseCode}`}
                              type="file"
                              accept="application/pdf"
                              onChange={(e) => {
                                if (e.target.files && e.target.files[0]) {
                                  handleFileUpload(course.courseCode, e.target.files[0]);
                                }
                              }}
                              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                            />
                          </div>
                        )}
                        {isContentMissing && !currentFile && (
                          <p className="flex items-center gap-2 text-sm font-medium text-wait">
                            <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                            Ortak PDF’te bulunamadı
                          </p>
                        )}
                      </Field>
                    )}

                    <Field
                      label="Ders türü"
                      hint="isteğe bağlı"
                      htmlFor={`type-${course.courseCode}`}
                      className={showFileField ? 'md:col-span-3' : 'md:col-span-4'}
                    >
                      <select
                        id={`type-${course.courseCode}`}
                        value={currentConfig.courseType || ''}
                        onChange={(e) =>
                          updateCourseType(course.courseCode, e.target.value as CourseType | '')
                        }
                        className="input"
                      >
                        <option value="">Otomatik</option>
                        <option value="MANDATORY">Zorunlu</option>
                        <option value="COMMON_MANDATORY">Ortak Zorunlu (YÖK)</option>
                        <option value="ELECTIVE">Seçmeli</option>
                      </select>
                    </Field>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="action-bar sticky gap-3 p-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-11 items-center gap-2 rounded-full px-4 font-semibold transition-colors hover:bg-white/10 focus-visible:outline-snow"
        >
          <ArrowLeft className="h-5 w-5" />
          Geri
        </button>

        <p
          role="status"
          className="order-first w-full px-4 pt-1 text-center font-medium sm:order-none sm:w-auto sm:pt-0"
        >
          {selectedCount === 0
            ? 'En az bir ders seçiniz.'
            : !isValid
            ? missingGrades.length > 0
              ? `${missingGrades.length} dersin notu okunamadı.`
              : missingTargets.length > 0
              ? `${missingTargets.length} ders için Erciyes dersi seçilmedi.`
              : agedCourses.length > 0
              ? `${agedCourses.length} ders 5 yıl kuralına takılıyor.`
              : isCombinedFileMissing
              ? 'Ders içeriklerinin olduğu PDF yüklenmedi.'
              : `${missingFiles.length} ders için içerik PDF yüklenmedi.`
            : isCheckingContents
            ? 'Dersler PDF’te aranıyor...'
            : `${selectedCount} ders gönderime hazır.`}
        </p>

        <button
          type="button"
          onClick={onNext}
          disabled={!isValid || isCheckingContents}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-snow px-6 font-semibold text-shell transition-opacity hover:opacity-90 focus-visible:outline-white disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/70"
        >
          {isCheckingContents ? 'Kontrol Ediliyor...' : 'Özete Geç'}
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};
