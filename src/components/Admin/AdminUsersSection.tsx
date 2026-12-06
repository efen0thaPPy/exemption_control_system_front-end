import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  UserPlus,
  Search,
  RefreshCw,
  Shield,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  AlertTriangle,
  X,
  Eye,
  EyeOff,
  UserCheck,
  UserX,
} from 'lucide-react';
import { exemptionApi } from '../../api/exemptionApi';
import { ApiError } from '../../api/apiClient';
import { useAuth } from '../../context/AuthContext';
import { AccessDeniedView } from '../Auth/AccessDeniedView';
import type { CreateUserRequestDto, StaffRole, UserResponseDto } from '../../types';
import { getRoleLabel } from '../../types';

export const AdminUsersSection: React.FC = () => {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | StaffRole>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ENABLED' | 'DISABLED'>('ALL');

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newRole, setNewRole] = useState<StaffRole>('COMMITTEE');
  const [createError, setCreateError] = useState<string | null>(null);

  const [confirmDisableUser, setConfirmDisableUser] = useState<UserResponseDto | null>(null);
  const [togglingUserId, setTogglingUserId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    message: string;
    type: 'success' | 'error';
  } | null>(null);

  const showFeedback = (message: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ message, type });
    setTimeout(() => setFeedback(null), 4500);
  };

  const {
    data: users = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => exemptionApi.getAdminUsers(),
  });

  const createUserMutation = useMutation({
    mutationFn: (dto: CreateUserRequestDto) => exemptionApi.createAdminUser(dto),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setIsCreateModalOpen(false);
      resetCreateForm();
      showFeedback(`Kullanıcı oluşturuldu: ${created.fullName} (@${created.username})`);
    },
    onError: (err: unknown) => {
      setCreateError(
        err instanceof Error ? err.message : 'Kullanıcı oluşturulurken bir hata oluştu.'
      );
    },
  });

  const toggleEnabledMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: number; enabled: boolean }) =>
      exemptionApi.setAdminUserEnabled(id, enabled),
    onMutate: ({ id }) => {
      setTogglingUserId(id);
    },
    onSettled: () => {
      setTogglingUserId(null);
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<UserResponseDto[]>(['admin-users'], (old) =>
        old ? old.map((u) => (u.id === updated.id ? updated : u)) : old
      );
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setConfirmDisableUser(null);
      showFeedback(
        updated.enabled
          ? `${updated.fullName} hesabı aktifleştirildi.`
          : `${updated.fullName} hesabı devre dışı bırakıldı.`
      );
    },
    onError: (err: unknown) => {
      setConfirmDisableUser(null);
      showFeedback(
        err instanceof Error ? err.message : 'Kullanıcı durumu güncellenemedi.',
        'error'
      );
    },
  });

  const resetCreateForm = () => {
    setNewUsername('');
    setNewFullName('');
    setNewPassword('');
    setShowNewPassword(false);
    setNewRole('COMMITTEE');
    setCreateError(null);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    const trimmedUsername = newUsername.trim();
    const trimmedFullName = newFullName.trim();

    if (!trimmedUsername || !trimmedFullName) {
      setCreateError('Kullanıcı adı ve ad soyad alanları zorunludur.');
      return;
    }

    if (newPassword.length < 8) {
      setCreateError('Şifre en az 8 karakter olmalıdır.');
      return;
    }

    createUserMutation.mutate({
      username: trimmedUsername,
      fullName: trimmedFullName,
      password: newPassword,
      role: newRole,
    });
  };

  if (isError && error instanceof ApiError && error.status === 403) {
    return <AccessDeniedView message={error.message} />;
  }

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.username.toLowerCase().includes(q) ||
      u.fullName.toLowerCase().includes(q) ||
      String(u.id).includes(q);
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ENABLED' ? u.enabled : !u.enabled);
    return matchesSearch && matchesRole && matchesStatus;
  });

  const totalCount = users.length;
  const activeCount = users.filter((u) => u.enabled).length;
  const disabledCount = users.filter((u) => !u.enabled).length;
  const adminCount = users.filter((u) => u.role === 'ADMIN').length;

  return (
    <div className="space-y-4 w-full">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Personel Hesapları
          </h2>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 tabular-nums">
            {filteredUsers.length} / {totalCount}
          </span>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {feedback && (
            <span
              className={`text-xs sm:text-sm font-semibold px-3 py-1.5 rounded-lg border ${
                feedback.type === 'error'
                  ? 'bg-rose-50 text-rose-800 dark:bg-rose-950/70 dark:text-rose-200 border-rose-200 dark:border-rose-800'
                  : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
              }`}
            >
              {feedback.message}
            </span>
          )}

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-9 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 rounded-lg border border-slate-200 dark:border-slate-800 transition-colors shadow-sm disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 text-slate-500 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>

          <button
            type="button"
            onClick={() => {
              resetCreateForm();
              setIsCreateModalOpen(true);
            }}
            className="h-9 inline-flex items-center gap-2 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 px-4 rounded-lg transition-colors shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            <span>Yeni Kullanıcı Ekle</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Toplam Personel
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
              {totalCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Aktif
            </p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
              {activeCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              Devre Dışı
            </p>
            <p className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-0.5 tabular-nums">
              {disabledCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <XCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Yönetici
            </p>
            <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-0.5 tabular-nums">
              {adminCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-xl p-3.5 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Kullanıcı adı veya ad soyad ara..."
              className="w-full h-10 pl-10 pr-4 border border-slate-300 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg self-start md:self-auto">
            {(['ALL', 'ADMIN', 'COMMITTEE'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`h-8 px-3 rounded-md text-xs sm:text-sm font-semibold transition-colors ${
                  roleFilter === r
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {r === 'ALL' ? 'Tüm Roller' : getRoleLabel(r)}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ALL' | 'ENABLED' | 'DISABLED')
            }
            className="h-10 px-3 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Tüm Durumlar</option>
            <option value="ENABLED">Aktif Hesaplar</option>
            <option value="DISABLED">Devre Dışı Hesaplar</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {isError ? (
          <div className="py-12 px-4 text-center space-y-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
              {(error as Error)?.message || 'Kullanıcı listesi yüklenemedi.'}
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
            Kullanıcılar yükleniyor...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-12 text-center text-slate-400 dark:text-slate-500 text-sm font-medium">
            Kriterlere uygun kullanıcı bulunamadı.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 text-xs uppercase font-semibold tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Ad Soyad</th>
                  <th className="px-4 py-3">Kullanıcı Adı</th>
                  <th className="px-4 py-3">Rol</th>
                  <th className="px-4 py-3">Durum</th>
                  <th className="px-4 py-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((u) => {
                  const isSelf =
                    currentUser != null &&
                    (u.id === currentUser.id || u.username === currentUser.username);
                  const isToggling = togglingUserId === u.id;

                  return (
                    <tr
                      key={u.id}
                      className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors ${
                        !u.enabled ? 'opacity-75' : ''
                      }`}
                    >
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        #{u.id}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-white">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span>{u.fullName}</span>
                          {isSelf && (
                            <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/80 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
                              Siz
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-mono text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                          {u.username}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {u.role === 'ADMIN' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                            <Shield className="w-3.5 h-3.5" />
                            <span>Yönetici</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Komisyon</span>
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {u.enabled ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>Aktif</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            <span>Devre Dışı</span>
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {u.enabled ? (
                          <button
                            type="button"
                            disabled={isSelf || isToggling}
                            title={
                              isSelf
                                ? 'Kendi hesabınızı devre dışı bırakamazsınız'
                                : 'Hesabı devre dışı bırak'
                            }
                            onClick={() => setConfirmDisableUser(u)}
                            className="h-8 inline-flex items-center gap-1.5 text-xs font-semibold px-3 rounded-lg text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-950/80 border border-rose-200 dark:border-rose-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            <span>{isToggling ? 'Güncelleniyor...' : 'Devre Dışı Bırak'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isToggling}
                            onClick={() =>
                              toggleEnabledMutation.mutate({ id: u.id, enabled: true })
                            }
                            className="h-8 inline-flex items-center gap-1.5 text-xs font-semibold px-3 rounded-lg text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>{isToggling ? 'Güncelleniyor...' : 'Aktifleştir'}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Staff User Modal */}
      {isCreateModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setIsCreateModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 max-w-md w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Yeni Personel Oluştur
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4">
              {createError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-sm flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                  <span>{createError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Ad Soyad *
                </label>
                <input
                  type="text"
                  required
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="Örn: Dr. Ahmet Yılmaz"
                  className="w-full h-10 px-3 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Kullanıcı Adı *
                </label>
                <input
                  type="text"
                  required
                  autoComplete="off"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="Örn: ahmet.yilmaz"
                  className="w-full h-10 px-3 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Şifre *
                  </label>
                  <span
                    className={`text-xs font-medium tabular-nums ${
                      newPassword.length === 0
                        ? 'text-slate-400'
                        : newPassword.length >= 8
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    En az 8 karakter ({newPassword.length}/8)
                  </span>
                </div>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="En az 8 karakterli şifre"
                    className="w-full h-10 pl-3 pr-10 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((p) => !p)}
                    aria-label={showNewPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Rol *
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setNewRole('COMMITTEE')}
                    className={`h-11 px-3 rounded-lg text-sm font-semibold border transition-all flex items-center justify-center gap-2 ${
                      newRole === 'COMMITTEE'
                        ? 'border-brand-600 bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 ring-1 ring-brand-600/20'
                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Komisyon</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewRole('ADMIN')}
                    className={`h-11 px-3 rounded-lg text-sm font-semibold border transition-all flex items-center justify-center gap-2 ${
                      newRole === 'ADMIN'
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 ring-1 ring-indigo-600/20'
                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Shield className="w-4 h-4" />
                    <span>Yönetici</span>
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="h-9 px-4 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={createUserMutation.isPending}
                  className="h-9 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-4 rounded-lg text-sm shadow-sm disabled:opacity-50"
                >
                  {createUserMutation.isPending ? 'Oluşturuluyor...' : 'Kullanıcı Oluştur'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Disable User Modal */}
      {confirmDisableUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setConfirmDisableUser(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
                <UserX className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Hesabı Devre Dışı Bırak
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  <strong>{confirmDisableUser.fullName}</strong>{' '}
                  (<span className="font-mono">{confirmDisableUser.username}</span>) hesabını devre dışı bırakmak istediğinize emin misiniz? Bu kullanıcı sisteme giriş yapamayacak ve aktif oturumu geçersiz sayılacaktır.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmDisableUser(null)}
                disabled={toggleEnabledMutation.isPending}
                className="h-9 px-4 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                İptal
              </button>
              <button
                type="button"
                disabled={toggleEnabledMutation.isPending}
                onClick={() =>
                  toggleEnabledMutation.mutate({
                    id: confirmDisableUser.id,
                    enabled: false,
                  })
                }
                className="h-9 bg-rose-600 hover:bg-rose-700 text-white font-semibold px-4 rounded-lg text-sm shadow-sm disabled:opacity-50"
              >
                {toggleEnabledMutation.isPending ? 'İşleniyor...' : 'Devre Dışı Bırak'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
