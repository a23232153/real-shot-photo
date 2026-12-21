import type { GeneratedPhotoRecord } from './StudioPreviewStage';

interface GalleryStripProps {
  records: GeneratedPhotoRecord[];
  activeRecordId: string;
  locale: 'zh' | 'en';
  onSelectRecord: (record: GeneratedPhotoRecord) => void;
}

export function GalleryStrip({
  records,
  activeRecordId,
  locale,
  onSelectRecord,
}: GalleryStripProps) {
  return (
    <section
      id="session-gallery"
      aria-labelledby="session-gallery-heading"
      className="border-t border-zinc-200 pt-10"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
        <div>
          <h2
            id="session-gallery-heading"
            className="text-xl font-semibold tracking-tight text-zinc-950"
          >
            {locale === 'zh' ? '本次拍攝底片室' : 'Session Contact Sheet'}
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            {locale === 'zh'
              ? '點擊任一縮圖即可在上方預覽區進行原圖對比或下載。'
              : 'Select any take to compare against the reference product or download full resolution.'}
          </p>
        </div>
        <span className="font-mono text-xs text-zinc-500 tabular-nums">
          {records.length} {locale === 'zh' ? '張實拍紀錄' : records.length === 1 ? 'frame' : 'frames'}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {records.map((item) => {
          const isActive = item.id === activeRecordId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectRecord(item)}
              aria-pressed={isActive}
              className={`group flex flex-col overflow-hidden rounded-xl border bg-white text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                isActive
                  ? 'border-blue-600 ring-1 ring-blue-600'
                  : 'border-zinc-200 hover:border-zinc-400'
              }`}
            >
              <div className="aspect-[3/4] w-full overflow-hidden bg-zinc-100">
                <img
                  src={item.imageUrl}
                  alt={`${item.presetNameEn} candid take`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-2.5 space-y-0.5">
                <p className="truncate text-xs font-semibold text-zinc-950">
                  {item.presetNameEn}
                </p>
                <p className="truncate font-mono text-[11px] text-zinc-500 tabular-nums">
                  {item.isSampleShowcase
                    ? locale === 'zh'
                      ? '範例 · 3:4'
                      : 'Sample · 3:4'
                    : `${item.aspectRatio} · ${item.createdAt}`}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
