import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../api/apiClient';
import { Button } from '../ui/Button';
import { ErciyesScene } from '../ui/Erciyes';
import { Field } from '../ui/Field';
import { Notice } from '../ui/Notice';
import { LoadingBlock } from '../ui/Spinner';

interface LocationState {
  from?: {
    pathname: string;
    search?: string;
    hash?: string;
  };
}

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, isInitializing, authNotice, clearAuthNotice } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | undefined>(undefined);

  const state = location.state as LocationState | null;
  const redirectTarget =
    state?.from?.pathname &&
    state.from.pathname !== '/giris' &&
    state.from.pathname !== '/login'
      ? `${state.from.pathname}${state.from.search || ''}${state.from.hash || ''}`
      : '/komisyon';

  useEffect(() => {
    if (!isInitializing && isAuthenticated) {
      navigate(redirectTarget, { replace: true });
    }
  }, [isAuthenticated, isInitializing, navigate, redirectTarget]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUsername = username.trim();
    if (!trimmedUsername || !password) {
      setErrorMessage('Lütfen kullanıcı adı ve şifrenizi giriniz.');
      setErrorStatus(undefined);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setErrorStatus(undefined);
    clearAuthNotice();

    try {
      const loggedInUser = await login({
        username: trimmedUsername,
        password,
      });

      const isAdminRoute = redirectTarget.startsWith('/admin');
      const finalDestination =
        isAdminRoute && loggedInUser.role !== 'ADMIN' ? '/komisyon' : redirectTarget;

      navigate(finalDestination, { replace: true });
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        setErrorStatus(err.status);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Giriş yapılırken bir hata oluştu.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isInitializing) {
    return <LoadingBlock label="Oturum kontrol ediliyor..." />;
  }

  return (
    <div className="my-auto grid w-full overflow-hidden rounded-3xl bg-panel lg:min-h-[36rem] lg:grid-cols-2">
      {/* Erciyes manzarası */}
      <div className="bg-winter relative h-40 overflow-hidden text-white lg:h-auto">
        <p className="relative hidden max-w-xs p-10 font-display text-3xl font-bold leading-tight lg:block">
          İntibak ve Muafiyet Değerlendirme Sistemi
        </p>
        <ErciyesScene className="absolute bottom-0 right-0 h-36 w-auto max-w-none lg:-right-16 lg:h-72" />
      </div>

      <div className="flex flex-col justify-center px-6 py-10 sm:px-12">
        <h1 className="text-4xl leading-none">Personel girişi</h1>
        <p className="mt-3 text-muted">Komisyon ve yönetici hesapları içindir.</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          {/* Oturum süresi doldu / 401 yönlendirmesi */}
          {authNotice && !errorMessage && <Notice tone="wait">{authNotice}</Notice>}

          {/* Giriş hatası (401 hatalı bilgi, 403 kapalı hesap vb.) */}
          {errorMessage && (
            <Notice
              tone="bad"
              title={
                errorStatus === 403
                  ? 'Hesap Erişimi Engellendi'
                  : errorStatus === 401
                  ? 'Giriş Başarısız'
                  : 'Hata'
              }
            >
              <p>{errorMessage}</p>
            </Notice>
          )}

          <Field label="Kullanıcı adı" htmlFor="login-username">
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="input h-12"
            />
          </Field>

          <Field label="Şifre" htmlFor="login-password">
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="input h-12 pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                className="absolute right-1 top-1 inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:text-ink"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </Field>

          <Button
            type="submit"
            disabled={isSubmitting}
            busy={isSubmitting}
            icon={<LogIn className="h-5 w-5" />}
            className="h-12 w-full"
          >
            {isSubmitting ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
          </Button>
        </form>

        <Link
          to="/"
          className="mt-8 inline-flex items-center gap-2 self-start font-medium text-primary underline-offset-4 hover:underline"
        >
          <ArrowLeft className="h-5 w-5" />
          Öğrenci başvuru sayfasına dön
        </Link>
      </div>
    </div>
  );
};
