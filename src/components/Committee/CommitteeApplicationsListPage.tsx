import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { exemptionApi } from '../../api/exemptionApi';
import { ApiError } from '../../api/apiClient';
import { AccessDeniedView } from '../Auth/AccessDeniedView';
import type { ApplicationStatus, TransferType } from '../../types';
import { getTransferTypeLabel } from '../../types';
import { Button } from '../ui/Button';
import { SearchInput } from '../ui/Field';
import { EmptyState, Figures, PageHeader } from '../ui/Page';
import { Segmented } from '../ui/Segmented';
import { LoadingBlock } from '../ui/Spinner';
import { ApplicationTag } from '../ui/StatusTag';
import { Code } from '../ui/Tag';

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
    <div className="w-full space-y-8">
      <PageHeader
        title="İntibak başvuruları"
        actions={
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
            icon={<RefreshCw className={`h-5 w-5 ${isFetching ? 'animate-spin' : ''}`} />}
          >
            Yenile
          </Button>
        }
      />

      <Figures
        items={[
          { label: 'toplam başvuru', value: totalCount },
          { label: 'bekleyen', value: pendingCount, tone: 'wait' },
          { label: 'sonuçlanan', value: concludedCount, tone: 'ok' },
        ]}
      />

      {/* Süzgeçler */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="İsim, takip kodu veya üniversite ara..."
          className="flex-1"
        />
        <Segmented
          label="Duruma göre süz"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'ALL', label: 'Tümü' },
            { value: 'PENDING', label: 'Bekleyen' },
            { value: 'CONCLUDED', label: 'Sonuçlanan' },
          ]}
        />
        <select
          value={transferFilter}
          onChange={(e) => setTransferFilter(e.target.value as 'ALL' | TransferType)}
          aria-label="Geçiş türüne göre süz"
          className="input lg:w-56"
        >
          <option value="ALL">Tüm Geçiş Türleri</option>
          <option value="LATERAL_TRANSFER">Yatay Geçiş</option>
          <option value="VERTICAL_TRANSFER">Dikey Geçiş (DGS)</option>
          <option value="PREVIOUS_EDUCATION">Önceki Öğrenim</option>
        </select>
      </div>

      {/* Başvurular */}
      {isError ? (
        <EmptyState
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => refetch()}
              icon={<RefreshCw className="h-5 w-5" />}
            >
              Tekrar Dene
            </Button>
          }
        >
          <p className="font-medium text-bad">
            {(error as Error)?.message || 'Başvurular yüklenirken bir hata oluştu.'}
          </p>
        </EmptyState>
      ) : isLoading ? (
        <LoadingBlock label="Başvurular yükleniyor..." />
      ) : filteredApps.length === 0 ? (
        <EmptyState>Kriterlere uygun başvuru bulunamadı.</EmptyState>
      ) : (
        <div className="space-y-3">
          <p className="text-muted tabular-nums">
            {filteredApps.length} / {totalCount} başvuru gösteriliyor
          </p>
          <table className="data-table">
            <thead>
              <tr>
                <th>Öğrenci</th>
                <th>Takip kodu</th>
                <th>Geçiş türü</th>
                <th>Durum</th>
                <th>
                  <span className="sr-only">İşlem</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredApps.map((app) => (
                <tr
                  key={app.trackingCode}
                  onClick={() => navigate(`/komisyon/${app.trackingCode}`)}
                  className="group cursor-pointer"
                >
                  <td className="cell-title">
                    <div>
                      <p className="font-display text-lg font-semibold leading-snug underline-offset-4 group-hover:text-primary group-hover:underline">
                        {app.firstName} {app.lastName}
                      </p>
                      <p className="text-base text-muted">{app.university}</p>
                    </div>
                  </td>
                  <td data-label="Takip kodu">
                    <Code>{app.trackingCode}</Code>
                  </td>
                  <td data-label="Geçiş türü">{getTransferTypeLabel(app.transferType)}</td>
                  <td data-label="Durum">
                    <ApplicationTag status={app.applicationStatus} />
                  </td>
                  <td className="sm:text-right">
                    <Button
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/komisyon/${app.trackingCode}`);
                      }}
                    >
                      İncele
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
