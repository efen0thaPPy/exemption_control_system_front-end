import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Shield, Users, Database } from 'lucide-react';
import { AdminUsersSection } from './AdminUsersSection';
import { AdminSystemToolsSection } from './AdminSystemToolsSection';

export const AdminPanelPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const isSystemTab = location.pathname.startsWith('/admin/sistem');

  return (
    <div className="space-y-5 w-full">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm flex-shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                Yönetici Paneli
              </h1>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                ADMIN
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Personel hesapları, müfredat güncelleme ve vektör veritabanı yönetimi
            </p>
          </div>
        </div>

        {/* Section Switcher */}
        <div className="inline-flex items-center gap-1 bg-slate-200/70 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => navigate('/admin/kullanicilar')}
            className={`h-9 px-3.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
              !isSystemTab
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Personel Yönetimi</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/sistem')}
            className={`h-9 px-3.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
              isSystemTab
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Müfredat & Vektör</span>
          </button>
        </div>
      </div>

      {/* Active Section */}
      {isSystemTab ? <AdminSystemToolsSection /> : <AdminUsersSection />}
    </div>
  );
};
