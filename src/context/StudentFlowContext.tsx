import React, { createContext, useContext, useState, useEffect } from 'react';
import type { 
  ApplicationRequestDto, 
  ApplicationUserResponseDto, 
  ContentMode,
  SelectedCourseRequestDto, 
  TranscriptDto, 
  TransferType 
} from '../types';
import { exemptionApi } from '../api/exemptionApi';

interface StudentFlowContextType {
  currentStep: 1 | 2 | 3;
  setCurrentStep: (step: 1 | 2 | 3) => void;
  transferType: TransferType;
  setTransferType: (t: TransferType) => void;
  isGraduated: boolean | null;
  setIsGraduated: (v: boolean | null) => void;
  isAssociated: boolean | null;
  setIsAssociated: (v: boolean | null) => void;
  transcriptFile: File | null;
  setTranscriptFile: (f: File | null) => void;
  transcriptData: TranscriptDto | null;
  setTranscriptData: (d: TranscriptDto | null) => void;
  isAnalyzing: boolean;
  analyzeError: string | null;
  selectedCoursesMap: Map<string, SelectedCourseRequestDto>;
  setSelectedCoursesMap: React.Dispatch<React.SetStateAction<Map<string, SelectedCourseRequestDto>>>;
  courseFiles: Record<string, File>;
  setCourseFiles: React.Dispatch<React.SetStateAction<Record<string, File>>>;
  contentMode: ContentMode;
  setContentMode: (mode: ContentMode) => void;
  combinedCourseFile: File | null;
  setCombinedCourseFile: (f: File | null) => void;
  coursesWithoutContent: string[];
  isCheckingContents: boolean;
  contentCheckError: string | null;
  handleCheckContents: () => Promise<void>;
  isSubmitting: boolean;
  submitError: string | null;
  submissionSuccessData: ApplicationUserResponseDto | null;
  setSubmissionSuccessData: (d: ApplicationUserResponseDto | null) => void;
  handleAnalyzeTranscript: () => Promise<void>;
  handleSubmitApplication: () => Promise<void>;
  handleReset: () => void;
}

const StudentFlowContext = createContext<StudentFlowContextType | undefined>(undefined);

const readStoredNullableBool = (key: string): boolean | null => {
  try {
    const saved = sessionStorage.getItem(key);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
  } catch {
    // ignore
  }
  return null;
};

export const StudentFlowProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(() => {
    try {
      const saved = sessionStorage.getItem('student_flow_step');
      if (saved === '2' || saved === '3') return Number(saved) as 2 | 3;
    } catch {
      // ignore
    }
    return 1;
  });

  const [transferType, setTransferTypeState] = useState<TransferType>(() => {
    try {
      const saved = sessionStorage.getItem('student_flow_transfer_type');
      if (
        saved === 'LATERAL_TRANSFER' ||
        saved === 'VERTICAL_TRANSFER' ||
        saved === 'PREVIOUS_EDUCATION'
      ) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'LATERAL_TRANSFER';
  });

  const [isGraduated, setIsGraduated] = useState<boolean | null>(() =>
    readStoredNullableBool('student_flow_is_graduated')
  );
  const [isAssociated, setIsAssociated] = useState<boolean | null>(() =>
    readStoredNullableBool('student_flow_is_associated')
  );

  const setTransferType = (t: TransferType) => {
    setTransferTypeState(t);
    if (t !== 'PREVIOUS_EDUCATION') {
      setIsGraduated(null);
      setIsAssociated(null);
    }
  };

  // In-memory File object, preserved across all SPA route transitions
  const [transcriptFile, setTranscriptFile] = useState<File | null>(null);

  const [transcriptData, setTranscriptData] = useState<TranscriptDto | null>(() => {
    try {
      const saved = sessionStorage.getItem('student_flow_transcript_data');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const [selectedCoursesMap, setSelectedCoursesMap] = useState<Map<string, SelectedCourseRequestDto>>(() => {
    try {
      const saved = sessionStorage.getItem('student_flow_selected_courses');
      if (saved) {
        const arr = JSON.parse(saved);
        return new Map(arr);
      }
    } catch {
      // ignore
    }
    return new Map();
  });

  const [courseFiles, setCourseFiles] = useState<Record<string, File>>({});
  const [contentMode, setContentModeState] = useState<ContentMode>('SEPARATE');
  const [combinedCourseFile, setCombinedCourseFileState] = useState<File | null>(null);
  const [coursesWithoutContent, setCoursesWithoutContent] = useState<string[]>([]);
  const [isCheckingContents, setIsCheckingContents] = useState(false);
  const [contentCheckError, setContentCheckError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submissionSuccessData, setSubmissionSuccessData] = useState<ApplicationUserResponseDto | null>(null);

  // Sync serializable state to sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem('student_flow_step', String(currentStep));
    } catch {
      // ignore
    }
  }, [currentStep]);

  useEffect(() => {
    try {
      sessionStorage.setItem('student_flow_transfer_type', transferType);
    } catch {
      // ignore
    }
  }, [transferType]);

  useEffect(() => {
    try {
      if (isGraduated === null) {
        sessionStorage.removeItem('student_flow_is_graduated');
      } else {
        sessionStorage.setItem('student_flow_is_graduated', String(isGraduated));
      }
    } catch {
      // ignore
    }
  }, [isGraduated]);

  useEffect(() => {
    try {
      if (isAssociated === null) {
        sessionStorage.removeItem('student_flow_is_associated');
      } else {
        sessionStorage.setItem('student_flow_is_associated', String(isAssociated));
      }
    } catch {
      // ignore
    }
  }, [isAssociated]);

  useEffect(() => {
    try {
      if (transcriptData) {
        sessionStorage.setItem('student_flow_transcript_data', JSON.stringify(transcriptData));
      } else {
        sessionStorage.removeItem('student_flow_transcript_data');
      }
    } catch {
      // ignore
    }
  }, [transcriptData]);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        'student_flow_selected_courses',
        JSON.stringify(Array.from(selectedCoursesMap.entries()))
      );
    } catch {
      // ignore
    }
  }, [selectedCoursesMap]);

  const setContentMode = (mode: ContentMode) => {
    setContentModeState(mode);
    setContentCheckError(null);
  };

  const setCombinedCourseFile = (file: File | null) => {
    setCombinedCourseFileState(file);
    setCoursesWithoutContent([]);
    setContentCheckError(null);
  };

  const handleAnalyzeTranscript = async () => {
    if (!transcriptFile) return;
    setIsAnalyzing(true);
    setAnalyzeError(null);

    try {
      const result = await exemptionApi.parseTranscript(transcriptFile);
      setTranscriptData(result);
      setSelectedCoursesMap(new Map());
      setCourseFiles({});
      setCombinedCourseFile(null);
    } catch (err: unknown) {
      const error = err as Error;
      setAnalyzeError(error.message || 'Transkript okunurken bir hata oluştu.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const buildPayload = (transcript: TranscriptDto): ApplicationRequestDto => {
    const sanitizedCourses: SelectedCourseRequestDto[] = Array.from(selectedCoursesMap.values()).map((course) => {
      const dto: SelectedCourseRequestDto = {
        courseCode: course.courseCode,
        courseName: course.courseName,
        semester: course.semester,
        ects: course.ects,
        grade: course.grade,
        targetCourseCode: course.targetCourseCode,
      };
      if (course.courseLanguage) {
        dto.courseLanguage = course.courseLanguage;
      }
      if (course.courseType) {
        dto.courseType = course.courseType;
      }
      return dto;
    });

    return {
      transcriptRequestDto: {
        firstName: transcript.firstName,
        lastName: transcript.lastName,
        university: transcript.university,
      },
      courses: sanitizedCourses,
      transferType,
      isGraduated: transferType === 'PREVIOUS_EDUCATION' ? isGraduated : null,
      isAssociated: transferType === 'PREVIOUS_EDUCATION' ? isAssociated : null,
    };
  };

  const handleCheckContents = async () => {
    if (contentMode === 'SEPARATE' || !transcriptData || !transcriptFile) {
      setCurrentStep(3);
      return;
    }

    setIsCheckingContents(true);
    setContentCheckError(null);

    try {
      const result = await exemptionApi.validateApplication(
        buildPayload(transcriptData),
        transcriptFile,
        courseFiles,
        combinedCourseFile
      );
      const missing = result.coursesWithoutContent ?? [];
      setCoursesWithoutContent(missing);
      if (missing.length === 0) setCurrentStep(3);
    } catch (err: unknown) {
      setContentCheckError((err as Error).message || 'Ders içerikleri kontrol edilirken bir hata oluştu.');
    } finally {
      setIsCheckingContents(false);
    }
  };

  const handleSubmitApplication = async () => {
    if (!transcriptData || !transcriptFile) return;

    if (transferType === 'PREVIOUS_EDUCATION' && (isGraduated === null || isAssociated === null)) {
      setSubmitError('Önceki Öğrenim başvurusu için mezuniyet ve ön lisans durumu alanları zorunludur.');
      return;
    }

    const coursesArray = Array.from(selectedCoursesMap.values());
    if (coursesArray.length === 0) {
      setSubmitError('Lütfen en az bir ders seçiniz.');
      return;
    }

    const payload = buildPayload(transcriptData);

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await exemptionApi.submitApplication(
        payload,
        transcriptFile,
        courseFiles,
        contentMode === 'COMBINED' ? combinedCourseFile : null
      );
      setSubmissionSuccessData(response);
      if (response.trackingCode) {
        sessionStorage.setItem('last_tracking_code', response.trackingCode);
      }
    } catch (err: unknown) {
      const error = err as Error;
      setSubmitError(
        error.message ||
          'Başvuru kaydedilirken bir hata oluştu. Lütfen bilgilerinizi kontrol ediniz.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setCurrentStep(1);
    setIsGraduated(null);
    setIsAssociated(null);
    setTranscriptFile(null);
    setTranscriptData(null);
    setSelectedCoursesMap(new Map());
    setCourseFiles({});
    setContentMode('SEPARATE');
    setCombinedCourseFile(null);
    setSubmissionSuccessData(null);
    setSubmitError(null);
    try {
      sessionStorage.removeItem('student_flow_step');
      sessionStorage.removeItem('student_flow_is_graduated');
      sessionStorage.removeItem('student_flow_is_associated');
      sessionStorage.removeItem('student_flow_transcript_data');
      sessionStorage.removeItem('student_flow_selected_courses');
    } catch {
      // ignore
    }
  };

  return (
    <StudentFlowContext.Provider
      value={{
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
        setSubmissionSuccessData,
        handleAnalyzeTranscript,
        handleSubmitApplication,
        handleReset,
      }}
    >
      {children}
    </StudentFlowContext.Provider>
  );
};

export const useStudentFlow = (): StudentFlowContextType => {
  const context = useContext(StudentFlowContext);
  if (!context) {
    throw new Error('useStudentFlow must be used within a StudentFlowProvider');
  }
  return context;
};
