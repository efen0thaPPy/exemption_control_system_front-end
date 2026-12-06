import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Search, 
  ArrowRightLeft,
  Database,
  CheckCircle2,
  BookOpenCheck,
  Calendar,
  X,
  UploadCloud,
  Globe,
  AlertTriangle
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { exemptionApi } from '../../api/exemptionApi';
import { useAuth } from '../../context/AuthContext';
import type { CourseType, TransferType } from '../../types';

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

  const getCourseTypeBadge = (type: CourseType) => {
    switch (type) {
      case 'COMMON_MANDATORY':
        return (
          <span className="bg-purple-50 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 text-xs font-semibold px-2.5 py-0.5 rounded-md">
            Ortak Zorunlu
          </span>
        );
      case 'MANDATORY':
        return (
          <span className="bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded-md">
            Zorunlu
          </span>
        );
      case 'ELECTIVE':
        return (
          <span className="bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-semibold px-2.5 py-0.5 rounded-md">
            Seçmeli
          </span>
        );
      default:
        return null;
    }
  };

  const isSeeding = seedWebMutation.isPending || seedPdfMutation.isPending;

  return (
    <div className="space-y-4 w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Ders Kataloğu
          </h1>
          {effectiveAcademicYear && (
            <span className="bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs sm:text-sm font-mono font-semibold px-2.5 py-0.5 rounded-md">
              {effectiveAcademicYear}
            </span>
          )}
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
            ({filteredCourses.length} ders)
          </span>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2.5 flex-wrap">
            {seedSuccessMsg && (
              <span className="text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{seedSuccessMsg}</span>
              </span>
            )}

            <button
              onClick={() => {
                setSeedError(null);
                setIsSeedModalOpen(true);
              }}
              className="h-9 inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 rounded-lg border border-slate-200 dark:border-slate-800 transition-colors shadow-sm"
            >
              <Database className="w-4 h-4 text-slate-500" />
              <span>Katalog Güncelle</span>
            </button>
          </div>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Transfer Type Selector */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg self-start flex-wrap">
            <button
              onClick={() => setTransferType('LATERAL_TRANSFER')}
              className={`h-8 flex items-center gap-1.5 px-3 rounded-md text-xs sm:text-sm font-semibold transition-colors ${
                transferType === 'LATERAL_TRANSFER'
                  ? 'bg-white dark:bg-slate-700 text-brand-700 dark:text-brand-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>Yatay Geçiş</span>
            </button>
            <button
              onClick={() => setTransferType('VERTICAL_TRANSFER')}
              className={`h-8 flex items-center gap-1.5 px-3 rounded-md text-xs sm:text-sm font-semibold transition-colors ${
                transferType === 'VERTICAL_TRANSFER'
                  ? 'bg-white dark:bg-slate-700 text-brand-700 dark:text-brand-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Dikey Geçiş (DGS)</span>
            </button>
            <button
              onClick={() => setTransferType('PREVIOUS_EDUCATION')}
              className={`h-8 flex items-center gap-1.5 px-3 rounded-md text-xs sm:text-sm font-semibold transition-colors ${
                transferType === 'PREVIOUS_EDUCATION'
                  ? 'bg-white dark:bg-slate-700 text-brand-700 dark:text-brand-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BookOpenCheck className="w-3.5 h-3.5" />
              <span>Önceki Öğrenim</span>
            </button>
          </div>

          {academicYears.length > 0 && (
            <div className="inline-flex items-center gap-2 bg-slate-50 dark:bg-slate-800 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 self-start lg:self-auto">
              <Calendar className="w-4 h-4 text-slate-500" />
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Müfredat:</span>
              <select
                value={effectiveAcademicYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="bg-transparent text-sm font-mono font-semibold text-slate-800 dark:text-slate-200 focus:outline-none"
              >
                {academicYears.map((yr) => (
                  <option key={yr} value={yr} className="bg-white dark:bg-slate-900">
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Conditional Toggles for PREVIOUS_EDUCATION */}
        {transferType === 'PREVIOUS_EDUCATION' && (
          <div className="flex flex-wrap items-center gap-4 px-3.5 py-2.5 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 text-sm">
            <label className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isGraduated}
                onChange={(e) => setIsGraduated(e.target.checked)}
                className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500"
              />
              <span>Mezun (Sadece Ortak Zorunlu)</span>
            </label>
            <label className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isAssociated}
                onChange={(e) => setIsAssociated(e.target.checked)}
                className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500"
              />
              <span>Ön Lisans (İlk 4 Yarıyıl)</span>
            </label>
          </div>
        )}

        {/* Search, Semester & Type */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Ders adı veya kodu ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-10 pr-4 border border-slate-300 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
            >
              <option value="ALL">Tüm Yarıyıllar</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s.toString()}>
                  {s}. Yarıyıl
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
            >
              <option value="ALL">Tüm Ders Türleri</option>
              <option value="MANDATORY">Zorunlu</option>
              <option value="COMMON_MANDATORY">Ortak Zorunlu</option>
              <option value="ELECTIVE">Seçmeli</option>
            </select>
          </div>
        </div>
      </div>

      {/* Courses Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-12 text-center text-slate-400 dark:text-slate-500 text-sm font-medium">
            Ders kataloğu yükleniyor...
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="py-12 text-center text-slate-400 dark:text-slate-500 text-sm font-medium">
            Kriterlere uygun ders bulunamadı.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 text-xs uppercase font-semibold tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Kod</th>
                  <th className="px-4 py-3">Ders Adı</th>
                  <th className="px-4 py-3">Yarıyıl</th>
                  <th className="px-4 py-3">AKTS</th>
                  <th className="px-4 py-3">Tür</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredCourses.map((c) => (
                  <tr
                    key={c.courseCode}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                        {c.courseCode}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white text-base">
                      {c.courseName}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {c.semesterName || '-'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                      {c.ects} AKTS
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{getCourseTypeBadge(c.courseType)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Seed Modal (ADMIN only) */}
      {isAdmin && isSeedModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Katalog Güncelle
              </h3>
              <button
                type="button"
                onClick={() => setIsSeedModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setSeedMode('WEB');
                  setSeedError(null);
                }}
                className={`h-8 px-3 rounded-md text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  seedMode === 'WEB'
                    ? 'bg-white dark:bg-slate-700 text-brand-700 dark:text-brand-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Globe className="w-4 h-4" />
                <span>Web</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSeedMode('PDF');
                  setSeedError(null);
                }}
                className={`h-8 px-3 rounded-md text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  seedMode === 'PDF'
                    ? 'bg-white dark:bg-slate-700 text-brand-700 dark:text-brand-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <UploadCloud className="w-4 h-4" />
                <span>PDF</span>
              </button>
            </div>

            {seedError && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{seedError}</span>
              </div>
            )}

            <form onSubmit={handleSeedSubmit} className="space-y-4">
              {seedMode === 'WEB' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kaynak URL / Parametre *
                  </label>
                  <input
                    type="text"
                    value={seedWebPayload}
                    onChange={(e) => setSeedWebPayload(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-10 px-3 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Müfredat PDF *
                  </label>
                  <label className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-5 text-center cursor-pointer block hover:border-brand-500 transition-colors">
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setSeedPdfFile(e.target.files[0]);
                        }
                      }}
                    />
                    <UploadCloud className="w-6 h-6 text-slate-400 mx-auto mb-1" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                      {seedPdfFile ? seedPdfFile.name : 'PDF seçmek için tıklayınız'}
                    </span>
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSeedModalOpen(false)}
                  className="h-9 px-4 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={isSeeding}
                  className="h-9 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-4 rounded-lg text-sm disabled:opacity-50"
                >
                  {isSeeding ? 'Güncelleniyor...' : 'Güncelle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
