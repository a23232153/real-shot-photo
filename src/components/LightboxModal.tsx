import { useEffect } from 'react';
import { Download, X } from 'lucide-react';
import { triggerImageDownload } from '../lib/imageUtils';
import type { GeneratedPhotoRecord } from './StudioPreviewStage';

interface LightboxModalProps {
  record: GeneratedPhotoRecord | null;
  locale: 'zh' | 'en';
  onClose: () => void;
}

export function LightboxModal({ record, locale, onClose }: LightboxModalProps) {
  useEffect(() => {
    if (!record) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [record, onClose]);

  if (!record) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'zh' ? '實拍照放大檢視' : 'Full-size lifestyle photo viewer'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:p-8 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-zinc-950 border border-zinc-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-zinc-800 px-5 py-3.5 text-zinc-100">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              {record.presetNameEn} · {record.presetNameZh}
            </p>
            <p className="font-mono text-xs text-zinc-400 tabular-nums">
              {record.modelUsed} · {record.aspectRatio}
              {record.imageSize ? ` · ${record.imageSize}` : ''} · {record.createdAt}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                triggerImageDownload(record.imageUrl, `candid-${record.presetId}-${record.id}.png`)
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locale === 'zh' ? '下載' : 'Download'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={locale === 'zh' ? '關閉預覽視窗' : 'Close viewer'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-auto bg-black p-4">
          <img
            src={record.imageUrl}
            alt={`Full-resolution candid lifestyle photo (${record.presetNameEn})`}
            referrerPolicy="no-referrer"
            className="max-h-[75vh] w-auto rounded-lg object-contain"
          />
        </div>
      </div>
    </div>
  );
}
