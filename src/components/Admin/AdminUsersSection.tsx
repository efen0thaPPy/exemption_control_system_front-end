import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, RefreshCw, UserPlus } from 'lucide-react';
import { exemptionApi } from '../../api/exemptionApi';
import { ApiError } from '../../api/apiClient';
import { useAuth } from '../../context/AuthContext';
import { AccessDeniedView } from '../Auth/AccessDeniedView';
import type { CreateUserRequestDto, StaffRole, UserResponseDto } from '../../types';
import { getRoleLabel } from '../../types';
import { Button } from '../ui/Button';
import { Field, SearchInput } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { Notice } from '../ui/Notice';
import { EmptyState, Figures } from '../ui/Page';
import { Segmented } from '../ui/Segmented';
import { LoadingBlock } from '../ui/Spinner';
import { Tag } from '../ui/Tag';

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
    <div className="w-full space-y-6">
      {feedback && (
        <Notice tone={feedback.type === 'error' ? 'bad' : 'ok'}>{feedback.message}</Notice>
      )}

      <Figures
        items={[
          { label: 'toplam personel', value: totalCount },
          { label: 'aktif', value: activeCount, tone: 'ok' },
          { label: 'devre dışı', value: disabledCount, tone: 'bad' },
          { label: 'yönetici', value: adminCount },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <h2 className="text-2xl">
          Personel hesapları{' '}
          <span className="font-sans text-base font-normal tracking-normal text-muted tabular-nums">
            {filteredUsers.length} / {totalCount}
          </span>
        </h2>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
            icon={<RefreshCw className={`h-5 w-5 ${isFetching ? 'animate-spin' : ''}`} />}
          >
            Yenile
          </Button>
          <Button
            type="button"
            icon={<UserPlus className="h-5 w-5" />}
            onClick={() => {
              resetCreateForm();
              setIsCreateModalOpen(true);
            }}
          >
            Yeni Kullanıcı Ekle
          </Button>
        </div>
      </div>

      {/* Süzgeçler */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Kullanıcı adı veya ad soyad ara..."
          className="flex-1"
        />
        <Segmented
          label="Role göre süz"
          value={roleFilter}
          onChange={setRoleFilter}
          options={(['ALL', 'ADMIN', 'COMMITTEE'] as const).map((r) => ({
            value: r,
            label: r === 'ALL' ? 'Tüm Roller' : getRoleLabel(r),
          }))}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ENABLED' | 'DISABLED')}
          aria-label="Duruma göre süz"
          className="input md:w-52"
        >
          <option value="ALL">Tüm Durumlar</option>
          <option value="ENABLED">Aktif Hesaplar</option>
          <option value="DISABLED">Devre Dışı Hesaplar</option>
        </select>
      </div>

      {/* Hesaplar */}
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
            {(error as Error)?.message || 'Kullanıcı listesi yüklenemedi.'}
          </p>
        </EmptyState>
      ) : isLoading ? (
        <LoadingBlock label="Kullanıcılar yükleniyor..." />
      ) : filteredUsers.length === 0 ? (
        <EmptyState>Kriterlere uygun kullanıcı bulunamadı.</EmptyState>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Ad soyad</th>
              <th>Kullanıcı adı</th>
              <th>Rol</th>
              <th>Durum</th>
              <th className="text-right">İşlem</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((u) => {
              const isSelf =
                currentUser != null &&
                (u.id === currentUser.id || u.username === currentUser.username);
              const isToggling = togglingUserId === u.id;

              return (
                <tr key={u.id}>
                  <td className="cell-title">
                    <div>
                      <p className="font-display text-lg font-semibold leading-snug">
                        {u.fullName}
                        {isSelf && <span className="font-sans text-base font-normal text-muted"> (siz)</span>}
                      </p>
                      <p className="text-sm text-muted tabular-nums">#{u.id}</p>
                    </div>
                  </td>
                  <td data-label="Kullanıcı adı" className="break-all">
                    {u.username}
                  </td>
                  <td data-label="Rol">
                    <Tag tone={u.role === 'ADMIN' ? 'brand' : 'neutral'}>{getRoleLabel(u.role)}</Tag>
                  </td>
                  <td data-label="Durum">
                    <Tag tone={u.enabled ? 'ok' : 'bad'}>{u.enabled ? 'Aktif' : 'Devre Dışı'}</Tag>
                  </td>
                  <td className="sm:text-right">
                    {u.enabled ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isSelf || isToggling}
                        busy={isToggling}
                        title={
                          isSelf
                            ? 'Kendi hesabınızı devre dışı bırakamazsınız'
                            : 'Hesabı devre dışı bırak'
                        }
                        onClick={() => setConfirmDisableUser(u)}
                      >
                        {isToggling ? 'Güncelleniyor...' : 'Devre Dışı Bırak'}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        disabled={isToggling}
                        busy={isToggling}
                        onClick={() => toggleEnabledMutation.mutate({ id: u.id, enabled: true })}
                      >
                        {isToggling ? 'Güncelleniyor...' : 'Aktifleştir'}
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {/* Yeni personel */}
      {isCreateModalOpen && (
        <Modal title="Yeni personel" closeOnBackdrop onClose={() => setIsCreateModalOpen(false)}>
          <form onSubmit={handleCreateSubmit} className="space-y-5">
            {createError && <Notice tone="bad">{createError}</Notice>}

            <Field label="Ad soyad *" htmlFor="new-user-name">
              <input
                id="new-user-name"
                type="text"
                required
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                placeholder="Örn: Dr. Ahmet Yılmaz"
                className="input"
              />
            </Field>

            <Field label="Kullanıcı adı *" htmlFor="new-user-username">
              <input
                id="new-user-username"
                type="text"
                required
                autoComplete="off"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="Örn: ahmet.yilmaz"
                className="input"
              />
            </Field>

            <Field
              label="Şifre *"
              htmlFor="new-user-password"
              hint={
                <span
                  className={
                    newPassword.length === 0
                      ? ''
                      : newPassword.length >= 8
                      ? 'text-ok'
                      : 'text-wait'
                  }
                >
                  En az 8 karakter ({newPassword.length}/8)
                </span>
              }
            >
              <div className="relative">
                <input
                  id="new-user-password"
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((p) => !p)}
                  aria-label={showNewPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                  className="absolute right-0.5 top-0.5 inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:text-ink"
                >
                  {showNewPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </Field>

            <div className="space-y-1.5">
              <p className="text-sm font-medium">Rol *</p>
              <Segmented
                label="Rol"
                fill
                value={newRole}
                onChange={setNewRole}
                options={[
                  { value: 'COMMITTEE', label: 'Komisyon' },
                  { value: 'ADMIN', label: 'Yönetici' },
                ]}
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="quiet" onClick={() => setIsCreateModalOpen(false)}>
                İptal
              </Button>
              <Button
                type="submit"
                disabled={createUserMutation.isPending}
                busy={createUserMutation.isPending}
              >
                {createUserMutation.isPending ? 'Oluşturuluyor...' : 'Kullanıcı Oluştur'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Devre dışı bırakma onayı */}
      {confirmDisableUser && (
        <Modal
          title="Hesap devre dışı bırakılsın mı?"
          closeOnBackdrop
          onClose={() => setConfirmDisableUser(null)}
          footer={
            <>
              <Button
                type="button"
                variant="quiet"
                onClick={() => setConfirmDisableUser(null)}
                disabled={toggleEnabledMutation.isPending}
              >
                İptal
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={toggleEnabledMutation.isPending}
                busy={toggleEnabledMutation.isPending}
                onClick={() =>
                  toggleEnabledMutation.mutate({
                    id: confirmDisableUser.id,
                    enabled: false,
                  })
                }
              >
                {toggleEnabledMutation.isPending ? 'İşleniyor...' : 'Devre Dışı Bırak'}
              </Button>
            </>
          }
        >
          <p>
            <strong className="font-semibold">{confirmDisableUser.fullName}</strong> (
            {confirmDisableUser.username}) sisteme giriş yapamayacak ve aktif oturumu geçersiz
            sayılacaktır.
          </p>
        </Modal>
      )}
    </div>
  );
};
