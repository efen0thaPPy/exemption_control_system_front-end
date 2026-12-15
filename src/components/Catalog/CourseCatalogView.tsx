import React, { useState, useEffect } from 'react';
import { Database, Globe, UploadCloud } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { exemptionApi } from '../../api/exemptionApi';
import { useAuth } from '../../context/AuthContext';
import type { CourseType, TransferType } from '../../types';
import { Button } from '../ui/Button';
import { Field, PdfPicker, SearchInput } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { Notice } from '../ui/Notice';
import { EmptyState, PageHeader } from '../ui/Page';
import { Segmented } from '../ui/Segmented';
import { LoadingBlock } from '../ui/Spinner';
import { Code, Tag } from '../ui/Tag';

export const CourseCatalogView: React.FC = () => {
  const queryClient = useQueryClient();
  const { isAdmin } = useAuth();
  const [transferType, setTransferType] = useState<TransferType>(() => {
    const saved = sessionStorage.getItem('catalog_transfer_type');
    if (saved === 'LATERAL_TRANSFER' || saved === 'VERTICAL_TRANSFER' || saved === 'PREVIOUS_EDUCATION') {
      return saved;
    }
    return 'LATERAL_TRANSFER';
  });
  const [isGraduated, setIsGraduated] = useState<boolean>(false);
  const [isAssociated, setIsAssociated] = useState<boolean>(false);
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState(() => {
    return sessionStorage.getItem('catalog_search_query') || '';
  });
  const [semesterFilter, setSemesterFilter] = useState<string>(() => {
    return sessionStorage.getItem('catalog_semester_filter') || 'ALL';
  });
  const [typeFilter, setTypeFilter] = useState<string>(() => {
    return sessionStorage.getItem('catalog_type_filter') || 'ALL';
  });
  const [seedSuccessMsg, setSeedSuccessMsg] = useState<string | null>(null);
  const [isSeedModalOpen, setIsSeedModalOpen] = useState(false);
  const [seedMode, setSeedMode] = useState<'WEB' | 'PDF'>('WEB');
  const [seedWebPayload, setSeedWebPayload] = useState('');
  const [seedPdfFile, setSeedPdfFile] = useState<File | null>(null);
  const [seedError, setSeedError] = useState<string | null>(null);

  useEffect(() => {
    sessionStorage.setItem('catalog_transfer_type', transferType);
  }, [transferType]);

  useEffect(() => {
    sessionStorage.setItem('catalog_search_query', searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    sessionStorage.setItem('catalog_semester_filter', semesterFilter);
  }, [semesterFilter]);

  useEffect(() => {
    sessionStorage.setItem('catalog_type_filter', typeFilter);
  }, [typeFilter]);

  const { data: academicYears = [] } = useQuery({
    queryKey: ['erciyes-academic-years'],
    queryFn: () => exemptionApi.getAcademicYears(),
  });

  const { data: maxAcademicYear } = useQuery({
    queryKey: ['academic-year-active'],
    queryFn: () => exemptionApi.getMaxAcademicYear(),
  });

  const effectiveAcademicYear = selectedYear || maxAcademicYear || academicYears[0] || '';

  const {
    data: courses = [],
    isLoading,
  } = useQuery({
    queryKey: [
      'erciyes-courses-catalog',
      transferType,
      effectiveAcademicYear,
      transferType === 'PREVIOUS_EDUCATION' ? isGraduated : null,
      transferType === 'PREVIOUS_EDUCATION' ? isAssociated : null,
    ],
    queryFn: () =>
      exemptionApi.getErciyesCourses({
        transferType,
        academicYear: effectiveAcademicYear || undefined,
        ...(transferType === 'PREVIOUS_EDUCATION'
          ? { isGraduated, isAssociated }
          : {}),
      }),
  });

  const seedWebMutation = useMutation({
    mutationFn: (payload: string) => exemptionApi.seedCoursesFromWeb(payload),
    onSuccess: () => {
      setSeedSuccessMsg('Katalog web kaynağından güncellendi.');
      setIsSeedModalOpen(false);
      setSeedWebPayload('');
      setSeedError(null);
      queryClient.invalidateQueries({ queryKey: ['erciyes-courses-catalog'] });
      queryClient.invalidateQueries({ queryKey: ['erciyes-academic-years'] });
      queryClient.invalidateQueries({ queryKey: ['academic-year-active'] });
      setTimeout(() => setSeedSuccessMsg(null), 4000);
    },
    onError: (err: unknown) => {
      setSeedError((err as Error).message || 'Web kataloğu güncellenirken hata oluştu.');
    },
  });

  const seedPdfMutation = useMutation({
    mutationFn: (file: File) => exemptionApi.seedCoursesFromPdf(file),
    onSuccess: () => {
      setSeedSuccessMsg('Katalog PDF belgesinden güncellendi.');
      setIsSeedModalOpen(false);
      setSeedPdfFile(null);
      setSeedError(null);
      queryClient.invalidateQueries({ queryKey: ['erciyes-courses-catalog'] });
      queryClient.invalidateQueries({ queryKey: ['erciyes-academic-years'] });
      queryClient.invalidateQueries({ queryKey: ['academic-year-active'] });
      setTimeout(() => setSeedSuccessMsg(null), 4000);
    },
    onError: (err: unknown) => {
      setSeedError((err as Error).message || 'PDF kataloğu yüklenirken hata oluştu.');
    },
  });

  const handleSeedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSeedError(null);
    if (seedMode === 'WEB') {
      if (!seedWebPayload.trim()) {
        setSeedError('Web seeder için geçerli bir değer/URL giriniz.');
        return;
      }
      seedWebMutation.mutate(seedWebPayload.trim());
    } else {
      if (!seedPdfFile) {
        setSeedError('Müfredat PDF dosyasını seçiniz.');
        return;
      }
      seedPdfMutation.mutate(seedPdfFile);
    }
  };

  const filteredCourses = courses.filter((c) => {
    const matchesSearch =
      c.courseName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.courseCode.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSemester =
      semesterFilter === 'ALL' || 
      (c.semesterName ? c.semesterName.toLowerCase().includes(semesterFilter.toLowerCase()) : true);
    const matchesType = typeFilter === 'ALL' || c.courseType === typeFilter;
    return matchesSearch && matchesSemester && matchesType;
  });

  const getCourseTypeTag = (type: CourseType) => {
    switch (type) {
      case 'COMMON_MANDATORY':
        return <Tag tone="brand">Ortak Zorunlu</Tag>;
      case 'MANDATORY':
        return <Tag>Zorunlu</Tag>;
      case 'ELECTIVE':
        return <Tag tone="wait">Seçmeli</Tag>;
      default:
        return null;
    }
  };

  const isSeeding = seedWebMutation.isPending || seedPdfMutation.isPending;

  return (
    <div className="w-full space-y-8">
      <PageHeader
        title="Ders kataloğu"
        description={
          <span className="tabular-nums">
            {effectiveAcademicYear && `${effectiveAcademicYear} müfredatı, `}
            {filteredCourses.length} ders
          </span>
        }
        actions={
          isAdmin && (
            <Button
              variant="outline"
              icon={<Database className="h-5 w-5" />}
              onClick={() => {
                setSeedError(null);
                setIsSeedModalOpen(true);
              }}
            >
              Katalog Güncelle
            </Button>
          )
        }
      />

      {isAdmin && seedSuccessMsg && <Notice tone="ok">{seedSuccessMsg}</Notice>}

      {/* Süzgeçler */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented
            label="Geçiş türü"
            value={transferType}
            onChange={setTransferType}
            options={[
              { value: 'LATERAL_TRANSFER', label: 'Yatay Geçiş' },
              { value: 'VERTICAL_TRANSFER', label: 'Dikey Geçiş (DGS)' },
              { value: 'PREVIOUS_EDUCATION', label: 'Önceki Öğrenim' },
            ]}
          />
          {academicYears.length > 0 && (
            <label className="flex items-center gap-3">
              <span className="flex-shrink-0 text-muted">Müfredat</span>
              <select
                value={effectiveAcademicYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="input w-40 tabular-nums"
              >
                {academicYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {transferType === 'PREVIOUS_EDUCATION' && (
          <div className="flex flex-wrap gap-x-8 gap-y-2 rounded-2xl bg-panel px-5 py-4">
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={isGraduated}
                onChange={(e) => setIsGraduated(e.target.checked)}
                className="h-5 w-5 accent-primary"
              />
              Mezun (yalnızca ortak zorunlu)
            </label>
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={isAssociated}
                onChange={(e) => setIsAssociated(e.target.checked)}
                className="h-5 w-5 accent-primary"
              />
              Ön lisans (ilk 4 yarıyıl)
            </label>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-12">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Ders adı veya kodu ara..."
            className="col-span-2 sm:col-span-6"
          />
          <select
            value={semesterFilter}
            onChange={(e) => setSemesterFilter(e.target.value)}
            aria-label="Yarıyıla göre süz"
            className="input sm:col-span-3"
          >
            <option value="ALL">Tüm Yarıyıllar</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={s.toString()}>
                {s}. Yarıyıl
              </option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Ders türüne göre süz"
            className="input sm:col-span-3"
          >
            <option value="ALL">Tüm Ders Türleri</option>
            <option value="MANDATORY">Zorunlu</option>
            <option value="COMMON_MANDATORY">Ortak Zorunlu</option>
            <option value="ELECTIVE">Seçmeli</option>
          </select>
        </div>
      </div>

      {/* Dersler */}
      {isLoading ? (
        <LoadingBlock label="Ders kataloğu yükleniyor..." />
      ) : filteredCourses.length === 0 ? (
        <EmptyState>Kriterlere uygun ders bulunamadı.</EmptyState>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Kod</th>
              <th className="w-full">Ders adı</th>
              <th>Yarıyıl</th>
              <th className="text-right">AKTS</th>
              <th>Tür</th>
            </tr>
          </thead>
          <tbody>
            {filteredCourses.map((c) => (
              <tr key={c.courseCode}>
                <td className="cell-title">
                  <Code>{c.courseCode}</Code>
                </td>
                <td className="cell-title font-display text-lg font-semibold leading-snug">
                  {c.courseName}
                </td>
                <td data-label="Yarıyıl" className="text-muted sm:whitespace-nowrap">
                  {c.semesterName || '-'}
                </td>
                <td
                  data-label="AKTS"
                  className="text-right font-display text-xl font-bold tabular-nums"
                >
                  {c.ects}
                </td>
                <td data-label="Tür">{getCourseTypeTag(c.courseType)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Katalog güncelleme penceresi (yalnızca ADMIN) */}
      {isAdmin && isSeedModalOpen && (
        <Modal title="Katalog güncelle" onClose={() => setIsSeedModalOpen(false)}>
          <form onSubmit={handleSeedSubmit} className="space-y-5">
            <Segmented
              label="Kaynak"
              fill
              value={seedMode}
              onChange={(mode) => {
                setSeedMode(mode);
                setSeedError(null);
              }}
              options={[
                { value: 'WEB', label: 'Web', icon: <Globe className="h-4 w-4" /> },
                { value: 'PDF', label: 'PDF', icon: <UploadCloud className="h-4 w-4" /> },
              ]}
            />

            {seedError && <Notice tone="bad">{seedError}</Notice>}

            {seedMode === 'WEB' ? (
              <Field label="Kaynak URL / parametre *" htmlFor="catalog-seed-url">
                <input
                  id="catalog-seed-url"
                  type="text"
                  value={seedWebPayload}
                  onChange={(e) => setSeedWebPayload(e.target.value)}
                  placeholder="https://..."
                  className="input"
                />
              </Field>
            ) : (
              <Field label="Müfredat PDF *" htmlFor="catalog-seed-pdf">
                <PdfPicker id="catalog-seed-pdf" file={seedPdfFile} onSelect={setSeedPdfFile} />
              </Field>
            )}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="quiet" onClick={() => setIsSeedModalOpen(false)}>
                İptal
              </Button>
              <Button type="submit" disabled={isSeeding} busy={isSeeding}>
                {isSeeding ? 'Güncelleniyor...' : 'Güncelle'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
