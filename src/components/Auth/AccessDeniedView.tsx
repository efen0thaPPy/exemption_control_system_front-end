import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getRoleLabel } from '../../types';
import { Button } from '../ui/Button';

interface AccessDeniedViewProps {
  title?: string;
  message?: string;
}

export const AccessDeniedView: React.FC<AccessDeniedViewProps> = ({
  title = 'Erişim Reddedildi',
  message = 'Bu sayfayı görüntüleme veya bu işlemi gerçekleştirme yetkiniz bulunmamaktadır.',
}) => {
  const navigate = useNavigate();
  const { user, isStaff } = useAuth();

  return (
    <div className="my-auto w-full max-w-2xl py-10">
      <p className="font-display text-8xl font-bold leading-none text-bad">403</p>
      <h1 className="mt-4 text-4xl leading-none">{title}</h1>
      <p className="mt-4 text-lg text-muted">{message}</p>
      {user && (
        <p className="mt-2 text-muted">
          Mevcut oturum: <strong className="font-semibold text-ink">{user.fullName}</strong> (
          {getRoleLabel(user.role)})
        </p>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        {isStaff && (
          <Button onClick={() => navigate('/komisyon')} icon={<ArrowLeft className="h-5 w-5" />}>
            Komisyon Paneline Dön
          </Button>
        )}
        <Button variant="outline" onClick={() => navigate('/')}>
          Ana Sayfa
        </Button>
      </div>
    </div>
  );
};
