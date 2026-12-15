import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Globe, Trash2, UploadCloud } from 'lucide-react';
import { exemptionApi } from '../../api/exemptionApi';
import { Button } from '../ui/Button';
import { Field, PdfPicker } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { Notice } from '../ui/Notice';
import { Segmented } from '../ui/Segmented';
import { Tag } from '../ui/Tag';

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
    <div className="grid grid-cols-1 items-start gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      {/* Müfredat aktarımı */}
      <section className="space-y-5">
        <div>
          <h2 className="text-2xl">Müfredat kataloğunu güncelle</h2>
          <p className="mt-1 text-muted">
            Web kaynağından veya müfredat PDF belgesinden Erciyes derslerini aktarır.
          </p>
        </div>

        {academicYears.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-muted">Mevcut yıllar</span>
            {academicYears.map((yr) => (
              <Tag key={yr}>{yr}</Tag>
            ))}
          </div>
        )}

        <form onSubmit={handleSeedSubmit} className="space-y-5 rounded-panel bg-panel p-6">
          <Segmented
            label="Kaynak"
            fill
            value={seedMode}
            onChange={(mode) => {
              setSeedMode(mode);
              setSeedFeedback(null);
            }}
            options={[
              { value: 'WEB', label: 'Web Kaynağı', icon: <Globe className="h-4 w-4" /> },
              { value: 'PDF', label: 'PDF Belgesi', icon: <UploadCloud className="h-4 w-4" /> },
            ]}
          />

          {seedFeedback && (
            <Notice tone={seedFeedback.type === 'error' ? 'bad' : 'ok'}>{seedFeedback.message}</Notice>
          )}

          {seedMode === 'WEB' ? (
            <Field label="Kaynak URL / parametre *" htmlFor="admin-seed-url">
              <input
                id="admin-seed-url"
                type="text"
                value={seedWebPayload}
                onChange={(e) => setSeedWebPayload(e.target.value)}
                placeholder="https://..."
                className="input"
              />
            </Field>
          ) : (
            <Field label="Müfredat PDF dosyası *" htmlFor="admin-seed-pdf">
              <PdfPicker id="admin-seed-pdf" file={seedPdfFile} onSelect={setSeedPdfFile} />
            </Field>
          )}

          <div className="flex justify-end">
            <Button type="submit" disabled={isSeeding} busy={isSeeding}>
              {isSeeding ? 'Güncelleniyor...' : 'Müfredatı Güncelle'}
            </Button>
          </div>
        </form>
      </section>

      {/* Vektör deposu bakımı */}
      <section className="space-y-5">
        <div>
          <h2 className="text-2xl">Vektör deposunu temizle</h2>
          <p className="mt-1 text-muted">
            Benzerlik eşleştirmesi için saklanan vektör kayıtlarını sıfırlar.
          </p>
        </div>

        <Notice tone="wait">
          Bu işlem vektör deposundaki tüm gömme (embedding) kayıtlarını kalıcı olarak temizler.
          Yalnızca müfredat yeniden indekslemesi gerektiğinde kullanınız.
        </Notice>

        {truncateFeedback && (
          <Notice tone={truncateFeedback.type === 'error' ? 'bad' : 'ok'}>
            {truncateFeedback.message}
          </Notice>
        )}

        <Button
          type="button"
          variant="danger"
          disabled={truncateMutation.isPending}
          icon={<Trash2 className="h-5 w-5" />}
          onClick={() => {
            setTruncateFeedback(null);
            setIsTruncateModalOpen(true);
          }}
        >
          Vektör Deposunu Temizle
        </Button>
      </section>

      {/* Silme onayı */}
      {isTruncateModalOpen && (
        <Modal
          title="Vektör deposu temizlensin mi?"
          closeOnBackdrop
          onClose={() => setIsTruncateModalOpen(false)}
          footer={
            <>
              <Button
                type="button"
                variant="quiet"
                onClick={() => setIsTruncateModalOpen(false)}
                disabled={truncateMutation.isPending}
              >
                İptal
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={truncateMutation.isPending}
                busy={truncateMutation.isPending}
                onClick={() => truncateMutation.mutate()}
              >
                {truncateMutation.isPending ? 'Temizleniyor...' : 'Evet, Temizle'}
              </Button>
            </>
          }
        >
          <p>Vektör veritabanı tablosundaki tüm kayıtlar silinecektir. Bu işlem geri alınamaz.</p>
        </Modal>
      )}
    </div>
  );
};
