import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  Search, 
  ArrowRight, 
  Clock, 
  CheckCircle2, 
  RefreshCw, 
  FileText,
  Building2,
  Filter,
  AlertCircle
} from 'lucide-react';
import { exemptionApi } from '../../api/exemptionApi';
import { ApiError } from '../../api/apiClient';
import { AccessDeniedView } from '../Auth/AccessDeniedView';
import type { ApplicationStatus, TransferType } from '../../types';
import { getTransferTypeLabel } from '../../types';

export const CommitteeApplicationsListPage: React.FC = () => {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'ALL'>(() => {
    return (sessionStorage.getItem('comm_list_status') as ApplicationStatus | 'ALL') || 'ALL';
  });
  const [transferFilter, setTransferFilter] = useState<'ALL' | TransferType>(() => {
    return (sessionStorage.getItem('comm_list_transfer') as 'ALL' | TransferType) || 'ALL';
  });
  const [searchQuery, setSearchQuery] = useState(() => {
    return sessionStorage.getItem('comm_list_search') || '';
  });

  useEffect(() => {
    sessionStorage.setItem('comm_list_status', statusFilter);
  }, [statusFilter]);

  useEffect(() => {
    sessionStorage.setItem('comm_list_transfer', transferFilter);
  }, [transferFilter]);

  useEffect(() => {
    sessionStorage.setItem('comm_list_search', searchQuery);
  }, [searchQuery]);

  const {
    data: applications = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['applications', statusFilter],
    queryFn: () =>
      exemptionApi.getApplications(statusFilter === 'ALL' ? undefined : statusFilter),
  });

  if (isError && error instanceof ApiError && error.status === 403) {
    return <AccessDeniedView message={error.message} />;
  }

  const filteredApps = applications.filter((app) => {
    const matchesSearch =
      app.trackingCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      `${app.firstName} ${app.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.university.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesTransfer =
      transferFilter === 'ALL' || app.transferType === transferFilter;

    return matchesSearch && matchesTransfer;
  });

  const totalCount = applications.length;
  const pendingCount = applications.filter((a) => a.applicationStatus === 'PENDING').length;
  const concludedCount = applications.filter((a) => a.applicationStatus === 'CONCLUDED').length;

  return (
    <div className="space-y-4 w-full">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            İntibak Başvuruları
          </h1>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 tabular-nums">
            {filteredApps.length} / {totalCount}
          </span>
        </div>

        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="self-start sm:self-auto h-9 inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 rounded-lg border border-slate-200 dark:border-slate-800 transition-colors shadow-sm disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 text-slate-500 ${isFetching ? 'animate-spin' : ''}`} />
          <span>Yenile</span>
        </button>
      </div>

      {/* Compact Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Toplam Başvuru
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
              {totalCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Bekleyen
            </p>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-0.5 tabular-nums">
              {pendingCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Sonuçlanan
            </p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
              {concludedCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-xl p-3.5 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="İsim, takip kodu veya üniversite ara..."
              className="w-full h-10 pl-10 pr-4 border border-slate-300 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg self-start md:self-auto">
            {(['ALL', 'PENDING', 'CONCLUDED'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`h-8 px-3 rounded-md text-xs sm:text-sm font-semibold transition-colors ${
                  statusFilter === status
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {status === 'ALL' ? 'Tümü' : status === 'PENDING' ? 'Bekleyen' : 'Sonuçlanan'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 hidden sm:block" />
            <select
              value={transferFilter}
              onChange={(e) => setTransferFilter(e.target.value as 'ALL' | TransferType)}
              className="h-10 px-3 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 w-full md:w-auto"
            >
              <option value="ALL">Tüm Geçiş Türleri</option>
              <option value="LATERAL_TRANSFER">Yatay Geçiş</option>
              <option value="VERTICAL_TRANSFER">Dikey Geçiş (DGS)</option>
              <option value="PREVIOUS_EDUCATION">Önceki Öğrenim</option>
            </select>
          </div>
        </div>
      </div>

      {/* Applications Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {isError ? (
          <div className="py-12 px-4 text-center space-y-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
              {(error as Error)?.message || 'Başvurular yüklenirken bir hata oluştu.'}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="h-9 inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-4 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Tekrar Dene</span>
            </button>
          </div>
        ) : isLoading ? (
          <div className="py-12 text-center text-slate-400 dark:text-slate-500 text-sm font-medium">
            Başvurular yükleniyor...
          </div>
        ) : filteredApps.length === 0 ? (
          <div className="py-12 text-center text-slate-400 dark:text-slate-500 text-sm font-medium">
            Kriterlere uygun başvuru bulunamadı.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 text-xs uppercase font-semibold tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Takip Kodu</th>
                  <th className="px-4 py-3">Öğrenci</th>
                  <th className="px-4 py-3">Önceki Üniversite</th>
                  <th className="px-4 py-3">Geçiş Türü</th>
                  <th className="px-4 py-3">Durum</th>
                  <th className="px-4 py-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredApps.map((app) => (
                  <tr
                    key={app.trackingCode}
                    onClick={() => navigate(`/komisyon/${app.trackingCode}`)}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-mono text-sm font-semibold text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/60 px-2.5 py-1 rounded-md border border-brand-200/80 dark:border-brand-800/70">
                        {app.trackingCode}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-white text-base">
                      {app.firstName} {app.lastName}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-slate-400 flex-shrink-0" />
                        <span className="truncate max-w-xs">{app.university}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {getTransferTypeLabel(app.transferType)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-semibold ${
                          app.applicationStatus === 'CONCLUDED'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                        }`}
                      >
                        {app.applicationStatus === 'CONCLUDED' ? 'Sonuçlandı' : 'Beklemede'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/komisyon/${app.trackingCode}`);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 px-3.5 py-1.5 rounded-lg transition-colors shadow-sm"
                      >
                        <span>İncele</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
