import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart2,
  Check,
  Clock,
  FileText,
  Lock,
  Plus,
  RefreshCw,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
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
import { Button } from '../ui/Button';
import { Field, PdfPicker } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { Notice } from '../ui/Notice';
import { EmptyState } from '../ui/Page';
import { Segmented } from '../ui/Segmented';
import { LoadingBlock, Spinner } from '../ui/Spinner';
import { ApplicationTag } from '../ui/StatusTag';
import { Code, Tag } from '../ui/Tag';
import { SimilarityMeter } from './SimilarityMeter';

/** Her ders için verilebilecek üç karar. */
const DECISIONS: {
  status: ExemptionStatus;
  label: string;
  icon: LucideIcon;
  selectedClass: string;
}[] = [
  { status: 'PASSED', label: 'Kabul', icon: Check, selectedClass: 'bg-ok text-ground' },
  { status: 'FAILED', label: 'Ret', icon: X, selectedClass: 'bg-bad text-ground' },
  { status: 'PENDING', label: 'Bekle', icon: Clock, selectedClass: 'bg-wait-soft text-wait' },
];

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
    return <LoadingBlock label="Başvuru yükleniyor..." />;
  }

  if (isError && error instanceof ApiError && error.status === 403) {
    return <AccessDeniedView message={error.message} />;
  }

  if (isError || !activeApp) {
    return (
      <EmptyState
        action={
          <Button
            variant="outline"
            onClick={() => navigate('/komisyon')}
            icon={<ArrowLeft className="h-5 w-5" />}
          >
            Başvurulara Dön
          </Button>
        }
      >
        <p className="font-medium text-bad">
          {(error as Error)?.message || 'Başvuru kaydı bulunamadı.'}
        </p>
      </EmptyState>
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
    <div className="w-full space-y-8">
      {/* Başlık */}
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate('/komisyon')}
          className="inline-flex items-center gap-2 font-medium text-primary underline-offset-4 hover:underline"
        >
          <ArrowLeft className="h-5 w-5" />
          Başvurular
        </button>

        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
          <div className="min-w-0">
            <h1 className="break-words text-4xl leading-none sm:text-5xl">
              {activeApp.student.firstName} {activeApp.student.lastName}
            </h1>
            <p className="mt-3 text-lg text-muted">
              {activeApp.student.university}, {getTransferTypeLabel(activeApp.transferType)}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <ApplicationTag status={activeApp.applicationStatus} />
              <Code>{activeApp.trackingCode}</Code>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="quiet"
              onClick={() => refetch()}
              disabled={isFetching}
              icon={<RefreshCw className={`h-5 w-5 ${isFetching ? 'animate-spin' : ''}`} />}
            >
              Yenile
            </Button>
            <Button
              type="button"
              variant="outline"
              icon={<FileText className="h-5 w-5" />}
              onClick={() =>
                setPdfPreview({
                  title: `Transkript — ${activeApp.student.firstName} ${activeApp.student.lastName}`,
                  filename: `transkript-${activeApp.trackingCode}.pdf`,
                  fetcher: () => exemptionApi.fetchTranscriptPdf(activeApp.trackingCode),
                })
              }
            >
              Transkript PDF
            </Button>
            <Button
              onClick={() => {
                if (isConcluded) return;
                resetAddCourseForm();
                setIsAddCourseModalOpen(true);
              }}
              disabled={isConcluded}
              title={isConcluded ? 'Sonuçlanan başvuruya ders eklenemez' : 'Yeni ders ekle'}
              icon={<Plus className="h-5 w-5" />}
            >
              Ders Ekle
            </Button>
          </div>
        </div>
      </div>

      {/* Uyarılar */}
      {isConcluded && (
        <Notice
          tone="ok"
          icon={<Lock className="h-5 w-5" />}
          title="Başvuru sonuçlandı, düzenleme kilitli"
          action={
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => updateAppStatusMutation.mutate('PENDING')}
              disabled={updateAppStatusMutation.isPending}
              icon={<Unlock className="h-4 w-4" />}
            >
              Yeniden İncelemeye Al
            </Button>
          }
        />
      )}

      {targetWarningsAlert && (
        <Notice
          tone="wait"
          title={`Kaydedildi, uyarılar var (${targetWarningsAlert.courseLabel}${
            targetWarningsAlert.targetCode ? ` → ${targetWarningsAlert.targetCode}` : ''
          })`}
          onClose={() => setTargetWarningsAlert(null)}
        >
          <ul className="mt-1 list-inside list-disc">
            {targetWarningsAlert.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </Notice>
      )}

      {unmappedCount > 0 && (
        <Notice tone="wait">
          {yearSwitchNotice
            ? `${yearSwitchNotice.academicYear} müfredatında karşılığı bulunmayan ${unmappedCount} ders sıfırlandı. Hedef ders seçin veya Ret verin.`
            : `${unmappedCount} dersin hedef eşleştirmesi boş. Hedef ders seçin veya Ret verin.`}
        </Notice>
      )}

      {/* Atanan sınıf, kredi ve müfredat yılı */}
      <section className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5 rounded-panel bg-panel px-6 py-5">
        <dl className="flex flex-wrap gap-x-12 gap-y-4">
          <div className="flex flex-col-reverse">
            <dt className="text-sm text-muted">atanan sınıf</dt>
            <dd className="font-display text-3xl font-bold leading-tight">
              {getAssignedGradeLabel(activeApp.assignedInfo?.assignedGrade)}
            </dd>
          </div>
          {activeApp.assignedInfo?.sumOfCredits != null && (
            <div className="flex flex-col-reverse">
              <dt className="text-sm text-muted">toplam AKTS</dt>
              <dd className="font-display text-3xl font-bold leading-tight tabular-nums">
                {activeApp.assignedInfo.sumOfCredits}
              </dd>
            </div>
          )}
        </dl>

        <div className="flex items-center gap-3">
          <label htmlFor="committee-academic-year" className="text-muted">
            Müfredat yılı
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
            className="input w-40 tabular-nums"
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
          {updateAcademicYearMutation.isPending && <Spinner className="h-5 w-5 text-primary" />}
        </div>
      </section>

      {/* Ders eşleştirmeleri */}
      <section className="space-y-4">
        <h2 className="text-2xl">
          Ders eşleştirmeleri{' '}
          <span className="text-muted tabular-nums">{activeApp.selectedCourses.length}</span>
        </h2>

        {activeApp.selectedCourses.length === 0 ? (
          <EmptyState>Kayıtlı ders yok.</EmptyState>
        ) : (
          <ul className="space-y-4">
            {activeApp.selectedCourses.map((c, idx) => {
              const courseId = c.id ?? (idx + 1);
              const hasTargetCourse = Boolean(c.targetCourseCode && c.targetCourseCode.trim());
              const targetCourseObj = hasTargetCourse
                ? erciyesCourses.find((ec) => ec.courseCode === c.targetCourseCode)
                : undefined;
              const isEvaluating = evaluatingCourseId === courseId;
              const isResetUnmapped = !hasTargetCourse;
              const knownReportCount = refetchedReportCounts[courseId];

              return (
                <li
                  key={c.id ?? `${c.courseCode}-${idx}`}
                  className="overflow-hidden rounded-panel bg-panel"
                >
                  {/* Kaynak → hedef */}
                  <div className="grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
                    <div className="p-5 sm:p-6">
                      <p className="text-sm text-muted">Kaynak ders</p>
                      <h3 className="mt-1 text-xl leading-snug">{c.courseName}</h3>
                      <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                        <Code>{c.courseCode}</Code>
                        <span>{c.ects} AKTS</span>
                        {c.grade && <span>Not: <strong className="font-semibold">{c.grade}</strong></span>}
                      </p>
                      <p className="mt-1 flex flex-wrap gap-x-4 text-muted">
                        {c.courseType && <span>{getCourseTypeLabel(c.courseType)}</span>}
                        {c.courseLanguage && (
                          <span>{c.courseLanguage === 'ENGLISH' ? 'İngilizce' : 'Türkçe'}</span>
                        )}
                        {(c.semesterName || c.semester) && <span>{c.semesterName || c.semester}</span>}
                      </p>
                    </div>

                    <div className="hidden items-center text-control lg:flex">
                      <ArrowRight className="h-7 w-7" />
                    </div>

                    <div className="border-t border-line p-5 sm:p-6 lg:border-t-0">
                      <label
                        htmlFor={`target-course-${courseId}`}
                        className="block text-sm text-muted"
                      >
                        Hedef Erciyes dersi ({activeApp.academicYear || 'Aktif'})
                      </label>
                      <select
                        id={`target-course-${courseId}`}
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
                        className={`input mt-1.5 font-medium ${isResetUnmapped ? 'border-wait' : ''}`}
                      >
                        <option value="">
                          {isFetchingYearCourses
                            ? 'Müfredat dersleri yükleniyor...'
                            : 'Hedef ders seçiniz'}
                        </option>
                        {erciyesCourses.map((ec) => (
                          <option key={ec.courseCode} value={ec.courseCode}>
                            {ec.courseCode} - {ec.courseName} ({ec.ects} AKTS)
                          </option>
                        ))}
                      </select>

                      {targetCourseObj ? (
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 tabular-nums">
                          <Tag tone={c.ects >= targetCourseObj.ects ? 'ok' : 'wait'}>
                            {c.ects >= targetCourseObj.ects
                              ? `AKTS uygun (${c.ects} ≥ ${targetCourseObj.ects})`
                              : `AKTS düşük (${c.ects} < ${targetCourseObj.ects})`}
                          </Tag>
                          <span className="text-muted">
                            {getCourseTypeLabel(targetCourseObj.courseType)}
                          </span>
                          {targetCourseObj.semesterName && (
                            <span className="text-muted">{targetCourseObj.semesterName}</span>
                          )}
                        </div>
                      ) : (
                        <p className="mt-2.5 flex items-start gap-2 font-medium text-wait">
                          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
                          {hasTargetCourse
                            ? `${c.targetCourseCode} (${activeApp.academicYear || 'güncel'} müfredatında yok)`
                            : 'Hedef ders boş. Hedef ders seçin veya Ret verin.'}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Araçlar ve karar */}
                  <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t border-line px-5 py-4 sm:px-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        onClick={() =>
                          evaluateSimilarityMutation.mutate({ courseId, forceReevaluate: false })
                        }
                        disabled={isEvaluating}
                        busy={isEvaluating && !isForcingModel}
                        icon={<BarChart2 className="h-4 w-4" />}
                      >
                        {isEvaluating && !isForcingModel
                          ? 'Yükleniyor...'
                          : `Benzerlik Raporu${
                              typeof knownReportCount === 'number' ? ` (${knownReportCount})` : ''
                            }`}
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          evaluateSimilarityMutation.mutate({ courseId, forceReevaluate: true })
                        }
                        disabled={isEvaluating}
                        busy={isEvaluating && isForcingModel}
                      >
                        {isEvaluating && isForcingModel ? 'Çalışıyor...' : 'Modeli Çalıştır'}
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={<FileText className="h-4 w-4" />}
                        onClick={() =>
                          setPdfPreview({
                            title: `Ders İçeriği — ${c.courseCode} ${c.courseName}`,
                            filename: `ders-icerigi-${activeApp.trackingCode}-${c.courseCode}.pdf`,
                            fetcher: () =>
                              exemptionApi.fetchCourseContentPdf(activeApp.trackingCode, courseId),
                          })
                        }
                      >
                        İçerik PDF
                      </Button>

                      <Button
                        variant="quiet"
                        size="sm"
                        icon={<Trash2 className="h-4 w-4" />}
                        disabled={isConcluded || deleteCourseMutation.isPending}
                        onClick={() => {
                          if (isConcluded) return;
                          if (confirm(`'${c.courseName}' dersini başvurudan silmek istediğinize emin misiniz?`)) {
                            deleteCourseMutation.mutate(courseId);
                          }
                        }}
                        title={isConcluded ? 'Sonuçlanan başvuruda ders silinemez' : 'Dersi Sil'}
                      >
                        Sil
                      </Button>
                    </div>

                    <div
                      role="group"
                      aria-label={`${c.courseName} için karar`}
                      className="flex w-full gap-1 rounded-full bg-ground p-1 sm:w-auto"
                    >
                      {DECISIONS.map((decision) => {
                        const selected = c.exemptionStatus === decision.status;
                        const needsTarget = decision.status === 'PASSED' && !hasTargetCourse;
                        return (
                          <button
                            key={decision.status}
                            type="button"
                            aria-pressed={selected}
                            disabled={
                              isConcluded || needsTarget || updateExemptionStatusMutation.isPending
                            }
                            onClick={() => {
                              if (isConcluded || needsTarget) return;
                              updateExemptionStatusMutation.mutate({
                                courseId,
                                exemptionStatus: decision.status,
                              });
                            }}
                            title={
                              isConcluded
                                ? 'Başvuru sonuçlandığı için değiştirilemez'
                                : needsTarget
                                ? 'Hedef ders atanmadan Kabul verilemez'
                                : decision.label
                            }
                            className={`inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full px-4 font-semibold transition-colors disabled:cursor-not-allowed sm:flex-none ${
                              selected
                                ? decision.selectedClass
                                : 'text-muted enabled:hover:bg-soft enabled:hover:text-ink disabled:opacity-45'
                            }`}
                          >
                            <decision.icon className="h-5 w-5" />
                            {decision.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Ekranın altında sabit kalan karar özeti */}
      <div className="action-bar gap-x-6 gap-y-3 py-4 pl-6 pr-3 sm:sticky sm:py-3">
        <div className="min-w-0">
          <p className="flex flex-wrap gap-x-5 font-semibold tabular-nums">
            <span>{passedCount} kabul</span>
            <span>{failedCount} ret</span>
            <span className={hasPendingCourses ? 'rounded-full bg-white/20 px-2.5 py-0.5' : ''}>{pendingCount} bekleyen</span>
          </p>
          {!isConcluded && hasPendingCourses && (
            <p className="text-sm text-white/80">
              Sonuçlandırmak için {pendingCount} bekleyen dersi karara bağlayınız.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            if (isConcluded) {
              updateAppStatusMutation.mutate('PENDING');
              return;
            }
            if (hasPendingCourses) return;
            updateAppStatusMutation.mutate('CONCLUDED');
          }}
          disabled={updateAppStatusMutation.isPending || (!isConcluded && hasPendingCourses)}
          className="inline-flex h-11 flex-shrink-0 items-center gap-2 rounded-full bg-snow px-6 font-semibold text-shell transition-opacity hover:opacity-90 focus-visible:outline-white disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/70"
        >
          {isConcluded ? <Unlock className="h-5 w-5" /> : <Check className="h-5 w-5" />}
          {isConcluded ? 'Yeniden İncelemeye Al' : 'Başvuruyu Sonuçlandır'}
        </button>
      </div>

      {/* Pencere: yeni ders */}
      {isAddCourseModalOpen && !isConcluded && (
        <Modal title="Yeni ders ekle" size="md" onClose={() => setIsAddCourseModalOpen(false)}>
          <form onSubmit={handleAddCourseSubmit} className="space-y-5">
            {addCourseError && <Notice tone="bad">{addCourseError}</Notice>}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Ders kodu *" htmlFor="new-course-code">
                <input
                  id="new-course-code"
                  type="text"
                  required
                  placeholder="Örn: BM 201"
                  value={newCourseCode}
                  onChange={(e) => setNewCourseCode(e.target.value)}
                  className="input"
                />
              </Field>
              <Field label="Ders adı *" htmlFor="new-course-name" className="sm:col-span-2">
                <input
                  id="new-course-name"
                  type="text"
                  required
                  placeholder="Örn: Veri Yapıları"
                  value={newCourseName}
                  onChange={(e) => setNewCourseName(e.target.value)}
                  className="input"
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Field label="Dönem *" htmlFor="new-course-semester">
                <input
                  id="new-course-semester"
                  type="text"
                  required
                  placeholder="1"
                  value={newCourseSemester}
                  onChange={(e) => setNewCourseSemester(e.target.value)}
                  className="input"
                />
              </Field>
              <Field label="AKTS *" htmlFor="new-course-ects">
                <input
                  id="new-course-ects"
                  type="number"
                  min="1"
                  max="30"
                  required
                  value={newEcts}
                  onChange={(e) => setNewEcts(Number(e.target.value))}
                  className="input tabular-nums"
                />
              </Field>
              <Field label="Not *" htmlFor="new-course-grade">
                <select
                  id="new-course-grade"
                  value={newGrade}
                  onChange={(e) => setNewGrade(e.target.value as Grade)}
                  className="input"
                >
                  {['AA', 'BA', 'BB', 'CB', 'CC', 'DC', 'DD', 'FD', 'FF', 'S', 'U', 'M', 'ET'].map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </Field>
              <Field label="Tür" htmlFor="new-course-type">
                <select
                  id="new-course-type"
                  value={newCourseType}
                  onChange={(e) => setNewCourseType(e.target.value as CourseType | '')}
                  className="input"
                >
                  <option value="">Otomatik</option>
                  <option value="MANDATORY">Zorunlu</option>
                  <option value="COMMON_MANDATORY">Ortak Zorunlu</option>
                  <option value="ELECTIVE">Seçmeli</option>
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Öğretim dili" htmlFor="new-course-language">
                <select
                  id="new-course-language"
                  value={newCourseLanguage}
                  onChange={(e) => setNewCourseLanguage(e.target.value as 'TURKISH' | 'ENGLISH')}
                  className="input"
                >
                  <option value="TURKISH">Türkçe</option>
                  <option value="ENGLISH">İngilizce</option>
                </select>
              </Field>
              <Field
                label="Hedef Erciyes dersi *"
                hint={activeApp.academicYear || 'Aktif'}
                htmlFor="new-course-target"
                className="sm:col-span-2"
              >
                <select
                  id="new-course-target"
                  required
                  value={newTargetCourseCode}
                  onChange={(e) => setNewTargetCourseCode(e.target.value)}
                  className="input"
                >
                  <option value="">Hedef ders seçiniz</option>
                  {erciyesCourses.map((ec) => (
                    <option key={ec.courseCode} value={ec.courseCode}>
                      {ec.courseCode} - {ec.courseName} ({ec.ects} AKTS)
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="İçerik PDF *" htmlFor="new-course-pdf-input">
              <PdfPicker
                id="new-course-pdf-input"
                required
                file={newCourseFile}
                onSelect={setNewCourseFile}
              />
            </Field>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="quiet" onClick={() => setIsAddCourseModalOpen(false)}>
                İptal
              </Button>
              <Button type="submit" disabled={addCourseMutation.isPending} busy={addCourseMutation.isPending}>
                {addCourseMutation.isPending ? 'Ekleniyor...' : 'Kaydet'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Pencere: benzerlik raporu */}
      {similarityModalData && (
        <Modal
          title="Benzerlik raporu"
          size="lg"
          subtitle={
            <span className="flex flex-wrap gap-x-3 tabular-nums">
              <Code>{similarityModalData.courseCode}</Code>
              <span className="text-ink">{similarityModalData.courseName}</span>
              <span>{similarityModalData.results.length} aday</span>
            </span>
          }
          onClose={() => setSimilarityModalData(null)}
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                evaluateSimilarityMutation.mutate({
                  courseId: similarityModalData.courseId,
                  forceReevaluate: true,
                })
              }
              disabled={evaluateSimilarityMutation.isPending}
              busy={evaluateSimilarityMutation.isPending && isForcingModel}
            >
              {evaluateSimilarityMutation.isPending && isForcingModel
                ? 'Çalışıyor...'
                : 'Modeli Çalıştır'}
            </Button>
          }
        >
          <div className="space-y-6">
            {/* Aday seçimi */}
            {similarityModalData.results.length > 1 && (
              <Segmented
                label="Aday seçimi"
                value={String(candidateFilter)}
                onChange={(v) => setCandidateFilter(v === 'ALL' ? 'ALL' : Number(v))}
                options={[
                  { value: 'ALL', label: `Tümü (${similarityModalData.results.length})` },
                  ...similarityModalData.results.map((r, i) => ({
                    value: String(i),
                    label: `${r.targetCourseCode || `Aday ${i + 1}`} · %${r.llmSimilarityPercent?.toFixed(0) ?? '0'}`,
                  })),
                ]}
              />
            )}

            {similarityModalData.results.length === 0 ? (
              <EmptyState
                action={
                  <Button
                    onClick={() =>
                      evaluateSimilarityMutation.mutate({
                        courseId: similarityModalData.courseId,
                        forceReevaluate: true,
                      })
                    }
                  >
                    Benzerlik Analizi Başlat
                  </Button>
                }
              >
                Bu ders için kayıtlı rapor yok.
              </EmptyState>
            ) : (
              similarityModalData.results
                .map((res, originalIndex) => ({ res, originalIndex }))
                .filter(({ originalIndex }) => candidateFilter === 'ALL' || candidateFilter === originalIndex)
                .map(({ res, originalIndex }) => {
                  const currentSelectedCourse = activeApp.selectedCourses.find(
                    (c) => c.id === similarityModalData.courseId
                  );
                  const isAlreadyTarget =
                    Boolean(res.targetCourseCode && currentSelectedCourse?.targetCourseCode === res.targetCourseCode);
                  const llmPercent = res.llmSimilarityPercent || 0;
                  const verdict =
                    llmPercent >= 70
                      ? { tone: 'ok' as const, label: 'Yüksek Uyum' }
                      : llmPercent >= 50
                      ? { tone: 'wait' as const, label: 'Kısmi Uyum' }
                      : { tone: 'bad' as const, label: 'Düşük Uyum' };

                  return (
                    <article key={originalIndex} className="rounded-panel bg-panel p-5 sm:p-6">
                      <header className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm text-muted">
                            {similarityModalData.results.length > 1
                              ? `${originalIndex + 1}. aday`
                              : 'Eşleşme'}
                          </p>
                          <h3 className="mt-0.5 text-xl leading-snug">
                            {res.targetCourseName || similarityModalData.targetCourseName}
                          </h3>
                          <Code>{res.targetCourseCode || '—'}</Code>
                        </div>

                        {res.targetCourseCode && !isAlreadyTarget ? (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isConcluded || updateTargetCourseMutation.isPending}
                            onClick={() => {
                              if (isConcluded || !res.targetCourseCode) return;
                              updateTargetCourseMutation.mutate({
                                courseId: similarityModalData.courseId,
                                newTargetCourseCode: res.targetCourseCode,
                              });
                            }}
                            icon={<Check className="h-4 w-4" />}
                          >
                            Hedef Olarak Ata
                          </Button>
                        ) : isAlreadyTarget ? (
                          <Tag tone="brand" icon={<Check className="h-4 w-4" />}>Mevcut Hedef</Tag>
                        ) : null}
                      </header>

                      <div className="mt-5 grid grid-cols-1 gap-x-10 gap-y-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
                        <div className="space-y-5">
                          <SimilarityMeter label="Semantik benzerlik" percent={res.llmSimilarityPercent} large />
                          <SimilarityMeter label="Vektörel benzerlik" percent={res.vectorSimilarityPercent} />
                          <Tag tone={verdict.tone}>{verdict.label}</Tag>
                        </div>

                        <div className="grid min-w-0 grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
                          <div className="min-w-0">
                            <h4 className="font-semibold">Eksik konular</h4>
                            <div className="mt-2 max-h-64 overflow-y-auto whitespace-pre-line break-words pr-2">
                              {res.missingTopics || 'Eksik konu belirtilmedi.'}
                            </div>
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-semibold">Değerlendirme raporu</h4>
                            <div className="mt-2 max-h-64 overflow-y-auto whitespace-pre-line break-words pr-2">
                              {res.llmReport || 'Rapor bulunamadı.'}
                            </div>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })
            )}
          </div>
        </Modal>
      )}

      {/* İşlem bildirimi: sayfanın neresinde olunursa olunsun görünür */}
      {actionFeedback && (
        <div className="fixed inset-x-4 top-2 z-[60] mx-auto !mt-0 max-w-md rounded-2xl shadow-xl shadow-shell/20 lg:top-6">
          <Notice tone={actionFeedback.type === 'error' ? 'bad' : 'ok'}>{actionFeedback.message}</Notice>
        </div>
      )}

      <PdfViewerModal request={pdfPreview} onClose={() => setPdfPreview(null)} />
    </div>
  );
};
