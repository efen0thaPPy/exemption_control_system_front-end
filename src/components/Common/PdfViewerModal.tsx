import React, { useEffect, useState, useCallback } from 'react';
import {
  FileText,
  X,
  Download,
  ExternalLink,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { ApiError } from '../../api/apiClient';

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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center flex-shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base truncate">
                {request.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                {request.filename}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            {blobUrl && (
              <>
                <button
                  type="button"
                  onClick={handleOpenInNewTab}
                  className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Yeni Sekmede Aç</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs sm:text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 transition-colors shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">İndir</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 bg-slate-100 dark:bg-slate-950 relative overflow-hidden">
          {isLoading ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
              <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm font-medium">PDF belgesi yükleniyor...</p>
            </div>
          ) : errorMsg ? (
            <div className="absolute inset-0 flex items-center justify-center p-6">
              <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-xl p-6 border border-rose-200 dark:border-rose-800 text-center space-y-3 shadow-sm">
                <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-slate-900 dark:text-white text-base">
                  PDF Görüntülenemedi
                </h4>
                <p className="text-sm text-rose-700 dark:text-rose-300">{errorMsg}</p>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="h-9 inline-flex items-center gap-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold px-4 rounded-lg text-sm border border-slate-200 dark:border-slate-700 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Tekrar Dene</span>
                </button>
              </div>
            </div>
          ) : blobUrl ? (
            <iframe
              src={blobUrl}
              title={request.title}
              className="w-full h-full border-0"
            />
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
