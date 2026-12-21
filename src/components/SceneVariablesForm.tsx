import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Eraser } from 'lucide-react';
import {
  DE_AI_WORD_RULES,
  type AspectRatioOption,
  type DetectedAiWord,
  type ImageModelOption,
  type ImageSizeOption,
  type RealismOptions,
  type SceneVariables,
  type ValidationResult,
} from '../lib/promptEngine';

interface SceneVariablesFormProps {
  variables: SceneVariables;
  options: RealismOptions;
  detectedAiWords: DetectedAiWord[];
  syncPulseKey: number;
  validationErrors: ValidationResult['errors'];
  locale: 'zh' | 'en';
  onVariableChange: <K extends keyof SceneVariables>(field: K, value: SceneVariables[K]) => void;
  onOptionsChange: (patch: Partial<RealismOptions>) => void;
  onCleanAiWords: () => void;
}

const ASPECT_RATIOS: { value: AspectRatioOption; label: string }[] = [
  { value: '3:4', label: '3:4' },
  { value: '4:5', label: '4:5' },
  { value: '1:1', label: '1:1' },
  { value: '16:9', label: '16:9' },
];

const IMAGE_SIZES: ImageSizeOption[] = ['1K', '2K', '4K'];

export function SceneVariablesForm({
  variables,
  options,
  detectedAiWords,
  syncPulseKey,
  validationErrors,
  locale,
  onVariableChange,
  onOptionsChange,
  onCleanAiWords,
}: SceneVariablesFormProps) {
  const [showCheatSheet, setShowCheatSheet] = useState(false);

  return (
    <section
      id="scene-variables"
      aria-labelledby="scene-variables-heading"
      className="space-y-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="scene-variables-heading"
            className="text-lg font-semibold tracking-tight text-zinc-950"
          >
            {locale === 'zh' ? '03. 動態場景變數與去 AI 感控制' : '03. Raw Snapshot Variables & Physics'}
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            {locale === 'zh'
              ? '切換上方場景時自動同步；商品特徵改為選填（避免寫死顏色），若誤打網美攝影詞系統會主動提醒替換。'
              : 'Synced automatically from presets. Product details are optional so colors are never hardcoded; Pinterest buzzwords trigger a live cleanup prompt.'}
          </p>
        </div>

        <button
          type="button"
          aria-expanded={showCheatSheet}
          onClick={() => setShowCheatSheet((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 hover:text-zinc-950 underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
        >
          <span>{locale === 'zh' ? '去 AI 詞彙對照表' : 'De-AI Word Guide'}</span>
          {showCheatSheet ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Expandable De-AI Word Cheat Sheet */}
      {showCheatSheet && (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <div className="border-b border-zinc-100 px-4 py-2.5 text-xs font-medium text-zinc-700">
            {locale === 'zh'
              ? '去 AI 感詞彙對照表：刪掉網美審美詞、關掉大光圈散景、直接點名普通日常雜物'
              : 'De-AI Vocabulary Guide: Replace editorial/DSLR buzzwords with raw phone physics and mundane clutter'}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-100 bg-zinc-50 text-zinc-500">
                <tr>
                  <th className="px-4 py-2 font-medium">
                    {locale === 'zh' ? '容易變 AI 假圖的詞（刪掉）' : 'Triggers AI / Staged Look'}
                  </th>
                  <th className="px-4 py-2 font-medium">
                    {locale === 'zh' ? '改成這樣更像真手機拍' : 'Use Raw Smartphone Wording'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {DE_AI_WORD_RULES.map((rule) => (
                  <tr key={rule.id} className="align-top">
                    <td className="px-4 py-2.5 font-mono text-red-700">
                      {rule.avoidDisplay}
                    </td>
                    <td className="px-4 py-2.5 text-zinc-800">
                      <span className="font-mono text-zinc-950">{rule.recommendDisplay}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Live De-AI Buzzword Warning Banner */}
      {detectedAiWords.length > 0 && (
        <div
          role="status"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="font-semibold">
                {locale === 'zh'
                  ? `偵測到 ${detectedAiWords.length} 個容易產生「AI 樣品屋／網美散景」的詞彙`
                  : `Detected ${detectedAiWords.length} editorial/DSLR buzzword(s) that can look staged`}
              </p>
              <p className="font-mono text-amber-900">
                {detectedAiWords.map((d) => d.matchedTerm).join(' · ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCleanAiWords}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{locale === 'zh' ? '一鍵去 AI 化替換' : 'Auto-Clean to Raw Phone'}</span>
          </button>
        </div>
      )}

      <div className="space-y-4">
        {/* Placement & Angle */}
        <div className="space-y-1.5">
          <label
            htmlFor="var-placement-angle"
            className="block text-sm font-medium text-zinc-900"
          >
            {locale === 'zh' ? '擺放方式與手機視角' : 'Placement & Handheld Angle'}{' '}
            <span className="font-mono text-xs font-normal text-zinc-500">
              placement_and_angle
            </span>
          </label>
          <textarea
            key={`placement-${syncPulseKey}`}
            id="var-placement-angle"
            rows={2}
            value={variables.placement_and_angle}
            onChange={(e) => onVariableChange('placement_and_angle', e.target.value)}
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors ${
              syncPulseKey > 0 ? 'animate-field-sync' : ''
            } ${
              validationErrors.placement_and_angle ? 'border-red-500' : 'border-zinc-200'
            }`}
          />
          {validationErrors.placement_and_angle && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {validationErrors.placement_and_angle}
            </p>
          )}
        </div>

        {/* Scene Context */}
        <div className="space-y-1.5">
          <label
            htmlFor="var-scene-context"
            className="block text-sm font-medium text-zinc-900"
          >
            {locale === 'zh' ? '日常環境與真實雜物細節' : 'Ordinary Environment & Clutter'}{' '}
            <span className="font-mono text-xs font-normal text-zinc-500">
              scene_context
            </span>
          </label>
          <textarea
            key={`scene-${syncPulseKey}`}
            id="var-scene-context"
            rows={3}
            value={variables.scene_context}
            onChange={(e) => onVariableChange('scene_context', e.target.value)}
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors ${
              syncPulseKey > 0 ? 'animate-field-sync' : ''
            } ${
              validationErrors.scene_context ? 'border-red-500' : 'border-zinc-200'
            }`}
          />
          {validationErrors.scene_context && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {validationErrors.scene_context}
            </p>
          )}
        </div>

        {/* Lighting Condition */}
        <div className="space-y-1.5">
          <label
            htmlFor="var-lighting-condition"
            className="block text-sm font-medium text-zinc-900"
          >
            {locale === 'zh' ? '普通環境光線條件' : 'Plain Lighting Condition'}{' '}
            <span className="font-mono text-xs font-normal text-zinc-500">
              lighting_condition
            </span>
          </label>
          <input
            key={`lighting-${syncPulseKey}`}
            id="var-lighting-condition"
            type="text"
            value={variables.lighting_condition}
            onChange={(e) => onVariableChange('lighting_condition', e.target.value)}
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-zinc-950 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 ${
              syncPulseKey > 0 ? 'animate-field-sync' : ''
            } ${
              validationErrors.lighting_condition ? 'border-red-500' : 'border-zinc-200'
            }`}
          />
          {validationErrors.lighting_condition && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {validationErrors.lighting_condition}
            </p>
          )}
        </div>

        {/* Optional Objective Product Details */}
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="var-product-details"
              className="text-xs font-medium text-zinc-700"
            >
              {locale === 'zh'
                ? '補充客觀商品特徵（選填 · 留空則直接依參考圖鎖定）'
                : 'Objective Product Notes (Optional · Leave blank to lock purely to image)'}{' '}
              <span className="font-mono font-normal text-zinc-400">
                product_details
              </span>
            </label>
            <span className="font-mono text-xs text-zinc-400 tabular-nums">
              {variables.product_details.length} chars
            </span>
          </div>
          <input
            id="var-product-details"
            type="text"
            value={variables.product_details}
            onChange={(e) => onVariableChange('product_details', e.target.value)}
            placeholder={
              locale === 'zh'
                ? '可留空，或點上方「AI 自動辨識」填入客觀品類、顏色與材質（不含美化形容詞）'
                : 'Leave empty or click Auto-Detect to fill objective category, color, and material only'
            }
            className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors"
          />
        </div>
      </div>

      {/* Model, Resolution & Aspect Ratio controls */}
      <div className="border-t border-zinc-200 pt-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Model Selector */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-zinc-700">
              {locale === 'zh' ? '生成模型' : 'Image Model'}
            </span>
            <div className="inline-flex w-full rounded-lg bg-zinc-100 p-1">
              {(
                [
                  { id: 'gemini-nano-banana-3', label: 'Nano Banana 3' },
                  { id: 'gemini-3.1-flash-lite-image', label: 'Flash Lite' },
                ] as { id: ImageModelOption; label: string }[]
              ).map((item) => {
                const active = options.model === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onOptionsChange({ model: item.id })}
                    className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Aspect Ratio */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-zinc-700">
              {locale === 'zh' ? '畫面比例' : 'Aspect Ratio'}
            </span>
            <div className="inline-flex w-full rounded-lg bg-zinc-100 p-1">
              {ASPECT_RATIOS.map((ratio) => {
                const active = options.aspectRatio === ratio.value;
                return (
                  <button
                    key={ratio.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onOptionsChange({ aspectRatio: ratio.value })}
                    className={`flex-1 rounded-md px-2 py-1.5 font-mono text-xs font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {ratio.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Resolution (Nano Banana 3 only) */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-zinc-700">
              {locale === 'zh' ? '輸出解析度' : 'Resolution'}
            </span>
            <div className="inline-flex w-full rounded-lg bg-zinc-100 p-1">
              {IMAGE_SIZES.map((size) => {
                const active = options.imageSize === size;
                const disabled = options.model !== 'gemini-nano-banana-3';
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={disabled}
                    aria-pressed={active && !disabled}
                    onClick={() => onOptionsChange({ imageSize: size })}
                    className={`flex-1 rounded-md px-2 py-1.5 font-mono text-xs font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                      disabled
                        ? 'text-zinc-400 cursor-not-allowed'
                        : active
                          ? 'bg-white text-zinc-950 shadow-xs cursor-pointer'
                          : 'text-zinc-600 hover:text-zinc-950 cursor-pointer'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Raw Smartphone Physics Guardrails */}
        <div className="flex flex-wrap gap-x-6 gap-y-2.5 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-zinc-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={options.strictReferenceLock}
              onChange={(e) => onOptionsChange({ strictReferenceLock: e.target.checked })}
              className="h-4 w-4 rounded border-zinc-300 text-blue-600 focus:ring-blue-600"
            />
            <span>
              {locale === 'zh' ? '嚴格鎖定原圖商品（不美化改圖）' : 'Strict Subject Lock'}
            </span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs text-zinc-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={options.deepDepthOfField}
              onChange={(e) => onOptionsChange({ deepDepthOfField: e.target.checked })}
              className="h-4 w-4 rounded border-zinc-300 text-blue-600 focus:ring-blue-600"
            />
            <span>
              {locale === 'zh' ? '手機 26mm 廣角＋深景深（關掉單眼散景）' : '26mm Wide + Deep DOF (No Bokeh)'}
            </span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs text-zinc-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={options.rawUnstagedRealism}
              onChange={(e) => onOptionsChange({ rawUnstagedRealism: e.target.checked })}
              className="h-4 w-4 rounded border-zinc-300 text-blue-600 focus:ring-blue-600"
            />
            <span>
              {locale === 'zh' ? 'LINE／脆文隨手拍構圖＋日常雜物' : 'Raw LINE/Threads Framing + Clutter'}
            </span>
          </label>
        </div>
      </div>
    </section>
  );
}
