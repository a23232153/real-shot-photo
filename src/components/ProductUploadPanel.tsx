import { useRef, useState, type DragEvent } from 'react';
import { ImagePlus, Loader2, RefreshCw, ScanSearch, Trash2 } from 'lucide-react';
import { formatBytes, type LoadedImageAsset } from '../lib/imageUtils';

interface ProductUploadPanelProps {
  referenceImage: LoadedImageAsset | null;
  isSampleLoaded: boolean;
  isAnalyzing: boolean;
  analyzeError: string | null;
  validationError?: string;
  locale: 'zh' | 'en';
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
  onClearImage: () => void;
  onAnalyzeProduct: () => void;
}

export function ProductUploadPanel({
  referenceImage,
  isSampleLoaded,
  isAnalyzing,
  analyzeError,
  validationError,
  locale,
  fileInputRef,
  onFileSelected,
  onLoadSample,
  onClearImage,
  onAnalyzeProduct,
}: ProductUploadPanelProps) {
  const [isDragging, setIsDragging] = useState(false);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (!dropZoneRef.current?.contains(e.relatedTarget as Node)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <section
      id="product-input"
      aria-labelledby="product-input-heading"
      className="space-y-3.5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="product-input-heading"
            className="text-lg font-semibold tracking-tight text-zinc-950"
          >
            {locale === 'zh' ? '01. 上傳商品原圖（Reference Lock）' : '01. Reference Product Image'}
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            {locale === 'zh'
              ? '上傳去背或棚拍商品圖，生成時會將此圖鎖定為參考來源，嚴格保留細節與商標。'
              : 'Upload a studio or catalog product shot. The generator locks onto this reference to preserve exact shape and branding.'}
          </p>
        </div>

        {!isSampleLoaded && (
          <button
            type="button"
            onClick={onLoadSample}
            className="text-xs font-medium text-zinc-700 hover:text-zinc-950 underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
          >
            {locale === 'zh' ? '載入範例商品圖' : 'Load sample tote'}
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        aria-label={locale === 'zh' ? '選擇商品圖片檔案' : 'Choose product image file'}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onFileSelected(file);
          }
          e.target.value = '';
        }}
      />

      {referenceImage ? (
        <div
          ref={dropZoneRef}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-xl border bg-white p-4 transition-colors ${
            isDragging
              ? 'border-blue-600 bg-blue-50/40'
              : validationError
                ? 'border-red-500'
                : 'border-zinc-200'
          }`}
        >
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
            <img
              src={referenceImage.dataUrl}
              alt={referenceImage.filename}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <p className="truncate text-sm font-semibold text-zinc-950">
                {referenceImage.filename}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-zinc-500 tabular-nums">
                <span>{referenceImage.mimeType.replace('image/', '').toUpperCase()}</span>
                {referenceImage.sizeBytes ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{formatBytes(referenceImage.sizeBytes)}</span>
                  </>
                ) : null}
                <span aria-hidden="true">·</span>
                <span>
                  {isSampleLoaded
                    ? locale === 'zh'
                      ? '內建範例參考圖'
                      : 'Built-in reference sample'
                    : locale === 'zh'
                      ? '已鎖定商品參考原圖'
                      : 'Reference locked'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={onAnalyzeProduct}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-900 hover:bg-zinc-100 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                {isAnalyzing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {isAnalyzing
                    ? locale === 'zh'
                      ? '正在辨識商品特徵…'
                      : 'Analyzing product…'
                    : locale === 'zh'
                      ? 'AI 自動辨識商品特徵'
                      : 'Auto-Detect Features'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === 'zh' ? '更換圖片' : 'Replace'}</span>
              </button>

              <button
                type="button"
                onClick={onClearImage}
                aria-label={locale === 'zh' ? '移除商品原圖' : 'Remove reference image'}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === 'zh' ? '移除' : 'Remove'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          ref={dropZoneRef}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition-colors ${
            isDragging
              ? 'border-blue-600 bg-blue-50/50'
              : validationError
                ? 'border-red-500 bg-red-50/30'
                : 'border-zinc-300 bg-white hover:border-zinc-400'
          }`}
        >
          <ImagePlus className="h-7 w-7 text-zinc-400" aria-hidden="true" />
          <p className="mt-2.5 text-sm font-medium text-zinc-900">
            {locale === 'zh' ? '拖曳商品照片至此，或點擊選取檔案' : 'Drop a product image here, or browse files'}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {locale === 'zh' ? '支援 JPG · PNG · WebP（建議清晰單品棚拍圖）' : 'Supports JPG · PNG · WebP'}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg bg-zinc-950 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {locale === 'zh' ? '選擇商品圖片' : 'Choose Image'}
            </button>
            <button
              type="button"
              onClick={onLoadSample}
              className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {locale === 'zh' ? '使用範例托特包' : 'Use Sample Tote'}
            </button>
          </div>
        </div>
      )}

      {validationError && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {validationError}
        </p>
      )}
      {analyzeError && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {analyzeError}
        </p>
      )}
    </section>
  );
}
