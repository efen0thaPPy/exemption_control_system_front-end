import React, { useEffect, useState, useCallback } from 'react';
import { Download, ExternalLink, RefreshCw, X } from 'lucide-react';
import { ApiError } from '../../api/apiClient';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { LoadingBlock } from '../ui/Spinner';

export interface PdfPreviewRequest {
  title: string;
  filename: string;
  fetcher: () => Promise<Blob>;
}

interface PdfViewerModalProps {
  request: PdfPreviewRequest | null;
  onClose: () => void;
}

const PdfViewerModalContent: React.FC<{
  request: PdfPreviewRequest;
  onClose: () => void;
}> = ({ request, onClose }) => {
  const [blob, setBlob] = useState<Blob | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let createdUrl: string | null = null;

    request
      .fetcher()
      .then((fetchedBlob) => {
        if (cancelled) return;
        const pdfBlob =
          fetchedBlob.type === 'application/pdf'
            ? fetchedBlob
            : new Blob([fetchedBlob], { type: 'application/pdf' });
        createdUrl = URL.createObjectURL(pdfBlob);
        setBlob(pdfBlob);
        setBlobUrl(createdUrl);
        setErrorMsg(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError) {
          setErrorMsg(err.message);
        } else if (err instanceof Error) {
          setErrorMsg(err.message);
        } else {
          setErrorMsg('PDF belgesi yüklenemedi.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [request, reloadKey]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setErrorMsg(null);
    setBlob(null);
    setBlobUrl(null);
    setReloadKey((k) => k + 1);
  }, []);

  const handleDownload = useCallback(() => {
    if (!blob) return;
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = request.filename.endsWith('.pdf')
      ? request.filename
      : `${request.filename}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  }, [blob, request.filename]);

  const handleOpenInNewTab = useCallback(() => {
    if (!blob) return;
    const tabUrl = URL.createObjectURL(blob);
    window.open(tabUrl, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(tabUrl), 60_000);
  }, [blob]);

  return (
    <div
      className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-overlay/80 sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={request.title}
        className="flex h-full w-full max-w-6xl flex-col overflow-hidden bg-ground shadow-2xl sm:h-[92vh] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="truncate text-xl">{request.title}</h2>
            <p className="truncate text-sm text-muted">{request.filename}</p>
          </div>

          <div className="flex flex-shrink-0 items-center gap-2">
            {blobUrl && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleOpenInNewTab}
                  aria-label="Yeni Sekmede Aç"
                  icon={<ExternalLink className="h-4 w-4" />}
                >
                  <span className="hidden sm:inline">Yeni Sekmede Aç</span>
                </Button>
                <Button
                  size="sm"
                  onClick={handleDownload}
                  aria-label="İndir"
                  icon={<Download className="h-4 w-4" />}
                >
                  <span className="hidden sm:inline">İndir</span>
                </Button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-soft hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-auto bg-panel">
          {isLoading ? (
            <LoadingBlock label="PDF belgesi yükleniyor..." />
          ) : errorMsg ? (
            <div className="mx-auto max-w-lg space-y-4 p-6 pt-16 text-center">
              <Notice tone="bad" title="PDF Görüntülenemedi" className="text-left">
                <p>{errorMsg}</p>
              </Notice>
              <Button
                variant="outline"
                onClick={handleRetry}
                icon={<RefreshCw className="h-5 w-5" />}
              >
                Tekrar Dene
              </Button>
            </div>
          ) : blobUrl ? (
            <iframe src={blobUrl} title={request.title} className="h-full w-full border-0" />
          ) : null}
        </div>
      </div>
    </div>
  );
};

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({ request, onClose }) => {
  if (!request) return null;
  return (
    <PdfViewerModalContent
      key={`${request.title}:${request.filename}`}
      request={request}
      onClose={onClose}
    />
  );
};
