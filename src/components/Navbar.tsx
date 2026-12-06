import React from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  GraduationCap,
  FileCheck2,
  Search,
  ShieldCheck,
  Shield,
  BookOpen,
  LogOut,
  LogIn,
  UserCheck,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel } from '../types';

interface NavbarProps {
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  isDarkMode,
  onToggleDarkMode,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, isAdmin, isStaff, isInitializing, logout } = useAuth();

  const isCurrent = (path: string) => {
    if (path === '/') return location.pathname === '/' || location.pathname === '/basvuru';
    return location.pathname.startsWith(path);
  };

  const navLinkClasses = (active: boolean) =>
    `flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
      active
        ? 'bg-brand-50 dark:bg-brand-950/80 text-brand-700 dark:text-brand-300 ring-1 ring-inset ring-brand-200 dark:ring-brand-800'
        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
    }`;

  return (
    <header className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800/90 sticky top-0 z-40 transition-colors duration-150">
      <div className="w-full max-w-[88rem] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo & System Title */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-3 text-left group flex-shrink-0"
          >
            <div className="w-9 h-9 rounded-lg bg-brand-600 group-hover:bg-brand-700 flex items-center justify-center text-white shadow-sm transition-colors">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <div className="font-bold text-slate-900 dark:text-white text-base tracking-tight">
                İntibak & Muafiyet
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium hidden sm:block">
                ERÜ Bilgisayar Mühendisliği
              </div>
            </div>
          </button>

          {/* Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1.5">
            <NavLink to="/" className={() => navLinkClasses(isCurrent('/'))}>
              <FileCheck2 className="w-4 h-4" />
              <span>Başvuru</span>
            </NavLink>

            <NavLink to="/sorgula" className={() => navLinkClasses(isCurrent('/sorgula'))}>
              <Search className="w-4 h-4" />
              <span>Sorgula</span>
            </NavLink>

            <NavLink to="/katalog" className={() => navLinkClasses(isCurrent('/katalog'))}>
              <BookOpen className="w-4 h-4" />
              <span>Ders Kataloğu</span>
            </NavLink>

            {isStaff && (
              <NavLink
                to="/komisyon"
                className={() =>
                  `flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    isCurrent('/komisyon')
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`
                }
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Komisyon</span>
              </NavLink>
            )}

            {isAdmin && (
              <NavLink
                to="/admin/kullanicilar"
                className={() =>
                  `flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    isCurrent('/admin')
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`
                }
              >
                <Shield className="w-4 h-4" />
                <span>Yönetim</span>
              </NavLink>
            )}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={onToggleDarkMode}
              title={isDarkMode ? 'Açık Mod' : 'Karanlık Mod'}
              aria-label={isDarkMode ? 'Açık Mod' : 'Karanlık Mod'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors"
            >
              {isDarkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600" />
              )}
            </button>

            {isInitializing ? (
              <div className="w-24 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ) : isAuthenticated && user ? (
              <div className="flex items-center gap-2 pl-2.5 border-l border-slate-200 dark:border-slate-800">
                <div
                  className={`inline-flex items-center gap-2 text-xs sm:text-sm px-3 py-1.5 rounded-lg font-semibold border ${
                    user.role === 'ADMIN'
                      ? 'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800'
                      : 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800'
                  }`}
                >
                  {user.role === 'ADMIN' ? (
                    <Shield className="w-4 h-4 text-indigo-600 dark:text-indigo-400 flex-shrink-0" />
                  ) : (
                    <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  )}
                  <span className="hidden sm:inline max-w-[11rem] truncate">
                    {user.fullName || user.username}
                  </span>
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded ${
                      user.role === 'ADMIN'
                        ? 'bg-indigo-100 dark:bg-indigo-900/70 text-indigo-800 dark:text-indigo-200'
                        : 'bg-emerald-100 dark:bg-emerald-900/70 text-emerald-800 dark:text-emerald-200'
                    }`}
                  >
                    {getRoleLabel(user.role)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  title="Çıkış Yap"
                  aria-label="Çıkış Yap"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <NavLink
                to="/giris"
                className={() =>
                  `text-sm font-semibold px-3.5 py-2 rounded-lg transition-colors border flex items-center gap-2 ${
                    isCurrent('/giris')
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`
                }
              >
                <LogIn className="w-4 h-4" />
                <span className="hidden sm:inline">Personel Girişi</span>
              </NavLink>
            )}
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="lg:hidden flex items-center justify-around py-2 border-t border-slate-100 dark:border-slate-800 gap-1 overflow-x-auto">
          <NavLink
            to="/"
            className={() =>
              `flex items-center gap-1.5 text-xs font-semibold py-1.5 px-2.5 rounded-lg whitespace-nowrap ${
                isCurrent('/')
                  ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/50'
                  : 'text-slate-600 dark:text-slate-400'
              }`
            }
          >
            <FileCheck2 className="w-4 h-4" />
            <span>Başvuru</span>
          </NavLink>
          <NavLink
            to="/sorgula"
            className={() =>
              `flex items-center gap-1.5 text-xs font-semibold py-1.5 px-2.5 rounded-lg whitespace-nowrap ${
                isCurrent('/sorgula')
                  ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/50'
                  : 'text-slate-600 dark:text-slate-400'
              }`
            }
          >
            <Search className="w-4 h-4" />
            <span>Sorgula</span>
          </NavLink>
          <NavLink
            to="/katalog"
            className={() =>
              `flex items-center gap-1.5 text-xs font-semibold py-1.5 px-2.5 rounded-lg whitespace-nowrap ${
                isCurrent('/katalog')
                  ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/50'
                  : 'text-slate-600 dark:text-slate-400'
              }`
            }
          >
            <BookOpen className="w-4 h-4" />
            <span>Katalog</span>
          </NavLink>
          {isStaff && (
            <NavLink
              to="/komisyon"
              className={() =>
                `flex items-center gap-1.5 text-xs font-semibold py-1.5 px-2.5 rounded-lg whitespace-nowrap ${
                  isCurrent('/komisyon')
                    ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/50'
                    : 'text-slate-600 dark:text-slate-400'
                }`
              }
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Komisyon</span>
            </NavLink>
          )}
          {isAdmin && (
            <NavLink
              to="/admin/kullanicilar"
              className={() =>
                `flex items-center gap-1.5 text-xs font-semibold py-1.5 px-2.5 rounded-lg whitespace-nowrap ${
                  isCurrent('/admin')
                    ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50'
                    : 'text-slate-600 dark:text-slate-400'
                }`
              }
            >
              <Shield className="w-4 h-4" />
              <span>Yönetim</span>
            </NavLink>
          )}
        </div>
      </div>
    </header>
  );
};
