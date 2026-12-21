import { Check, RotateCcw } from 'lucide-react';
import {
  STYLE_PRESETS,
  type StylePreset,
  type StylePresetId,
} from '../lib/promptEngine';

interface StylePresetSelectorProps {
  selectedPresetId: StylePresetId;
  isModified: boolean;
  locale: 'zh' | 'en';
  onSelectPreset: (presetId: StylePresetId) => void;
  onResetPreset: () => void;
}

export function StylePresetSelector({
  selectedPresetId,
  isModified,
  locale,
  onSelectPreset,
  onResetPreset,
}: StylePresetSelectorProps) {
  const activePreset =
    STYLE_PRESETS.find((preset) => preset.id === selectedPresetId) ?? STYLE_PRESETS[0];

  return (
    <section
      id="style-presets"
      aria-labelledby="style-presets-heading"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2
            id="style-presets-heading"
            className="text-lg font-semibold tracking-tight text-zinc-950"
          >
            {locale === 'zh' ? '02. 選擇接地氣實拍場景' : '02. Everyday Snapshot Presets'}
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            {locale === 'zh'
              ? '拿掉網美攝影詞與單眼散景，點選真實日常情境自動帶入 26mm 手機隨手拍變數。'
              : 'Pick an unstyled everyday setting to auto-fill 26mm deep-DOF smartphone variables without Pinterest buzzwords.'}
          </p>
        </div>

        {isModified && (
          <button
            type="button"
            onClick={onResetPreset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {locale === 'zh'
                ? `已自訂 · 還原「${activePreset.nameZh}」`
                : `Customized · Reset to ${activePreset.nameEn}`}
            </span>
          </button>
        )}
      </div>

      <div
        role="group"
        aria-label={locale === 'zh' ? '接地氣日常實拍場景預設' : 'Everyday smartphone snapshot presets'}
        className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
      >
        {STYLE_PRESETS.map((preset: StylePreset) => {
          const isSelected = preset.id === selectedPresetId;
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectPreset(preset.id)}
              className={`group relative flex flex-col overflow-hidden rounded-xl border text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                isSelected
                  ? 'border-blue-600 bg-white ring-1 ring-blue-600'
                  : 'border-zinc-200 bg-white hover:border-zinc-400'
              }`}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-100">
                <img
                  src={preset.thumbnail}
                  alt={`${preset.nameEn} raw smartphone reference`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/65 via-black/25 to-transparent"
                />
                <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2 text-xs text-white/95">
                  <span className="font-mono tabular-nums tracking-tight truncate">
                    {preset.cameraCue}
                  </span>
                </div>
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-3.5">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-zinc-950 truncate">
                      {locale === 'zh'
                        ? `場景 ${preset.code} · ${preset.nameZh}`
                        : `${preset.code}. ${preset.nameEn}`}
                    </span>
                    <span className="text-xs text-zinc-500 whitespace-nowrap shrink-0">
                      {locale === 'zh' ? preset.useCaseZh : preset.useCaseEn}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600 line-clamp-2">
                    {locale === 'zh' ? preset.shortDescZh : preset.shortDescEn}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
