import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { exemptionApi } from '../../api/exemptionApi';
import { Step1TransferAndUpload } from './Step1TransferAndUpload';
import { Step2CourseSelection } from './Step2CourseSelection';
import { Step3ReviewSubmit } from './Step3ReviewSubmit';
import { ApplicationSuccessModal } from './ApplicationSuccessModal';
import { useStudentFlow } from '../../context/StudentFlowContext';
import { FlowHeader } from './FlowHeader';
import { PdfPicker } from '../ui/Field';
import { RotateCcw } from 'lucide-react';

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
    contentMode,
    setContentMode,
    combinedCourseFile,
    setCombinedCourseFile,
    coursesWithoutContent,
    isCheckingContents,
    contentCheckError,
    handleCheckContents,
    isSubmitting,
    submitError,
    submissionSuccessData,
    handleAnalyzeTranscript,
    handleSubmitApplication,
    handleReset,
  } = useStudentFlow();

  const isTransferConfigComplete =
    transferType !== 'PREVIOUS_EDUCATION' || (isGraduated !== null && isAssociated !== null);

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

  const confirmReset = () => {
    if (confirm('Yüklenen transkript ve yapılan ders seçimleri sıfırlanacaktır. Emin misiniz?')) {
      handleReset();
    }
  };

  const hasFormData = Boolean(transcriptFile || transcriptData || selectedCoursesMap.size > 0);

  return (
    <div
      className={`flex w-full flex-1 flex-col gap-8 ${currentStep === 1 ? 'lg:-mb-7 lg:gap-6 lg:[@media(max-height:640px)]:-mt-7' : ''}`}
    >
      <FlowHeader
        step={currentStep}
        action={
          currentStep !== 1 &&
          hasFormData && (
            <button
              type="button"
              onClick={confirmReset}
              className="inline-flex h-9 items-center gap-2 rounded-full bg-shell/60 px-4 text-sm font-semibold text-white transition-colors hover:bg-shell focus-visible:outline-white"
            >
              <RotateCcw className="h-4 w-4" />
              Formu Sıfırla
            </button>
          )
        }
      />

      <div className={`flex w-full flex-1 flex-col ${currentStep === 1 ? 'lg:flex-none' : ''}`}>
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
            onReset={hasFormData ? confirmReset : undefined}
          />
        )}

        {currentStep === 2 && transcriptData && (
          <Step2CourseSelection
            parsedCourses={transcriptData.transcriptCourses || []}
            selectedCoursesMap={selectedCoursesMap}
            setSelectedCoursesMap={setSelectedCoursesMap}
            courseFiles={courseFiles}
            setCourseFiles={setCourseFiles}
            contentMode={contentMode}
            setContentMode={setContentMode}
            combinedCourseFile={combinedCourseFile}
            setCombinedCourseFile={setCombinedCourseFile}
            coursesWithoutContent={coursesWithoutContent}
            isCheckingContents={isCheckingContents}
            contentCheckError={contentCheckError}
            erciyesCourses={erciyesCourses}
            isFetchingCourses={isFetchingCourses}
            transferType={transferType}
            isGraduated={isGraduated}
            isAssociated={isAssociated}
            onBack={() => setCurrentStep(1)}
            onNext={handleCheckContents}
          />
        )}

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
              combinedCourseFile={contentMode === 'COMBINED' ? combinedCourseFile : null}
              erciyesCourses={erciyesCourses}
              onBack={() => setCurrentStep(2)}
              onSubmit={() => handleSubmitApplication()}
              isSubmitting={isSubmitting}
              submitError={submitError}
            />
          ) : (
            <div className="mx-auto w-full max-w-lg space-y-4">
              <h2 className="text-2xl">Transkript PDF dosyasını yeniden seçin</h2>
              <p className="text-muted">
                Sayfa yenilendiğinde seçili dosya tarayıcıda tutulmaz. Ders eşleştirmeleriniz duruyor.
              </p>
              <PdfPicker id="reselect-transcript-file" file={null} onSelect={setTranscriptFile} />
            </div>
          )
        )}
      </div>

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
