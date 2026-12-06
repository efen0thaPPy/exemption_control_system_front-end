import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Database,
  Globe,
  UploadCloud,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { exemptionApi } from '../../api/exemptionApi';

export const AdminSystemToolsSection: React.FC = () => {
  const queryClient = useQueryClient();

  const [seedMode, setSeedMode] = useState<'WEB' | 'PDF'>('WEB');
  const [seedWebPayload, setSeedWebPayload] = useState('');
  const [seedPdfFile, setSeedPdfFile] = useState<File | null>(null);
  const [seedFeedback, setSeedFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [isTruncateModalOpen, setIsTruncateModalOpen] = useState(false);
  const [truncateFeedback, setTruncateFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const { data: academicYears = [] } = useQuery({
    queryKey: ['erciyes-academic-years'],
    queryFn: () => exemptionApi.getAcademicYears(),
  });

  const seedWebMutation = useMutation({
    mutationFn: (payload: string) => exemptionApi.seedCoursesFromWeb(payload),
    onSuccess: () => {
      setSeedWebPayload('');
      setSeedFeedback({
        type: 'success',
        message: 'Erciyes ders kataloğu web kaynağından başarıyla güncellendi.',
      });
      queryClient.invalidateQueries({ queryKey: ['erciyes-courses-catalog'] });
      queryClient.invalidateQueries({ queryKey: ['erciyes-courses'] });
      queryClient.invalidateQueries({ queryKey: ['erciyes-academic-years'] });
      queryClient.invalidateQueries({ queryKey: ['academic-year-active'] });
    },
    onError: (err: unknown) => {
      setSeedFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Web kaynağından müfredat güncellenirken bir hata oluştu.',
      });
    },
  });

  const seedPdfMutation = useMutation({
    mutationFn: (file: File) => exemptionApi.seedCoursesFromPdf(file),
    onSuccess: () => {
      setSeedPdfFile(null);
      setSeedFeedback({
        type: 'success',
        message: 'Erciyes ders kataloğu PDF belgesinden başarıyla güncellendi.',
      });
      queryClient.invalidateQueries({ queryKey: ['erciyes-courses-catalog'] });
      queryClient.invalidateQueries({ queryKey: ['erciyes-courses'] });
      queryClient.invalidateQueries({ queryKey: ['erciyes-academic-years'] });
      queryClient.invalidateQueries({ queryKey: ['academic-year-active'] });
    },
    onError: (err: unknown) => {
      setSeedFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'PDF belgesinden müfredat yüklenirken bir hata oluştu.',
      });
    },
  });

  const truncateMutation = useMutation({
    mutationFn: () => exemptionApi.truncateVectorStore(),
    onSuccess: () => {
      setIsTruncateModalOpen(false);
      setTruncateFeedback({
        type: 'success',
        message: 'Vektör veritabanı tablosu başarıyla temizlendi.',
      });
    },
    onError: (err: unknown) => {
      setIsTruncateModalOpen(false);
      setTruncateFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Vektör veritabanı temizlenirken bir hata oluştu.',
      });
    },
  });

  const isSeeding = seedWebMutation.isPending || seedPdfMutation.isPending;

  const handleSeedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSeedFeedback(null);

    if (seedMode === 'WEB') {
      if (!seedWebPayload.trim()) {
        setSeedFeedback({
          type: 'error',
          message: 'Web seeder için geçerli bir URL veya parametre giriniz.',
        });
        return;
      }
      seedWebMutation.mutate(seedWebPayload.trim());
    } else {
      if (!seedPdfFile) {
        setSeedFeedback({
          type: 'error',
          message: 'Müfredat PDF dosyasını seçiniz.',
        });
        return;
      }
      seedPdfMutation.mutate(seedPdfFile);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
      {/* Curriculum Seeding Card */}
      <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 space-y-4">
        <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center flex-shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Müfredat Katalog Güncelleme
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Web kaynağından veya müfredat PDF belgesinden Erciyes derslerini aktarır.
              </p>
            </div>
          </div>
        </div>

        {academicYears.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-500 dark:text-slate-400">
              <Calendar className="w-3.5 h-3.5" />
              <span>Mevcut Yıllar:</span>
            </span>
            {academicYears.map((yr) => (
              <span
                key={yr}
                className="font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
              >
                {yr}
              </span>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setSeedMode('WEB');
              setSeedFeedback(null);
            }}
            className={`h-8 px-3 rounded-md text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              seedMode === 'WEB'
                ? 'bg-white dark:bg-slate-700 text-brand-700 dark:text-brand-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>Web Kaynağı</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSeedMode('PDF');
              setSeedFeedback(null);
            }}
            className={`h-8 px-3 rounded-md text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              seedMode === 'PDF'
                ? 'bg-white dark:bg-slate-700 text-brand-700 dark:text-brand-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <UploadCloud className="w-4 h-4" />
            <span>PDF Belgesi</span>
          </button>
        </div>

        {seedFeedback && (
          <div
            className={`p-3 rounded-lg border text-sm flex items-start gap-2 ${
              seedFeedback.type === 'error'
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
            }`}
          >
            {seedFeedback.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
            )}
            <span>{seedFeedback.message}</span>
          </div>
        )}

        <form onSubmit={handleSeedSubmit} className="space-y-4">
          {seedMode === 'WEB' ? (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Kaynak URL / Parametre *
              </label>
              <input
                type="text"
                value={seedWebPayload}
                onChange={(e) => setSeedWebPayload(e.target.value)}
                placeholder="https://..."
                className="w-full h-10 px-3 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Müfredat PDF Dosyası *
              </label>
              <label className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-5 text-center cursor-pointer block hover:border-brand-500 transition-colors">
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setSeedPdfFile(e.target.files[0]);
                    }
                  }}
                />
                <UploadCloud className="w-6 h-6 text-slate-400 mx-auto mb-1" />
                <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  {seedPdfFile ? seedPdfFile.name : 'PDF seçmek için tıklayınız'}
                </span>
              </label>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSeeding}
              className="h-9 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-4 rounded-lg text-sm shadow-sm disabled:opacity-50 transition-colors"
            >
              {isSeeding ? 'Güncelleniyor...' : 'Müfredatı Güncelle'}
            </button>
          </div>
        </form>
      </section>

      {/* Vector Store Maintenance Card */}
      <section className="bg-white dark:bg-slate-900 rounded-xl border border-rose-200/80 dark:border-rose-900/60 shadow-sm p-5 space-y-4">
        <div className="flex items-start gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Vektör Veritabanı Yönetimi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Benzerlik eşleştirmesi için saklanan vektör kayıtlarını sıfırlar.
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-sm flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <p>
            Bu işlem vektör deposundaki tüm gömme (embedding) kayıtlarını kalıcı olarak temizler. Yalnızca müfredat yeniden indekslemesi gerektiğinde kullanınız.
          </p>
        </div>

        {truncateFeedback && (
          <div
            className={`p-3 rounded-lg border text-sm flex items-start gap-2 ${
              truncateFeedback.type === 'error'
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
            }`}
          >
            {truncateFeedback.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
            )}
            <span>{truncateFeedback.message}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              setTruncateFeedback(null);
              setIsTruncateModalOpen(true);
            }}
            disabled={truncateMutation.isPending}
            className="h-9 inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold px-4 rounded-lg text-sm shadow-sm disabled:opacity-50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>Vektör Deposunu Temizle</span>
          </button>
        </div>
      </section>

      {/* Confirm Truncate Modal */}
      {isTruncateModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setIsTruncateModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Vektör Deposunu Temizle
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Vektör veritabanı tablosundaki tüm kayıtlar silinecektir. Bu işlem geri alınamaz. Devam etmek istediğinize emin misiniz?
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsTruncateModalOpen(false)}
                disabled={truncateMutation.isPending}
                className="h-9 px-4 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                İptal
              </button>
              <button
                type="button"
                disabled={truncateMutation.isPending}
                onClick={() => truncateMutation.mutate()}
                className="h-9 bg-rose-600 hover:bg-rose-700 text-white font-semibold px-4 rounded-lg text-sm shadow-sm disabled:opacity-50"
              >
                {truncateMutation.isPending ? 'Temizleniyor...' : 'Evet, Temizle'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
