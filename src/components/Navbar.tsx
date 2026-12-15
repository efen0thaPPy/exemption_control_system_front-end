import React from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  BookOpen,
  FileText,
  Inbox,
  LogIn,
  LogOut,
  Moon,
  Search,
  Settings2,
  Sun,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel } from '../types';
import { PeakMark } from './ui/Erciyes';

interface NavbarProps {
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

interface NavItem {
  to: string;
  /** Alt sayfalarda da seçili görünmesi için eşlenen yol öneki */
  match: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
}

const STUDENT_ITEMS: NavItem[] = [
  { to: '/', match: '/', label: 'Başvuru', shortLabel: 'Başvuru', icon: FileText },
  { to: '/sorgula', match: '/sorgula', label: 'Sorgula', shortLabel: 'Sorgula', icon: Search },
  { to: '/katalog', match: '/katalog', label: 'Ders Kataloğu', shortLabel: 'Katalog', icon: BookOpen },
];

const COMMITTEE_ITEM: NavItem = {
  to: '/komisyon',
  match: '/komisyon',
  label: 'Komisyon',
  shortLabel: 'Komisyon',
  icon: Inbox,
};

const ADMIN_ITEM: NavItem = {
  to: '/admin/kullanicilar',
  match: '/admin',
  label: 'Yönetim',
  shortLabel: 'Yönetim',
  icon: Settings2,
};

const ICON_BUTTON =
  'inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-snow';

/** Geniş ekranda sol kenar menüsü, dar ekranda üst şerit + alt sekme çubuğu. */
export const Navbar: React.FC<NavbarProps> = ({ isDarkMode, onToggleDarkMode }) => {
  const location = useLocation();
  const { user, isAuthenticated, isAdmin, isStaff, isInitializing, logout } = useAuth();

  const isCurrent = (path: string) => {
    if (path === '/') return location.pathname === '/' || location.pathname === '/basvuru';
    return location.pathname.startsWith(path);
  };

  const staffItems = [...(isStaff ? [COMMITTEE_ITEM] : []), ...(isAdmin ? [ADMIN_ITEM] : [])];

  const themeLabel = isDarkMode ? 'Açık Mod' : 'Karanlık Mod';
  const ThemeIcon = isDarkMode ? Sun : Moon;

  const renderSideLink = (item: NavItem) => {
    const active = isCurrent(item.match);
    return (
      <NavLink
        key={item.to}
        to={item.to}
        aria-current={active ? 'page' : undefined}
        className={() =>
          `flex h-12 items-center gap-3 rounded-full px-5 text-lg font-medium transition-colors focus-visible:outline-snow ${
            active ? 'bg-snow text-shell' : 'text-white/85 hover:bg-white/10 hover:text-white'
          }`
        }
      >
        <item.icon className={`h-5 w-5 flex-shrink-0 ${active ? 'text-brand' : ''}`} />
        {item.label}
      </NavLink>
    );
  };

  return (
    <>
      {/* Geniş ekran: kenar menüsü */}
      <aside className="sticky top-0 hidden h-screen w-[17.5rem] flex-shrink-0 flex-col overflow-y-auto bg-shell px-4 py-6 text-white lg:flex">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-2xl px-1 py-1 focus-visible:outline-snow"
        >
          <PeakMark className="h-10 w-10 flex-shrink-0" />
          <span className="whitespace-nowrap leading-tight">
            <span className="block font-display text-xl font-bold">İntibak & Muafiyet</span>
            <span className="block text-[0.85rem] text-white/75">ERÜ Bilgisayar Mühendisliği</span>
          </span>
        </Link>

        <nav aria-label="Ana menü" className="mt-10 flex flex-1 flex-col gap-1">
          {STUDENT_ITEMS.map(renderSideLink)}
          {staffItems.length > 0 && (
            <>
              <p className="px-5 pb-1 pt-7 text-sm text-white/65">Personel</p>
              {staffItems.map(renderSideLink)}
            </>
          )}
        </nav>

        <div className="mt-6 space-y-1">
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="flex h-12 w-full items-center gap-3 rounded-full px-5 text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-snow"
          >
            <ThemeIcon className="h-5 w-5" />
            {themeLabel}
          </button>

          {isInitializing ? (
            <div className="h-12 animate-pulse rounded-full bg-white/10" />
          ) : isAuthenticated && user ? (
            <div className="flex items-center justify-between gap-2 border-t border-white/15 pl-5 pt-4">
              <div className="min-w-0 leading-tight">
                <p className="truncate font-semibold" title={user.fullName || user.username}>
                  {user.fullName || user.username}
                </p>
                <p className="text-sm text-white/75">{getRoleLabel(user.role)}</p>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Çıkış Yap"
                aria-label="Çıkış Yap"
                className={ICON_BUTTON}
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          ) : (
            renderSideLink({
              to: '/giris',
              match: '/giris',
              label: 'Personel Girişi',
              shortLabel: 'Giriş',
              icon: LogIn,
            })
          )}
        </div>
      </aside>

      {/* Dar ekran: üst şerit */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 bg-shell px-4 text-white lg:hidden">
        <Link to="/" className="flex min-w-0 items-center gap-2.5 focus-visible:outline-snow">
          <PeakMark className="h-9 w-9 flex-shrink-0" />
          <span className="truncate font-display text-lg font-bold">İntibak & Muafiyet</span>
        </Link>
        <div className="flex flex-shrink-0 items-center">
          <button
            type="button"
            onClick={onToggleDarkMode}
            title={themeLabel}
            aria-label={themeLabel}
            className={ICON_BUTTON}
          >
            <ThemeIcon className="h-5 w-5" />
          </button>
          {!isInitializing &&
            (isAuthenticated && user ? (
              <button
                type="button"
                onClick={logout}
                title={`Çıkış Yap (${user.fullName || user.username})`}
                aria-label="Çıkış Yap"
                className={ICON_BUTTON}
              >
                <LogOut className="h-5 w-5" />
              </button>
            ) : (
              <Link
                to="/giris"
                title="Personel Girişi"
                aria-label="Personel Girişi"
                className={ICON_BUTTON}
              >
                <LogIn className="h-5 w-5" />
              </Link>
            ))}
        </div>
      </header>

      {/* Dar ekran: alt sekmeler */}
      <nav
        aria-label="Ana menü"
        className="fixed inset-x-0 bottom-0 z-40 flex bg-shell px-1 pb-[env(safe-area-inset-bottom)] text-white lg:hidden"
      >
        {[...STUDENT_ITEMS, ...staffItems].map((item) => {
          const active = isCurrent(item.match);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              className={() =>
                `flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium focus-visible:outline-snow ${
                  active ? 'text-snow' : 'text-white/80'
                }`
              }
            >
              <span className={`rounded-full px-4 py-1 ${active ? 'bg-snow text-brand' : ''}`}>
                <item.icon className="h-5 w-5" />
              </span>
              <span className="max-w-full truncate">{item.shortLabel}</span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );
};
