import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Code2,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Maximize2,
  RefreshCw,
} from 'lucide-react';
import {
  type ApiGenerationPayload,
  type PromptModuleSection,
  type StylePreset,
} from '../lib/promptEngine';
import { triggerImageDownload } from '../lib/imageUtils';

export type PreviewTab = 'result' | 'prompt' | 'json';
type CompareMode = 'result' | 'side-by-side' | 'split';

export interface GeneratedPhotoRecord {
  id: string;
  imageUrl: string;
  referenceImageUrl: string;
  presetId: StylePreset['id'];
  presetNameEn: string;
  presetNameZh: string;
  modelUsed: string;
  aspectRatio: string;
  imageSize?: string;
  createdAt: string;
  isSampleShowcase?: boolean;
  compiledPrompt: string;
}

interface StudioPreviewStageProps {
  activeTab: PreviewTab;
  activeRecord: GeneratedPhotoRecord;
  currentReferenceUrl: string | null;
  promptModules: PromptModuleSection[];
  fullPromptText: string;
  apiPayload: ApiGenerationPayload;
  isGenerating: boolean;
  elapsedSeconds: number;
  generationError: string | null;
  locale: 'zh' | 'en';
  onTabChange: (tab: PreviewTab) => void;
  onRegenerate: () => void;
  onOpenLightbox: (record: GeneratedPhotoRecord) => void;
}

export function StudioPreviewStage({
  activeTab,
  activeRecord,
  currentReferenceUrl,
  promptModules,
  fullPromptText,
  apiPayload,
  isGenerating,
  elapsedSeconds,
  generationError,
  locale,
  onTabChange,
  onRegenerate,
  onOpenLightbox,
}: StudioPreviewStageProps) {
  const [compareMode, setCompareMode] = useState<CompareMode>('result');
  const [splitPercent, setSplitPercent] = useState(50);
  const [copiedKey, setCopiedKey] = useState<'prompt' | 'json' | null>(null);

  const referenceForCompare = activeRecord.referenceImageUrl || currentReferenceUrl || '';
  const jsonString = JSON.stringify(apiPayload, null, 2);

  const handleCopy = async (key: 'prompt' | 'json', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    triggerImageDownload(url, `candid-payload-${apiPayload.preset_id}.json`);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="lg:sticky lg:top-20 space-y-4 min-w-0">
      {/* Segmented Workspace Inspector Tabs */}
      <div
        role="tablist"
        aria-label={locale === 'zh' ? '預覽與提示詞檢視切換' : 'Preview and payload views'}
        className="flex items-center gap-1 rounded-xl bg-zinc-100 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'result'}
          onClick={() => onTabChange('result')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'result'
              ? 'bg-white text-zinc-950 shadow-xs'
              : 'text-zinc-600 hover:text-zinc-950'
          }`}
        >
          <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{locale === 'zh' ? '實拍預覽' : 'Result Stage'}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'prompt'}
          onClick={() => onTabChange('prompt')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'prompt'
              ? 'bg-white text-zinc-950 shadow-xs'
              : 'text-zinc-600 hover:text-zinc-950'
          }`}
        >
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{locale === 'zh' ? 'Prompt 模組' : 'Prompt'}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'json'}
          onClick={() => onTabChange('json')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'json'
              ? 'bg-white text-zinc-950 shadow-xs'
              : 'text-zinc-600 hover:text-zinc-950'
          }`}
        >
          <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{locale === 'zh' ? 'API JSON' : 'API Payload'}</span>
        </button>
      </div>

      {/* TAB 1: RESULT STAGE */}
      {activeTab === 'result' && (
        <div
          id="result-stage"
          role="tabpanel"
          className="overflow-hidden rounded-2xl border border-zinc-200 bg-white"
        >
          {/* Stage Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-4 py-3">
            <div className="min-w-0 text-xs text-zinc-600">
              <span className="font-medium text-zinc-950">
                {activeRecord.isSampleShowcase
                  ? locale === 'zh'
                    ? '範例實拍對照'
                    : 'Sample Showcase'
                  : locale === 'zh'
                    ? '最新生成結果'
                    : 'Generated Result'}
              </span>
              <span aria-hidden="true" className="mx-1.5 text-zinc-300">
                ·
              </span>
              <span className="font-mono tabular-nums">
                {activeRecord.presetNameEn} · {activeRecord.aspectRatio}
                {activeRecord.imageSize ? ` · ${activeRecord.imageSize}` : ''}
              </span>
            </div>

            <div className="inline-flex items-center gap-0.5 rounded-lg bg-zinc-100 p-0.5">
              {(
                [
                  { id: 'result', labelZh: '成圖', labelEn: 'Result' },
                  { id: 'side-by-side', labelZh: '並排', labelEn: 'Compare' },
                  { id: 'split', labelZh: '滑動', labelEn: 'Split' },
                ] as { id: CompareMode; labelZh: string; labelEn: string }[]
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={compareMode === mode.id}
                  onClick={() => setCompareMode(mode.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    compareMode === mode.id
                      ? 'bg-white text-zinc-950 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {locale === 'zh' ? mode.labelZh : mode.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Error Banner */}
          {generationError && (
            <div
              role="alert"
              className="flex items-start gap-3 border-b border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <div className="flex-1 space-y-1">
                <p className="font-semibold">
                  {locale === 'zh' ? '圖像生成未完成' : 'Generation failed'}
                </p>
                <p className="leading-relaxed text-red-800">{generationError}</p>
              </div>
              <button
                type="button"
                onClick={onRegenerate}
                className="rounded-md bg-red-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {locale === 'zh' ? '重試' : 'Retry'}
              </button>
            </div>
          )}

          {/* Photo Viewport */}
          <div className="relative bg-zinc-100">
            {isGenerating ? (
              <div className="flex aspect-[3/4] max-h-[560px] w-full flex-col items-center justify-center gap-3 bg-zinc-100 p-8 text-center">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-950" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-zinc-950">
                    {locale === 'zh'
                      ? '正在以 Nano Banana 3 生成自然生活實拍照…'
                      : 'Rendering candid lifestyle photo…'}
                  </p>
                  <p className="font-mono text-xs text-zinc-500 tabular-nums">
                    {apiPayload.model} · {apiPayload.preset_id} · {elapsedSeconds}s
                  </p>
                </div>
              </div>
            ) : compareMode === 'side-by-side' && referenceForCompare ? (
              <div className="grid grid-cols-2 gap-px bg-zinc-200">
                <figure className="relative aspect-[3/4] max-h-[540px] w-full overflow-hidden bg-[#d8d8d8]">
                  <img
                    src={referenceForCompare}
                    alt="Original reference product"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center"
                  />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 py-2 text-xs font-medium text-white">
                    {locale === 'zh' ? '原始商品圖' : 'Reference Product'}
                  </figcaption>
                </figure>
                <figure className="relative aspect-[3/4] max-h-[540px] w-full bg-zinc-100">
                  <img
                    src={activeRecord.imageUrl}
                    alt={`Generated candid lifestyle photo (${activeRecord.presetNameEn})`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 py-2 text-xs font-medium text-white">
                    {locale === 'zh' ? '生活實拍照' : 'Candid Result'}
                  </figcaption>
                </figure>
              </div>
            ) : compareMode === 'split' && referenceForCompare ? (
              <div className="relative aspect-[3/4] max-h-[560px] w-full overflow-hidden select-none bg-zinc-100">
                <img
                  src={activeRecord.imageUrl}
                  alt={`Generated candid lifestyle photo (${activeRecord.presetNameEn})`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                >
                  <img
                    src={referenceForCompare}
                    alt="Original reference product"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain bg-zinc-100"
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
                  style={{ left: `${splitPercent}%` }}
                />
                <div className="absolute inset-x-4 bottom-3 flex items-center gap-3 rounded-lg bg-black/65 px-3 py-2 backdrop-blur-xs">
                  <span className="text-[11px] font-medium text-white whitespace-nowrap">
                    {locale === 'zh' ? '原圖' : 'Before'}
                  </span>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={splitPercent}
                    aria-label={locale === 'zh' ? '原圖與生成實拍照對比滑桿' : 'Before and after split slider'}
                    onChange={(e) => setSplitPercent(Number(e.target.value))}
                    className="h-1.5 w-full accent-white cursor-ew-resize"
                  />
                  <span className="text-[11px] font-medium text-white whitespace-nowrap">
                    {locale === 'zh' ? '實拍' : 'After'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="relative aspect-[3/4] max-h-[560px] w-full bg-zinc-100">
                <img
                  src={activeRecord.imageUrl}
                  alt={`Candid lifestyle photograph in ${activeRecord.presetNameEn} setting`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            )}
          </div>

          {/* Stage Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-zinc-100 px-4 py-3">
            <div className="text-xs text-zinc-500 font-mono tabular-nums truncate">
              {activeRecord.modelUsed}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenLightbox(activeRecord)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === 'zh' ? '放大檢視' : 'Inspect'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  triggerImageDownload(
                    activeRecord.imageUrl,
                    `candid-${activeRecord.presetId}-${activeRecord.id}.png`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === 'zh' ? '下載實拍照' : 'Download'}</span>
              </button>

              <button
                type="button"
                disabled={isGenerating}
                onClick={onRegenerate}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === 'zh' ? '再拍一張' : 'New Take'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PROMPT MODULES */}
      {activeTab === 'prompt' && (
        <div
          id="prompt-modules-panel"
          role="tabpanel"
          className="rounded-2xl border border-zinc-200 bg-white"
        >
          <div className="flex items-center justify-between gap-2 border-b border-zinc-100 px-4 py-3">
            <div className="text-xs text-zinc-600">
              <span className="font-semibold text-zinc-950">
                {locale === 'zh' ? '四段式核心 Prompt 結構' : '4-Part Modular Prompt'}
              </span>
              <span aria-hidden="true" className="mx-1.5 text-zinc-300">
                ·
              </span>
              <span className="font-mono tabular-nums">{fullPromptText.length} chars</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('prompt', fullPromptText)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:border-zinc-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedKey === 'prompt' ? (
                <Check className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {copiedKey === 'prompt'
                  ? locale === 'zh'
                    ? '已複製'
                    : 'Copied'
                  : locale === 'zh'
                    ? '複製完整 Prompt'
                    : 'Copy Prompt'}
              </span>
            </button>
          </div>

          <div className="divide-y divide-zinc-100">
            {promptModules.map((section) => (
              <div key={section.key} className="px-4 py-3.5 space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-mono text-xs font-semibold text-zinc-900">
                    {section.heading}
                  </h3>
                  <span className="text-xs text-zinc-500">{section.headingZh}</span>
                </div>
                <p className="text-xs leading-relaxed text-zinc-700 whitespace-pre-wrap">
                  {section.content}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: API JSON PAYLOAD */}
      {activeTab === 'json' && (
        <div
          id="api-payload-panel"
          role="tabpanel"
          className="rounded-2xl border border-zinc-200 bg-white overflow-hidden"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-4 py-3">
            <div className="text-xs text-zinc-600">
              <span className="font-semibold text-zinc-950">
                {locale === 'zh' ? 'APP 後台動態參數 JSON' : 'Dynamic API Request Payload'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:border-zinc-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === 'zh' ? '匯出 JSON' : 'Export'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopy('json', jsonString)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedKey === 'json' ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {copiedKey === 'json'
                    ? locale === 'zh'
                      ? '已複製'
                      : 'Copied'
                    : locale === 'zh'
                      ? '複製 JSON'
                      : 'Copy JSON'}
                </span>
              </button>
            </div>
          </div>

          <pre className="max-h-[540px] overflow-auto bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100 whitespace-pre-wrap break-words">
            <code>{jsonString}</code>
          </pre>
        </div>
      )}
    </div>
  );
}
