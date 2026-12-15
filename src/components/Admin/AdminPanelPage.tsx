import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AdminUsersSection } from './AdminUsersSection';
import { AdminSystemToolsSection } from './AdminSystemToolsSection';
import { PageHeader } from '../ui/Page';
import { Segmented } from '../ui/Segmented';

export const AdminPanelPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const isSystemTab = location.pathname.startsWith('/admin/sistem');

  return (
    <div className="w-full space-y-8">
      <PageHeader
        title="Yönetim"
        description="Personel hesapları, müfredat güncelleme ve vektör veritabanı"
        actions={
          <Segmented
            label="Yönetim bölümü"
            value={isSystemTab ? '/admin/sistem' : '/admin/kullanicilar'}
            onChange={(path) => navigate(path)}
            options={[
              { value: '/admin/kullanicilar', label: 'Personel Yönetimi' },
              { value: '/admin/sistem', label: 'Müfredat & Vektör' },
            ]}
          />
        }
      />

      {isSystemTab ? <AdminSystemToolsSection /> : <AdminUsersSection />}
    </div>
  );
};
