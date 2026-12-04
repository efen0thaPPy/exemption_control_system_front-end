import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { exemptionApi } from '../../api/exemptionApi';
import { Step1TransferAndUpload } from './Step1TransferAndUpload';
import { Step2CourseSelection } from './Step2CourseSelection';
import { Step3ReviewSubmit } from './Step3ReviewSubmit';
import { ApplicationSuccessModal } from './ApplicationSuccessModal';
import { useStudentFlow } from '../../context/StudentFlowContext';
import { RotateCcw, UploadCloud, FileText } from 'lucide-react';

interface StudentApplicationFlowProps {
  onGoToTracking?: (trackingCode: string) => void;
}

export const StudentApplicationFlow: React.FC<StudentApplicationFlowProps> = ({
  onGoToTracking,
}) => {
  const navigate = useNavigate();
  const {
    currentStep,
    setCurrentStep,
    transferType,
    setTransferType,
    isGraduated,
    setIsGraduated,
    isAssociated,
    setIsAssociated,
    transcriptFile,
    setTranscriptFile,
    transcriptData,
    setTranscriptData,
    isAnalyzing,
    analyzeError,
    selectedCoursesMap,
    setSelectedCoursesMap,
    courseFiles,
    setCourseFiles,
    isSubmitting,
    submitError,
    submissionSuccessData,
    handleAnalyzeTranscript,
    handleSubmitApplication,
    handleReset,
  } = useStudentFlow();

  const isTransferConfigComplete =
    transferType !== 'PREVIOUS_EDUCATION' || (isGraduated !== null && isAssociated !== null);

  // Re-fetch Erciyes courses whenever transferType, isGraduated, or isAssociated changes
  const {
    data: erciyesCourses = [],
    isFetching: isFetchingCourses,
    isFetched: isCoursesFetched,
  } = useQuery({
    queryKey: [
      'erciyes-courses',
      transferType,
      transferType === 'PREVIOUS_EDUCATION' ? isGraduated : null,
      transferType === 'PREVIOUS_EDUCATION' ? isAssociated : null,
    ],
    queryFn: () =>
      exemptionApi.getErciyesCourses({
        transferType,
        ...(transferType === 'PREVIOUS_EDUCATION'
          ? { isGraduated, isAssociated }
          : {}),
      }),
    enabled: isTransferConfigComplete,
  });

  // Clear previously selected targetCourseCode if the newly filtered course list no longer includes it
  useEffect(() => {
    if (!isTransferConfigComplete || isFetchingCourses || !isCoursesFetched) return;
    const validCodes = new Set(erciyesCourses.map((ec) => ec.courseCode));
    setSelectedCoursesMap((prev) => {
      let changed = false;
      const next = new Map(prev);
      for (const [code, item] of next.entries()) {
        if (item.targetCourseCode && !validCodes.has(item.targetCourseCode)) {
          next.set(code, { ...item, targetCourseCode: '' });
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [erciyesCourses, isTransferConfigComplete, isFetchingCourses, isCoursesFetched, setSelectedCoursesMap]);

  // Query active academic year (read-only informational display; backend auto-assigns on submission)
  const { data: activeAcademicYear } = useQuery({
    queryKey: ['academic-year-active'],
    queryFn: () => exemptionApi.getMaxAcademicYear(),
  });

  const handleTrackNavigation = (code: string) => {
    if (onGoToTracking) {
      onGoToTracking(code);
    } else {
      navigate(`/sorgula/${code}`);
    }
  };

  const hasFormData = Boolean(transcriptFile || transcriptData || selectedCoursesMap.size > 0);

  return (
    <div className="space-y-4 w-full flex-1 flex flex-col">
      {/* Compact Reset Action when form has data */}
      {hasFormData && (
        <div className="flex items-center justify-end">
          <button
            onClick={() => {
              if (confirm('Yüklenen transkript ve yapılan ders seçimleri sıfırlanacaktır. Emin misiniz?')) {
                handleReset();
              }
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-rose-600 dark:text-slate-300 dark:hover:text-rose-400 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors border border-slate-200 dark:border-slate-800 hover:border-rose-200 dark:hover:border-rose-800 shadow-sm"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Formu Sıfırla</span>
          </button>
        </div>
      )}

      {/* Step Content Wrapper */}
      <div className="flex-1 flex flex-col w-full">
        {/* Step 1 */}
        {currentStep === 1 && (
          <Step1TransferAndUpload
            transferType={transferType}
            setTransferType={setTransferType}
            isGraduated={isGraduated}
            setIsGraduated={setIsGraduated}
            isAssociated={isAssociated}
            setIsAssociated={setIsAssociated}
            academicYear={activeAcademicYear}
            transcriptFile={transcriptFile}
            setTranscriptFile={setTranscriptFile}
            transcriptData={transcriptData}
            setTranscriptData={setTranscriptData}
            onAnalyzeTranscript={handleAnalyzeTranscript}
            isAnalyzing={isAnalyzing}
            analyzeError={analyzeError}
            onNext={() => setCurrentStep(2)}
          />
        )}

        {/* Step 2 */}
        {currentStep === 2 && transcriptData && (
          <Step2CourseSelection
            parsedCourses={transcriptData.transcriptCourses || []}
            selectedCoursesMap={selectedCoursesMap}
            setSelectedCoursesMap={setSelectedCoursesMap}
            courseFiles={courseFiles}
            setCourseFiles={setCourseFiles}
            erciyesCourses={erciyesCourses}
            isFetchingCourses={isFetchingCourses}
            transferType={transferType}
            isGraduated={isGraduated}
            isAssociated={isAssociated}
            onBack={() => setCurrentStep(1)}
            onNext={() => setCurrentStep(3)}
          />
        )}

        {/* Step 3 */}
        {currentStep === 3 && transcriptData && (
          transcriptFile ? (
            <Step3ReviewSubmit
              transcriptData={transcriptData}
              transcriptFile={transcriptFile}
              transferType={transferType}
              isGraduated={isGraduated}
              isAssociated={isAssociated}
              academicYear={activeAcademicYear}
              selectedCourses={Array.from(selectedCoursesMap.values())}
              courseFiles={courseFiles}
              erciyesCourses={erciyesCourses}
              onBack={() => setCurrentStep(2)}
              onSubmit={() => handleSubmitApplication()}
              isSubmitting={isSubmitting}
              submitError={submitError}
            />
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                <FileText className="w-7 h-7" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                Transkript PDF Dosyasını Yeniden Seçin
              </h3>
              <div>
                <input
                  type="file"
                  accept="application/pdf"
                  id="reselect-transcript-file"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setTranscriptFile(e.target.files[0]);
                    }
                  }}
                />
                <label
                  htmlFor="reselect-transcript-file"
                  className="cursor-pointer inline-flex items-center gap-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold py-3 px-7 rounded-xl transition-all shadow-sm"
                >
                  <UploadCloud className="w-5 h-5" />
                  <span>Transkript PDF Seç</span>
                </label>
              </div>
            </div>
          )
        )}
      </div>

      {/* Success Modal */}
      {submissionSuccessData && (
        <ApplicationSuccessModal
          data={submissionSuccessData}
          onTrack={handleTrackNavigation}
          onReset={handleReset}
        />
      )}
    </div>
  );
};
