import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldOff, ArrowLeft, Home } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getRoleLabel } from '../../types';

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
    <div className="max-w-lg w-full mx-auto my-10 bg-white dark:bg-slate-900 p-7 sm:p-8 rounded-2xl border border-rose-200 dark:border-rose-900/70 shadow-sm text-center space-y-5">
      <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/80 flex items-center justify-center mx-auto">
        <ShieldOff className="w-7 h-7" />
      </div>

      <div className="space-y-2">
        <span className="inline-block font-mono text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
          403 • Yetkisiz Erişim
        </span>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{title}</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
        {user && (
          <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
            Mevcut oturum: <strong className="text-slate-700 dark:text-slate-200">{user.fullName}</strong>{' '}
            ({getRoleLabel(user.role)})
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        {isStaff && (
          <button
            type="button"
            onClick={() => navigate('/komisyon')}
            className="h-10 inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-5 rounded-lg text-sm transition-colors shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Komisyon Paneline Dön</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="h-10 inline-flex items-center gap-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold px-5 rounded-lg text-sm transition-colors border border-slate-200 dark:border-slate-700"
        >
          <Home className="w-4 h-4" />
          <span>Ana Sayfa</span>
        </button>
      </div>
    </div>
  );
};
