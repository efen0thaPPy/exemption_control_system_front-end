import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  ArrowLeft, 
  FileText, 
  ExternalLink, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  RefreshCw, 
  UploadCloud, 
  Check, 
  X, 
  AlertTriangle,
  GraduationCap,
  Building2,
  Calendar,
  Layers,
  BarChart2,
  Award,
  Globe2,
  Sparkles,
  Lock,
  Unlock
} from 'lucide-react';
import { exemptionApi } from '../../api/exemptionApi';
import { ApiError } from '../../api/apiClient';
import { AccessDeniedView } from '../Auth/AccessDeniedView';
import { PdfViewerModal } from '../Common/PdfViewerModal';
import type { PdfPreviewRequest } from '../Common/PdfViewerModal';
import type { 
  ApplicationResponseDto,
  CourseType, 
  ExemptionResponseDto, 
  ExemptionStatus, 
  Grade, 
  SelectedCourseRequestDto,
  TargetCourseUpdateResponseDto
} from '../../types';
import {
  getAssignedGradeLabel,
  getCourseTypeLabel,
  getTransferTypeLabel,
} from '../../types';

export const CommitteeApplicationDetailPage: React.FC = () => {
  const { trackingCode } = useParams<{ trackingCode: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [similarityModalData, setSimilarityModalData] = useState<{
    courseId: number;
    courseCode: string;
    courseName: string;
    targetCourseName: string;
    results: ExemptionResponseDto[];
  } | null>(null);
  const [candidateFilter, setCandidateFilter] = useState<number | 'ALL'>('ALL');

  const [isAddCourseModalOpen, setIsAddCourseModalOpen] = useState(false);
  const [newCourseCode, setNewCourseCode] = useState('');
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseSemester, setNewCourseSemester] = useState('1');
  const [newEcts, setNewEcts] = useState<number>(5);
  const [newGrade, setNewGrade] = useState<Grade>('AA');
  const [newCourseType, setNewCourseType] = useState<CourseType | ''>('');
  const [newCourseLanguage, setNewCourseLanguage] = useState<'TURKISH' | 'ENGLISH'>('TURKISH');
  const [newTargetCourseCode, setNewTargetCourseCode] = useState('');
  const [newCourseFile, setNewCourseFile] = useState<File | null>(null);
  const [addCourseError, setAddCourseError] = useState<string | null>(null);

  const [actionFeedback, setActionFeedback] = useState<{
    message: string;
    type: 'success' | 'error';
  } | null>(null);

  const [targetWarningsAlert, setTargetWarningsAlert] = useState<{
    courseLabel: string;
    targetCode: string;
    warnings: string[];
  } | null>(null);

  const [yearSwitchNotice, setYearSwitchNotice] = useState<{
    academicYear: string;
    resetCourseCodes: string[];
  } | null>(null);

  const [refetchedReportCounts, setRefetchedReportCounts] = useState<Record<number, number>>({});
  const [pdfPreview, setPdfPreview] = useState<PdfPreviewRequest | null>(null);

  const showFeedback = (message: string, type: 'success' | 'error' = 'success') => {
    setActionFeedback({ message, type });
    setTimeout(() => setActionFeedback(null), 4000);
  };

  // Fetch application detail
  const {
    data: activeApp,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['application', trackingCode],
    queryFn: () => exemptionApi.getApplication(trackingCode!),
    enabled: !!trackingCode,
  });

  // Fetch available academic years for curriculum dropdown
  const { data: academicYears = [] } = useQuery({
    queryKey: ['erciyes-academic-years'],
    queryFn: () => exemptionApi.getAcademicYears(),
  });

  // Fetch Erciyes courses for the application's academic year
  const { data: erciyesCourses = [], isFetching: isFetchingYearCourses } = useQuery({
    queryKey: ['erciyes-courses-year', activeApp?.academicYear ?? null],
    queryFn: async ({ queryKey }) => {
      const [, year] = queryKey as [string, string | null];
      if (year) {
        return exemptionApi.getCoursesByAcademicYear(year);
      }
      return exemptionApi.getErciyesCourses({
        transferType: activeApp?.transferType || 'LATERAL_TRANSFER',
      });
    },
    enabled: !!activeApp,
    staleTime: 1000 * 60,
  });

  // Mutation: Update target Erciyes course (PATCH /target-course-code)
  const updateTargetCourseMutation = useMutation({
    mutationFn: (params: { courseId: number; newTargetCourseCode: string }) =>
      exemptionApi.updateCourseTargetCode(
        trackingCode!,
        params.courseId,
        params.newTargetCourseCode
      ),
    onSuccess: (result: TargetCourseUpdateResponseDto) => {
      if (result.selectedCourse) {
        queryClient.setQueryData<ApplicationResponseDto>(
          ['application', trackingCode],
          (old) => {
            if (!old) return old;
            return {
              ...old,
              selectedCourses: old.selectedCourses.map((course) =>
                course.id === result.selectedCourse.id ? result.selectedCourse : course
              ),
            };
          }
        );
      }
      queryClient.invalidateQueries({ queryKey: ['application', trackingCode] });

      const updated = result.selectedCourse;
      const courseLabel = updated?.courseName || updated?.courseCode || 'Ders';
      const targetCode = updated?.targetCourseCode || '';

      showFeedback(
        `Hedef ders güncellendi: ${courseLabel}${targetCode ? ` → ${targetCode}` : ''}`
      );

      if (result.warnings && result.warnings.length > 0) {
        setTargetWarningsAlert({
          courseLabel,
          targetCode,
          warnings: result.warnings,
        });
      } else {
        setTargetWarningsAlert(null);
      }
    },
    onError: (err: unknown) => {
      showFeedback((err as Error).message || 'Hedef ders güncellenirken hata oluştu.', 'error');
    },
  });

  // Mutation: Update exemption status (PATCH /exemption-status)
  const updateExemptionStatusMutation = useMutation({
    mutationFn: (params: { courseId: number; exemptionStatus: ExemptionStatus }) =>
      exemptionApi.updateCourseExemptionStatus(
        trackingCode!,
        params.courseId,
        params.exemptionStatus
      ),
    onSuccess: (updatedStatus: ExemptionStatus, vars) => {
      queryClient.setQueryData<ApplicationResponseDto>(
        ['application', trackingCode],
        (old) => {
          if (!old) return old;
          return {
            ...old,
            selectedCourses: old.selectedCourses.map((course) =>
              course.id === vars.courseId
                ? { ...course, exemptionStatus: updatedStatus }
                : course
            ),
          };
        }
      );
      queryClient.invalidateQueries({ queryKey: ['application', trackingCode] });
      const statusLabel =
        updatedStatus === 'PASSED'
          ? 'Kabul'
          : updatedStatus === 'FAILED'
          ? 'Ret'
          : 'Beklemede';
      showFeedback(`Muafiyet durumu güncellendi: ${statusLabel}`);
    },
    onError: (err: unknown) => {
      showFeedback((err as Error).message || 'Muafiyet durumu güncellenirken hata oluştu.', 'error');
    },
  });

  // Mutation: Change curriculum academic year (PUT /academic-year)
  const updateAcademicYearMutation = useMutation({
    mutationFn: (academicYear: string) =>
      exemptionApi.updateAcademicYear(trackingCode!, academicYear),
    onSuccess: async (updatedApp: ApplicationResponseDto, newAcademicYear: string) => {
      const targetYear = updatedApp.academicYear || newAcademicYear;
      setTargetWarningsAlert(null);

      try {
        await queryClient.fetchQuery({
          queryKey: ['erciyes-courses-year', targetYear],
          queryFn: () => exemptionApi.getCoursesByAcademicYear(targetYear),
          staleTime: 0,
        });
      } catch {
        queryClient.invalidateQueries({ queryKey: ['erciyes-courses-year', targetYear] });
      }

      queryClient.setQueryData(['application', trackingCode], updatedApp);
      if (updatedApp.trackingCode && updatedApp.trackingCode !== trackingCode) {
        queryClient.setQueryData(['application', updatedApp.trackingCode], updatedApp);
      }

      const unmappedCourses = (updatedApp.selectedCourses || []).filter(
        (c) => !c.targetCourseCode || !c.targetCourseCode.trim()
      );
      if (unmappedCourses.length > 0) {
        setYearSwitchNotice({
          academicYear: targetYear,
          resetCourseCodes: unmappedCourses.map((c) => c.courseCode),
        });
      } else {
        setYearSwitchNotice(null);
      }

      queryClient.invalidateQueries({
        queryKey: ['exemption-reports', trackingCode],
      });

      const coursesWithIds = (updatedApp.selectedCourses || []).filter(
        (c): c is typeof c & { id: number } => typeof c.id === 'number'
      );

      if (coursesWithIds.length > 0) {
        const settled = await Promise.allSettled(
          coursesWithIds.map(async (c) => {
            const reports = await queryClient.fetchQuery({
              queryKey: ['exemption-reports', trackingCode, c.id, targetYear],
              queryFn: () => exemptionApi.getExemptionReports(trackingCode!, c.id),
              staleTime: 0,
            });
            return { courseId: c.id, reports };
          })
        );

        const nextCounts: Record<number, number> = {};
        let openModalFreshReports: ExemptionResponseDto[] | null = null;
        for (const item of settled) {
          if (item.status === 'fulfilled') {
            nextCounts[item.value.courseId] = item.value.reports.length;
            if (
              similarityModalData &&
              similarityModalData.courseId === item.value.courseId
            ) {
              openModalFreshReports = item.value.reports;
            }
          }
        }
        setRefetchedReportCounts(nextCounts);

        if (similarityModalData && openModalFreshReports !== null) {
          const updatedCourse = updatedApp.selectedCourses.find(
            (c) => c.id === similarityModalData.courseId
          );
          setSimilarityModalData({
            ...similarityModalData,
            targetCourseName: updatedCourse?.targetCourseCode || '',
            results: openModalFreshReports,
          });
          setCandidateFilter('ALL');
        }
      }

      showFeedback(
        unmappedCourses.length > 0
          ? `Müfredat ${targetYear} oldu — ${unmappedCourses.length} ders sıfırlandı.`
          : `Müfredat ${targetYear} olarak güncellendi.`
      );
    },
    onError: (err: unknown) => {
      showFeedback((err as Error).message || 'Müfredat yılı güncellenemedi.', 'error');
    },
  });

  // Mutation: Update overall application status (PATCH /status)
  const updateAppStatusMutation = useMutation({
    mutationFn: (status: 'PENDING' | 'CONCLUDED') =>
      exemptionApi.updateApplicationStatus(trackingCode!, status),
    onSuccess: (updated) => {
      queryClient.setQueryData(['application', trackingCode], updated);
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      showFeedback(
        `Başvuru durumu: ${updated.applicationStatus === 'CONCLUDED' ? 'Sonuçlandı' : 'Beklemede'}`
      );
    },
    onError: (err: unknown) => {
      showFeedback((err as Error).message || 'Başvuru durumu güncellenemedi.', 'error');
    },
  });

  // Mutation: Delete course
  const deleteCourseMutation = useMutation({
    mutationFn: (courseId: number) =>
      exemptionApi.deleteCourse(trackingCode!, courseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['application', trackingCode] });
      showFeedback('Ders başvurudan kaldırıldı.');
    },
    onError: (err: unknown) => {
      showFeedback((err as Error).message || 'Ders silinemedi.', 'error');
    },
  });

  // Mutation: Add new course
  const addCourseMutation = useMutation({
    mutationFn: (vars: { courseDto: SelectedCourseRequestDto; file: File }) =>
      exemptionApi.addCourse(trackingCode!, vars.courseDto, vars.file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['application', trackingCode] });
      setIsAddCourseModalOpen(false);
      resetAddCourseForm();
      showFeedback('Yeni ders eklendi.');
    },
    onError: (err: unknown) => {
      setAddCourseError((err as Error).message || 'Ders eklenirken bir hata oluştu.');
    },
  });

  // Mutation: Similarity analysis
  const [evaluatingCourseId, setEvaluatingCourseId] = useState<number | null>(null);
  const [isForcingModel, setIsForcingModel] = useState<boolean>(false);
  const evaluateSimilarityMutation = useMutation({
    mutationFn: (vars: { courseId: number; forceReevaluate?: boolean }) => {
      setIsForcingModel(!!vars.forceReevaluate);
      return exemptionApi.evaluateExemption(trackingCode!, vars.courseId, vars.forceReevaluate);
    },
    onMutate: (vars) => setEvaluatingCourseId(vars.courseId),
    onSettled: () => {
      setEvaluatingCourseId(null);
      setIsForcingModel(false);
    },
    onSuccess: (results, vars) => {
      const course = activeApp?.selectedCourses.find((c) => c.id === vars.courseId);
      setRefetchedReportCounts((prev) => ({ ...prev, [vars.courseId]: results.length }));
      setSimilarityModalData({
        courseId: vars.courseId,
        courseCode: course?.courseCode || '',
        courseName: course?.courseName || '',
        targetCourseName: course?.targetCourseCode || '',
        results,
      });
      setCandidateFilter('ALL');
      showFeedback(
        vars.forceReevaluate
          ? 'Yapay zeka analizi yeniden çalıştırıldı.'
          : 'Benzerlik raporu açıldı.'
      );
    },
    onError: (err: unknown) => {
      showFeedback((err as Error).message || 'Benzerlik analizi yapılamadı.', 'error');
    },
  });

  const resetAddCourseForm = () => {
    setNewCourseCode('');
    setNewCourseName('');
    setNewCourseSemester('1');
    setNewEcts(5);
    setNewGrade('AA');
    setNewCourseType('');
    setNewCourseLanguage('TURKISH');
    setNewTargetCourseCode('');
    setNewCourseFile(null);
    setAddCourseError(null);
  };

  const handleAddCourseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeApp?.applicationStatus === 'CONCLUDED') {
      setAddCourseError('Sonuçlandırılmış başvuruya ders eklenemez.');
      return;
    }
    if (!newCourseCode.trim() || !newCourseName.trim() || !newCourseFile) {
      setAddCourseError('Zorunlu alanları doldurun ve içerik PDF yükleyin.');
      return;
    }

    if (!newTargetCourseCode.trim()) {
      setAddCourseError('Hedef Erciyes dersini seçiniz.');
      return;
    }

    const payload: SelectedCourseRequestDto = {
      courseCode: newCourseCode.trim().toUpperCase(),
      courseName: newCourseName.trim(),
      semester: newCourseSemester.trim() || '1',
      ects: Number(newEcts),
      grade: newGrade,
      courseLanguage: newCourseLanguage,
      targetCourseCode: newTargetCourseCode.trim().toUpperCase(),
      ...(newCourseType ? { courseType: newCourseType } : {}),
    };

    addCourseMutation.mutate({ courseDto: payload, file: newCourseFile });
  };

  if (isLoading) {
    return (
      <div className="py-16 text-center text-slate-500 dark:text-slate-400">
        <div className="w-7 h-7 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm font-medium">Başvuru yükleniyor...</p>
      </div>
    );
  }

  if (isError && error instanceof ApiError && error.status === 403) {
    return <AccessDeniedView message={error.message} />;
  }

  if (isError || !activeApp) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl p-8 border border-rose-200 dark:border-rose-800 text-center space-y-3">
        <p className="text-base font-semibold text-rose-600 dark:text-rose-400">
          {(error as Error)?.message || 'Başvuru kaydı bulunamadı.'}
        </p>
        <button
          onClick={() => navigate('/komisyon')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Başvurulara Dön</span>
        </button>
      </div>
    );
  }

  const isConcluded = activeApp.applicationStatus === 'CONCLUDED';
  const passedCount = activeApp.selectedCourses.filter((c) => c.exemptionStatus === 'PASSED').length;
  const failedCount = activeApp.selectedCourses.filter((c) => c.exemptionStatus === 'FAILED').length;
  const pendingCount = activeApp.selectedCourses.filter((c) => c.exemptionStatus === 'PENDING').length;
  const unmappedCount = activeApp.selectedCourses.filter(
    (c) => !c.targetCourseCode || !c.targetCourseCode.trim()
  ).length;
  const hasPendingCourses = pendingCount > 0;

  const yearOptions = Array.from(
    new Set([
      ...(activeApp.academicYear ? [activeApp.academicYear] : []),
      ...academicYears,
    ])
  );

  return (
    <div className="space-y-4 w-full">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <button
          onClick={() => navigate('/komisyon')}
          className="h-9 inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-brand-600 dark:hover:text-brand-400 bg-white dark:bg-slate-900 px-3.5 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm transition-colors self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Başvurular</span>
        </button>

        <div className="flex items-center gap-2.5 flex-wrap">
          {actionFeedback && (
            <span
              className={`text-sm font-medium px-3.5 py-1.5 rounded-lg border ${
                actionFeedback.type === 'error'
                  ? 'bg-rose-50 text-rose-800 dark:bg-rose-950/70 dark:text-rose-200 border-rose-200 dark:border-rose-800'
                  : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
              }`}
            >
              {actionFeedback.message}
            </span>
          )}

          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-9 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 px-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 text-slate-500 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>
        </div>
      </div>

      {/* Non-blocking Target Warnings Alert */}
      {targetWarningsAlert && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold">
                Kaydedildi — Uyarılar ({targetWarningsAlert.courseLabel}
                {targetWarningsAlert.targetCode ? ` → ${targetWarningsAlert.targetCode}` : ''})
              </p>
              <ul className="list-disc list-inside text-amber-900 dark:text-amber-200 space-y-0.5">
                {targetWarningsAlert.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTargetWarningsAlert(null)}
            className="text-amber-600 dark:text-amber-400 hover:text-amber-900 dark:hover:text-amber-200 p-1 rounded-md flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Concluded Lock Banner */}
      {isConcluded && (
        <div className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Lock className="w-4 h-4 text-slate-500" />
            <span>Sonuçlandı — Düzenleme Kilitli</span>
          </div>
          <button
            type="button"
            onClick={() => updateAppStatusMutation.mutate('PENDING')}
            disabled={updateAppStatusMutation.isPending}
            className="h-8 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-3 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 transition-colors self-start sm:self-auto"
          >
            <Unlock className="w-3.5 h-3.5" />
            <span>Yeniden İncelemeye Al</span>
          </button>
        </div>
      )}

      {/* Unmapped Courses Banner */}
      {unmappedCount > 0 && (
        <div className="px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100 flex items-center gap-2.5 text-sm font-semibold">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
          <span>
            {yearSwitchNotice
              ? `${yearSwitchNotice.academicYear} müfredatında karşılığı bulunmayan ${unmappedCount} ders sıfırlandı — hedef ders seçin veya Ret verin.`
              : `${unmappedCount} dersin hedef eşleştirmesi boş — hedef ders seçin veya Ret verin.`}
          </span>
        </div>
      )}

      {/* Application Summary Header Card */}
      <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        {/* Top Row: Student Info + Primary Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {activeApp.student.firstName} {activeApp.student.lastName}
              </h1>
              <span className="font-mono text-xs sm:text-sm font-semibold text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/70 px-2.5 py-0.5 rounded-md border border-brand-200 dark:border-brand-800">
                {activeApp.trackingCode}
              </span>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                  isConcluded
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                }`}
              >
                {isConcluded ? 'Sonuçlandı' : 'Beklemede'}
              </span>
            </div>

            <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400 flex-wrap">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-slate-400" />
                <span className="font-medium">{activeApp.student.university}</span>
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <GraduationCap className="w-4 h-4 text-slate-400" />
                <span>{getTransferTypeLabel(activeApp.transferType)}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() =>
                setPdfPreview({
                  title: `Transkript — ${activeApp.student.firstName} ${activeApp.student.lastName}`,
                  filename: `transkript-${activeApp.trackingCode}.pdf`,
                  fetcher: () => exemptionApi.fetchTranscriptPdf(activeApp.trackingCode),
                })
              }
              className="h-9 inline-flex items-center gap-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors"
            >
              <FileText className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <span>Transkript PDF</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </button>

            <button
              onClick={() => {
                if (isConcluded) return;
                resetAddCourseForm();
                setIsAddCourseModalOpen(true);
              }}
              disabled={isConcluded}
              title={isConcluded ? 'Sonuçlanan başvuruya ders eklenemez' : 'Yeni ders ekle'}
              className="h-9 inline-flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold px-3.5 rounded-lg transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              <span>Ders Ekle</span>
            </button>
          </div>
        </div>

        {/* Bottom Row: Assigned Grade, Curriculum Year Switcher, and Counters */}
        <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Live Assigned Grade & Total Credits */}
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-200 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800">
              <Award className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>
                Atanan Sınıf:{' '}
                <strong>{getAssignedGradeLabel(activeApp.assignedInfo?.assignedGrade)}</strong>
              </span>
            </span>

            {activeApp.assignedInfo?.sumOfCredits != null && (
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold bg-sky-50 dark:bg-sky-950/70 text-sky-800 dark:text-sky-200 px-3 py-1.5 rounded-lg border border-sky-200 dark:border-sky-800 tabular-nums">
                <span>
                  Toplam Kredi: <strong>{activeApp.assignedInfo.sumOfCredits} AKTS</strong>
                </span>
              </span>
            )}

            {/* Curriculum Year Selector */}
            <div className="inline-flex items-center gap-2 bg-slate-50 dark:bg-slate-800/80 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
              <Calendar className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <label htmlFor="committee-academic-year" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Müfredat:
              </label>
              <select
                id="committee-academic-year"
                value={activeApp.academicYear || ''}
                disabled={isConcluded || updateAcademicYearMutation.isPending || yearOptions.length === 0}
                onChange={(e) => {
                  const nextYear = e.target.value;
                  if (nextYear && nextYear !== activeApp.academicYear) {
                    updateAcademicYearMutation.mutate(nextYear);
                  }
                }}
                className="font-mono font-semibold text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-2 py-0.5 rounded border border-slate-300 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {yearOptions.length === 0 ? (
                  <option value="">Yükleniyor...</option>
                ) : (
                  yearOptions.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))
                )}
              </select>
              {updateAcademicYearMutation.isPending && (
                <div className="w-3.5 h-3.5 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
              )}
            </div>
          </div>

          {/* Decision Counters */}
          <div className="flex items-center gap-3 text-sm tabular-nums flex-wrap">
            <span className="text-slate-600 dark:text-slate-300">
              Toplam: <strong className="text-slate-900 dark:text-white">{activeApp.selectedCourses.length}</strong>
            </span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
              Kabul: <strong>{passedCount}</strong>
            </span>
            <span className="text-rose-700 dark:text-rose-400 font-medium">
              Ret: <strong>{failedCount}</strong>
            </span>
            <span className="text-amber-700 dark:text-amber-400 font-medium">
              Bekleyen: <strong>{pendingCount}</strong>
            </span>
            {unmappedCount > 0 && (
              <span className="text-amber-700 dark:text-amber-400 font-semibold">
                Eşleşmemiş: <strong>{unmappedCount}</strong>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Courses List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <span>Ders Eşleştirmeleri ({activeApp.selectedCourses.length})</span>
          </h2>
        </div>

        {activeApp.selectedCourses.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-xl p-10 text-center text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-800 text-sm font-medium">
            Kayıtlı ders yok.
          </div>
        ) : (
          activeApp.selectedCourses.map((c, idx) => {
            const courseId = c.id ?? (idx + 1);
            const hasTargetCourse = Boolean(c.targetCourseCode && c.targetCourseCode.trim());
            const targetCourseObj = hasTargetCourse
              ? erciyesCourses.find((ec) => ec.courseCode === c.targetCourseCode)
              : undefined;
            const isEvaluating = evaluatingCourseId === courseId;
            const isResetUnmapped = !hasTargetCourse;
            const knownReportCount = refetchedReportCounts[courseId];

            return (
              <div
                key={c.id ?? `${c.courseCode}-${idx}`}
                className={`rounded-xl border shadow-sm transition-colors p-4 sm:p-5 space-y-4 ${
                  isResetUnmapped
                    ? 'bg-amber-50/30 dark:bg-amber-950/15 border-amber-400 dark:border-amber-600 ring-1 ring-amber-400/30'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                }`}
              >
                {/* Unmapped warning strip */}
                {isResetUnmapped && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs sm:text-sm font-semibold">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                    <span>Hedef ders boş (Beklemede) — hedef ders seçin veya Ret verin</span>
                  </div>
                )}

                {/* Comparison Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                  {/* LEFT: Source Course */}
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Kaynak Ders
                        </span>
                        <span className="font-mono text-sm font-bold px-2.5 py-0.5 rounded-md bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
                          {c.courseCode}
                        </span>
                      </div>

                      <h3 className="font-bold text-slate-900 dark:text-white text-base leading-snug">
                        {c.courseName}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap tabular-nums">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800 text-sm font-semibold">
                        <Award className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                        <span><strong>{c.ects}</strong> AKTS</span>
                      </span>

                      {c.grade && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 font-mono text-sm font-bold">
                          Not: {c.grade}
                        </span>
                      )}

                      {c.courseType && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-medium border border-slate-200 dark:border-slate-700">
                          {getCourseTypeLabel(c.courseType)}
                        </span>
                      )}

                      {c.courseLanguage && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs sm:text-sm font-medium border border-slate-200 dark:border-slate-700">
                          <Globe2 className="w-3.5 h-3.5 text-slate-400" />
                          <span>{c.courseLanguage === 'ENGLISH' ? 'İngilizce' : 'Türkçe'}</span>
                        </span>
                      )}

                      {(c.semesterName || c.semester) && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs sm:text-sm font-medium border border-slate-200 dark:border-slate-700">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{c.semesterName || c.semester}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* RIGHT: Target Course */}
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-3">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Hedef Erciyes ({activeApp.academicYear || 'Aktif'})
                        </span>
                        {targetCourseObj && (
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-md tabular-nums ${
                              c.ects >= targetCourseObj.ects
                                ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800'
                                : 'text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800'
                            }`}
                          >
                            {c.ects >= targetCourseObj.ects
                              ? `✓ AKTS Uygun (${c.ects} ≥ ${targetCourseObj.ects})`
                              : `⚠ AKTS Düşük (${c.ects} < ${targetCourseObj.ects})`}
                          </span>
                        )}
                      </div>

                      <select
                        key={`${activeApp.academicYear ?? 'year'}-${courseId}-${c.targetCourseCode ?? 'none'}`}
                        value={c.targetCourseCode || ''}
                        disabled={
                          isConcluded ||
                          updateTargetCourseMutation.isPending ||
                          updateAcademicYearMutation.isPending ||
                          isFetchingYearCourses
                        }
                        onChange={(e) => {
                          if (!isConcluded && e.target.value) {
                            updateTargetCourseMutation.mutate({
                              courseId,
                              newTargetCourseCode: e.target.value,
                            });
                          }
                        }}
                        className={`w-full h-10 text-sm font-medium px-3 border rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 disabled:opacity-50 disabled:cursor-not-allowed ${
                          isResetUnmapped
                            ? 'border-amber-400 dark:border-amber-500 bg-amber-50/40 dark:bg-amber-950/30'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        <option value="">
                          {isFetchingYearCourses
                            ? 'Müfredat dersleri yükleniyor...'
                            : '-- Hedef Ders Seçiniz --'}
                        </option>
                        {erciyesCourses.map((ec) => (
                          <option key={ec.courseCode} value={ec.courseCode}>
                            {ec.courseCode} - {ec.courseName} ({ec.ects} AKTS)
                          </option>
                        ))}
                      </select>
                    </div>

                    {targetCourseObj ? (
                      <div className="flex items-center gap-2 flex-wrap tabular-nums">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800 text-sm font-semibold">
                          <Award className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                          <span><strong>{targetCourseObj.ects}</strong> AKTS</span>
                        </span>

                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-medium border border-slate-200 dark:border-slate-700">
                          {getCourseTypeLabel(targetCourseObj.courseType)}
                        </span>

                        {targetCourseObj.semesterName && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs sm:text-sm font-medium border border-slate-200 dark:border-slate-700">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>{targetCourseObj.semesterName}</span>
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-amber-700 dark:text-amber-300 font-medium">
                        {hasTargetCourse
                          ? `${c.targetCourseCode} (${activeApp.academicYear || 'güncel'} müfredatında yok)`
                          : 'Hedef ders seçilmedi'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Footer Bar */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  {/* Tools */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() =>
                        setPdfPreview({
                          title: `Ders İçeriği — ${c.courseCode} ${c.courseName}`,
                          filename: `ders-icerigi-${activeApp.trackingCode}-${c.courseCode}.pdf`,
                          fetcher: () =>
                            exemptionApi.fetchCourseContentPdf(activeApp.trackingCode, courseId),
                        })
                      }
                      className="h-9 inline-flex items-center gap-1.5 text-sm font-medium px-3 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 transition-colors"
                    >
                      <FileText className="w-4 h-4 text-slate-400" />
                      <span>İçerik PDF</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    </button>

                    <button
                      onClick={() => evaluateSimilarityMutation.mutate({ courseId, forceReevaluate: false })}
                      disabled={isEvaluating}
                      className="h-9 inline-flex items-center gap-1.5 text-sm font-semibold px-3.5 rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-colors disabled:opacity-50"
                    >
                      {isEvaluating && !isForcingModel ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Yükleniyor...</span>
                        </>
                      ) : (
                        <>
                          <BarChart2 className="w-4 h-4" />
                          <span>
                            Benzerlik Raporu
                            {typeof knownReportCount === 'number' ? ` (${knownReportCount})` : ''}
                          </span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => evaluateSimilarityMutation.mutate({ courseId, forceReevaluate: true })}
                      disabled={isEvaluating}
                      className="h-9 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium px-3 rounded-lg text-slate-600 dark:text-slate-300 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 border border-slate-200 dark:border-slate-700 transition-colors disabled:opacity-50"
                    >
                      {isEvaluating && isForcingModel ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-purple-500/30 border-t-purple-600 rounded-full animate-spin" />
                          <span>Çalışıyor...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5 text-slate-400" />
                          <span>Modeli Çalıştır</span>
                        </>
                      )}
                    </button>

                    <button
                      disabled={isConcluded || deleteCourseMutation.isPending}
                      onClick={() => {
                        if (isConcluded) return;
                        if (confirm(`'${c.courseName}' dersini başvurudan silmek istediğinize emin misiniz?`)) {
                          deleteCourseMutation.mutate(courseId);
                        }
                      }}
                      className="h-9 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-2.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      title={isConcluded ? 'Sonuçlanan başvuruda ders silinemez' : 'Dersi Sil'}
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Sil</span>
                    </button>
                  </div>

                  {/* Decision Segmented Control */}
                  <div className="flex items-center gap-2 justify-end">
                    <span className="text-xs font-semibold text-slate-400 hidden md:inline">
                      Karar:
                    </span>
                    <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <button
                        disabled={
                          isConcluded ||
                          !hasTargetCourse ||
                          updateExemptionStatusMutation.isPending
                        }
                        onClick={() => {
                          if (isConcluded || !hasTargetCourse) return;
                          updateExemptionStatusMutation.mutate({
                            courseId,
                            exemptionStatus: 'PASSED',
                          });
                        }}
                        title={
                          isConcluded
                            ? 'Başvuru sonuçlandığı için değiştirilemez'
                            : !hasTargetCourse
                            ? 'Hedef ders atanmadan Kabul verilemez'
                            : 'Kabul'
                        }
                        className={`h-8 px-3 rounded-md text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed ${
                          c.exemptionStatus === 'PASSED'
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Kabul</span>
                      </button>

                      <button
                        disabled={isConcluded || updateExemptionStatusMutation.isPending}
                        onClick={() => {
                          if (isConcluded) return;
                          updateExemptionStatusMutation.mutate({
                            courseId,
                            exemptionStatus: 'FAILED',
                          });
                        }}
                        className={`h-8 px-3 rounded-md text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed ${
                          c.exemptionStatus === 'FAILED'
                            ? 'bg-rose-600 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400'
                        }`}
                      >
                        <X className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Ret</span>
                      </button>

                      <button
                        disabled={isConcluded || updateExemptionStatusMutation.isPending}
                        onClick={() => {
                          if (isConcluded) return;
                          updateExemptionStatusMutation.mutate({
                            courseId,
                            exemptionStatus: 'PENDING',
                          });
                        }}
                        className={`h-8 px-3 rounded-md text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed ${
                          c.exemptionStatus === 'PENDING'
                            ? 'bg-amber-500 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:text-amber-500 dark:hover:text-amber-400'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Bekle</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Finalize Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-sm tabular-nums flex-wrap">
          <span className="font-semibold text-emerald-700 dark:text-emerald-400">{passedCount} Kabul</span>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <span className="font-semibold text-rose-700 dark:text-rose-400">{failedCount} Ret</span>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <span className="font-semibold text-amber-700 dark:text-amber-400">{pendingCount} Bekleyen</span>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <span className="font-semibold text-indigo-700 dark:text-indigo-300">
            Atanan Sınıf: {getAssignedGradeLabel(activeApp.assignedInfo?.assignedGrade)}
          </span>
          {activeApp.assignedInfo?.sumOfCredits != null && (
            <>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="font-semibold text-sky-700 dark:text-sky-300">
                Toplam Kredi: {activeApp.assignedInfo.sumOfCredits} AKTS
              </span>
            </>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full lg:w-auto justify-end">
          {!isConcluded && hasPendingCourses && (
            <span className="text-xs sm:text-sm font-medium text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>Sonuçlandırmak için {pendingCount} bekleyen dersi karara bağlayınız.</span>
            </span>
          )}

          {isConcluded ? (
            <button
              onClick={() => updateAppStatusMutation.mutate('PENDING')}
              disabled={updateAppStatusMutation.isPending}
              className="h-10 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 rounded-lg border border-slate-300 dark:border-slate-700 transition-colors disabled:opacity-50"
            >
              Yeniden İncelemeye Al
            </button>
          ) : (
            <button
              onClick={() => {
                if (hasPendingCourses) return;
                updateAppStatusMutation.mutate('CONCLUDED');
              }}
              disabled={updateAppStatusMutation.isPending || hasPendingCourses}
              className="h-10 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-5 rounded-lg transition-colors shadow-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Başvuruyu Sonuçlandır</span>
            </button>
          )}
        </div>
      </div>

      {/* Modal: Yeni Ders Ekle */}
      {isAddCourseModalOpen && !isConcluded && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 max-w-xl w-full p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Yeni Ders Ekle
              </h3>
              <button
                onClick={() => setIsAddCourseModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {addCourseError && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{addCourseError}</span>
              </div>
            )}

            <form onSubmit={handleAddCourseSubmit} className="space-y-3.5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Ders Kodu *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: BM 201"
                    value={newCourseCode}
                    onChange={(e) => setNewCourseCode(e.target.value)}
                    className="w-full h-10 px-3 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-mono text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Ders Adı *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: Veri Yapıları"
                    value={newCourseName}
                    onChange={(e) => setNewCourseName(e.target.value)}
                    className="w-full h-10 px-3 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Dönem *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="1"
                    value={newCourseSemester}
                    onChange={(e) => setNewCourseSemester(e.target.value)}
                    className="w-full h-10 px-3 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    AKTS *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    required
                    value={newEcts}
                    onChange={(e) => setNewEcts(Number(e.target.value))}
                    className="w-full h-10 px-3 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Not *
                  </label>
                  <select
                    value={newGrade}
                    onChange={(e) => setNewGrade(e.target.value as Grade)}
                    className="w-full h-10 px-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm font-semibold"
                  >
                    {['AA', 'BA', 'BB', 'CB', 'CC', 'DC', 'DD', 'FD', 'FF', 'S', 'U', 'M', 'ET'].map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tür
                  </label>
                  <select
                    value={newCourseType}
                    onChange={(e) => setNewCourseType(e.target.value as CourseType | '')}
                    className="w-full h-10 px-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm"
                  >
                    <option value="">Otomatik</option>
                    <option value="MANDATORY">Zorunlu</option>
                    <option value="COMMON_MANDATORY">Ortak Zorunlu</option>
                    <option value="ELECTIVE">Seçmeli</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Öğretim Dili
                  </label>
                  <select
                    value={newCourseLanguage}
                    onChange={(e) => setNewCourseLanguage(e.target.value as 'TURKISH' | 'ENGLISH')}
                    className="w-full h-10 px-3 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm"
                  >
                    <option value="TURKISH">Türkçe</option>
                    <option value="ENGLISH">İngilizce</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Hedef Erciyes * ({activeApp.academicYear || 'Aktif'})
                  </label>
                  <select
                    required
                    value={newTargetCourseCode}
                    onChange={(e) => setNewTargetCourseCode(e.target.value)}
                    className="w-full h-10 px-3 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm"
                  >
                    <option value="">-- Hedef Ders Seçiniz --</option>
                    {erciyesCourses.map((ec) => (
                      <option key={ec.courseCode} value={ec.courseCode}>
                        {ec.courseCode} - {ec.courseName} ({ec.ects} AKTS)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  İçerik PDF *
                </label>
                <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-4 text-center">
                  <input
                    type="file"
                    accept="application/pdf"
                    required
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setNewCourseFile(e.target.files[0]);
                      }
                    }}
                    className="hidden"
                    id="new-course-pdf-input"
                  />
                  <label htmlFor="new-course-pdf-input" className="cursor-pointer block">
                    <UploadCloud className="w-6 h-6 text-slate-400 mx-auto mb-1" />
                    {newCourseFile ? (
                      <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                        {newCourseFile.name} ({(newCourseFile.size / 1024 / 1024).toFixed(2)} MB)
                      </span>
                    ) : (
                      <span className="text-sm text-slate-500 dark:text-slate-400">
                        PDF seçmek için tıklayınız
                      </span>
                    )}
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddCourseModalOpen(false)}
                  className="h-9 px-4 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={addCourseMutation.isPending}
                  className="h-9 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-4 rounded-lg text-sm shadow-sm disabled:opacity-50"
                >
                  {addCourseMutation.isPending ? 'Ekleniyor...' : 'Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Benzerlik Analizi Raporu */}
      {similarityModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-5xl w-full p-5 sm:p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            {/* Top Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-slate-900 dark:text-white text-lg">
                    Benzerlik Raporu
                  </h3>
                  <span className="text-xs font-semibold bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 px-2.5 py-0.5 rounded-full tabular-nums">
                    {similarityModalData.results.length} Aday
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 flex-wrap">
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-xs">
                    {similarityModalData.courseCode}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {similarityModalData.courseName}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  onClick={() =>
                    evaluateSimilarityMutation.mutate({
                      courseId: similarityModalData.courseId,
                      forceReevaluate: true,
                    })
                  }
                  disabled={evaluateSimilarityMutation.isPending}
                  className="h-9 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-3 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-purple-50 dark:hover:bg-purple-950/50 text-slate-700 dark:text-slate-300 hover:text-purple-700 dark:hover:text-purple-300 border border-slate-200 dark:border-slate-700 transition-colors disabled:opacity-50"
                >
                  <Sparkles
                    className={`w-3.5 h-3.5 ${
                      evaluateSimilarityMutation.isPending && isForcingModel ? 'animate-spin text-purple-600' : ''
                    }`}
                  />
                  <span>
                    {evaluateSimilarityMutation.isPending && isForcingModel ? 'Çalışıyor...' : 'Modeli Çalıştır'}
                  </span>
                </button>

                <button
                  onClick={() => setSimilarityModalData(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Candidate Selector Tabs */}
            {similarityModalData.results.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  onClick={() => setCandidateFilter('ALL')}
                  className={`h-8 text-xs sm:text-sm font-semibold px-3 rounded-lg transition-colors whitespace-nowrap ${
                    candidateFilter === 'ALL'
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Tümü ({similarityModalData.results.length})
                </button>
                {similarityModalData.results.map((r, i) => (
                  <button
                    key={i}
                    onClick={() => setCandidateFilter(i)}
                    className={`h-8 text-xs sm:text-sm font-semibold px-3 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap tabular-nums ${
                      candidateFilter === i
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span>{r.targetCourseCode || `Aday ${i + 1}`}</span>
                    <span className="font-mono text-xs opacity-90">%{r.llmSimilarityPercent?.toFixed(0)}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Empty or Reports */}
            {similarityModalData.results.length === 0 ? (
              <div className="py-10 text-center text-slate-500 dark:text-slate-400 space-y-3">
                <p className="text-sm font-medium">Bu ders için kayıtlı rapor yok.</p>
                <button
                  onClick={() =>
                    evaluateSimilarityMutation.mutate({
                      courseId: similarityModalData.courseId,
                      forceReevaluate: true,
                    })
                  }
                  className="h-9 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-4 rounded-lg text-sm shadow-sm"
                >
                  Benzerlik Analizi Başlat
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {similarityModalData.results
                  .map((res, originalIndex) => ({ res, originalIndex }))
                  .filter(({ originalIndex }) => candidateFilter === 'ALL' || candidateFilter === originalIndex)
                  .map(({ res, originalIndex }) => {
                    const currentSelectedCourse = activeApp.selectedCourses.find(
                      (c) => c.id === similarityModalData.courseId
                    );
                    const isAlreadyTarget =
                      Boolean(res.targetCourseCode && currentSelectedCourse?.targetCourseCode === res.targetCourseCode);

                    return (
                      <div
                        key={originalIndex}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-4"
                      >
                        {/* Row Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-200/80 dark:border-slate-700/80">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span className="text-xs font-bold uppercase tracking-wider bg-brand-600 text-white px-2.5 py-0.5 rounded-md">
                              {similarityModalData.results.length > 1
                                ? `${originalIndex + 1}. Aday`
                                : 'Eşleşme'}
                            </span>
                            <span className="font-mono text-sm font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-900 px-2.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                              {res.targetCourseCode || '—'}
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-white text-sm sm:text-base">
                              {res.targetCourseName || similarityModalData.targetCourseName}
                            </span>
                          </div>

                          <div>
                            {res.targetCourseCode && !isAlreadyTarget ? (
                              <button
                                disabled={isConcluded || updateTargetCourseMutation.isPending}
                                onClick={() => {
                                  if (isConcluded || !res.targetCourseCode) return;
                                  updateTargetCourseMutation.mutate({
                                    courseId: similarityModalData.courseId,
                                    newTargetCourseCode: res.targetCourseCode,
                                  });
                                }}
                                className="h-8 text-xs sm:text-sm font-semibold bg-white dark:bg-slate-900 hover:bg-brand-50 dark:hover:bg-brand-950 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 px-3 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Hedef Olarak Ata</span>
                              </button>
                            ) : isAlreadyTarget ? (
                              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-md inline-flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                <span>Mevcut Hedef</span>
                              </span>
                            ) : null}
                          </div>
                        </div>

                        {/* 3-column body */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
                          {/* Scores */}
                          <div className="lg:col-span-4 flex flex-col justify-between gap-3 p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="space-y-2.5">
                              <div className="p-3 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-800/70">
                                <div className="flex items-center justify-between text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                                  <span>Semantik Benzerlik</span>
                                  <span className="text-xl font-bold text-indigo-900 dark:text-indigo-100 tabular-nums">
                                    %{res.llmSimilarityPercent?.toFixed(1) || '0.0'}
                                  </span>
                                </div>
                                <div className="w-full bg-indigo-200/60 dark:bg-slate-800 rounded-full h-1.5 mt-2 overflow-hidden">
                                  <div
                                    className="bg-indigo-600 h-1.5 rounded-full"
                                    style={{ width: `${Math.min(100, res.llmSimilarityPercent || 0)}%` }}
                                  />
                                </div>
                              </div>

                              <div className="p-3 rounded-lg bg-teal-50/70 dark:bg-teal-950/50 border border-teal-100 dark:border-teal-800/70">
                                <div className="flex items-center justify-between text-xs font-semibold text-teal-800 dark:text-teal-300">
                                  <span>Vektörel Benzerlik</span>
                                  <span className="text-xl font-bold text-teal-900 dark:text-teal-100 tabular-nums">
                                    %{res.vectorSimilarityPercent?.toFixed(1) || '0.0'}
                                  </span>
                                </div>
                                <div className="w-full bg-teal-200/60 dark:bg-slate-800 rounded-full h-1.5 mt-2 overflow-hidden">
                                  <div
                                    className="bg-teal-600 h-1.5 rounded-full"
                                    style={{ width: `${Math.min(100, res.vectorSimilarityPercent || 0)}%` }}
                                  />
                                </div>
                              </div>
                            </div>

                            <div
                              className={`p-2 rounded-lg text-xs font-semibold text-center ${
                                (res.llmSimilarityPercent || 0) >= 70
                                  ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                                  : (res.llmSimilarityPercent || 0) >= 50
                                  ? 'bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                                  : 'bg-rose-50 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                              }`}
                            >
                              {(res.llmSimilarityPercent || 0) >= 70
                                ? '✓ Yüksek Uyum'
                                : (res.llmSimilarityPercent || 0) >= 50
                                ? '⚠ Kısmi Uyum'
                                : '✗ Düşük Uyum'}
                            </div>
                          </div>

                          {/* Missing Topics */}
                          <div className="lg:col-span-4 p-3.5 rounded-lg bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/70 flex flex-col">
                            <span className="font-bold text-amber-900 dark:text-amber-300 text-xs uppercase tracking-wider flex items-center gap-1.5 mb-2">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                              <span>Eksik Konular</span>
                            </span>
                            <div className="text-sm text-amber-950 dark:text-amber-200 leading-relaxed max-h-56 overflow-y-auto pr-1 whitespace-pre-line">
                              {res.missingTopics || 'Eksik konu belirtilmedi.'}
                            </div>
                          </div>

                          {/* LLM Report */}
                          <div className="lg:col-span-4 p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col">
                            <span className="font-bold text-slate-800 dark:text-slate-200 text-xs uppercase tracking-wider flex items-center gap-1.5 mb-2">
                              <FileText className="w-3.5 h-3.5 text-slate-500" />
                              <span>Değerlendirme Raporu</span>
                            </span>
                            <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed max-h-56 overflow-y-auto pr-1 whitespace-pre-line">
                              {res.llmReport || 'Rapor bulunamadı.'}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}

            <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setSimilarityModalData(null)}
                className="h-9 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold px-5 rounded-lg text-sm"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Authenticated PDF Preview Modal */}
      <PdfViewerModal request={pdfPreview} onClose={() => setPdfPreview(null)} />
    </div>
  );
};
