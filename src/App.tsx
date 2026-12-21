import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Check, Copy, Loader2 } from 'lucide-react';
import { GalleryStrip } from './components/GalleryStrip';
import { LightboxModal } from './components/LightboxModal';
import { ProductUploadPanel } from './components/ProductUploadPanel';
import { SceneVariablesForm } from './components/SceneVariablesForm';
import {
  StudioPreviewStage,
  type GeneratedPhotoRecord,
  type PreviewTab,
} from './components/StudioPreviewStage';
import { StylePresetSelector } from './components/StylePresetSelector';
import {
  fetchUrlAsImageAsset,
  readFileAsImageAsset,
  type LoadedImageAsset,
} from './lib/imageUtils';
import {
  SAMPLE_PRODUCT_ASSETS,
  applyStylePreset,
  autoCleanAiWords,
  buildApiPayload,
  compileFullPromptText,
  compilePromptModules,
  createInitialVariables,
  detectAiTriggerWords,
  getPresetById,
  isPresetModified,
  validateGenerationInput,
  type RealismOptions,
  type SceneVariables,
  type StylePresetId,
  type ValidationResult,
} from './lib/promptEngine';

const DEFAULT_OPTIONS: RealismOptions = {
  strictReferenceLock: true,
  deepDepthOfField: true,
  rawUnstagedRealism: true,
  aspectRatio: '3:4',
  imageSize: '2K',
  model: 'gemini-nano-banana-3',
};

const INITIAL_SHOWCASE_RECORD: GeneratedPhotoRecord = {
  id: 'showcase-street-tote',
  imageUrl: SAMPLE_PRODUCT_ASSETS.toteTokyoResultUrl,
  referenceImageUrl: SAMPLE_PRODUCT_ASSETS.toteProductUrl,
  presetId: 'street-carry',
  presetNameEn: 'Street & Commute',
  presetNameZh: '逛街／通勤實拿',
  modelUsed: 'gemini-nano-banana-3',
  aspectRatio: '3:4',
  imageSize: '2K',
  createdAt: 'Sample',
  isSampleShowcase: true,
  compiledPrompt: compileFullPromptText(
    createInitialVariables('street-carry'),
    DEFAULT_OPTIONS
  ),
};

export default function App() {
  const [locale, setLocale] = useState<'zh' | 'en'>(() => {
    try {
      const saved = window.localStorage.getItem('candid_studio_locale');
      return saved === 'en' ? 'en' : 'zh';
    } catch {
      return 'zh';
    }
  });

  const [selectedPresetId, setSelectedPresetId] = useState<StylePresetId>('casual-cafe');
  const [variables, setVariables] = useState<SceneVariables>(() =>
    createInitialVariables('casual-cafe')
  );
  const [options, setOptions] = useState<RealismOptions>(DEFAULT_OPTIONS);
  const [syncPulseKey, setSyncPulseKey] = useState(0);

  const [referenceImage, setReferenceImage] = useState<LoadedImageAsset | null>({
    dataUrl: SAMPLE_PRODUCT_ASSETS.toteProductUrl,
    base64: '',
    mimeType: 'image/jpeg',
    filename: 'sample_quilted_bow_tote.jpg',
  });
  const [isSampleLoaded, setIsSampleLoaded] = useState(true);

  const [activeTab, setActiveTab] = useState<PreviewTab>('result');
  const [records, setRecords] = useState<GeneratedPhotoRecord[]>([INITIAL_SHOWCASE_RECORD]);
  const [activeRecordId, setActiveRecordId] = useState<string>(INITIAL_SHOWCASE_RECORD.id);
  const [lightboxRecord, setLightboxRecord] = useState<GeneratedPhotoRecord | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<ValidationResult['errors']>({});
  const [copiedCtaPrompt, setCopiedCtaPrompt] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem('candid_studio_locale', locale);
    } catch {
      // Ignore storage errors
    }
  }, [locale]);

  useEffect(() => {
    if (!isGenerating) {
      setElapsedSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isGenerating]);

  const presetModified = useMemo(
    () => isPresetModified(variables, selectedPresetId),
    [variables, selectedPresetId]
  );

  const detectedAiWords = useMemo(
    () => detectAiTriggerWords(variables),
    [variables]
  );

  const promptModules = useMemo(
    () => compilePromptModules(variables, options),
    [variables, options]
  );

  const fullPromptText = useMemo(
    () => compileFullPromptText(variables, options),
    [variables, options]
  );

  const apiPayload = useMemo(
    () =>
      buildApiPayload(
        variables,
        selectedPresetId,
        referenceImage?.filename ?? 'user_uploaded_product.jpg',
        options
      ),
    [variables, selectedPresetId, referenceImage?.filename, options]
  );

  const activeRecord = useMemo(
    () => records.find((r) => r.id === activeRecordId) ?? records[0],
    [records, activeRecordId]
  );

  const handleSelectPreset = (presetId: StylePresetId) => {
    const preset = getPresetById(presetId);
    setSelectedPresetId(presetId);
    setVariables((prev) => applyStylePreset(prev, presetId));
    setOptions((prev) => ({
      ...prev,
      aspectRatio: preset.recommendedAspectRatio,
    }));
    setSyncPulseKey((k) => k + 1);
    setValidationErrors((prev) => ({
      ...prev,
      placement_and_angle: undefined,
      scene_context: undefined,
      lighting_condition: undefined,
    }));
  };

  const handleResetPreset = () => {
    setVariables((prev) => applyStylePreset(prev, selectedPresetId));
    setSyncPulseKey((k) => k + 1);
  };

  const handleCleanAiWords = () => {
    setVariables((prev) => autoCleanAiWords(prev));
    setSyncPulseKey((k) => k + 1);
  };

  const handleVariableChange = <K extends keyof SceneVariables>(
    field: K,
    value: SceneVariables[K]
  ) => {
    setVariables((prev) => ({ ...prev, [field]: value }));
    if (
      field === 'placement_and_angle' ||
      field === 'scene_context' ||
      field === 'lighting_condition'
    ) {
      setValidationErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleOptionsChange = (patch: Partial<RealismOptions>) => {
    setOptions((prev) => ({ ...prev, ...patch }));
  };

  const handleFileSelected = async (file: File) => {
    setAnalyzeError(null);
    setGenerationError(null);
    try {
      const loaded = await readFileAsImageAsset(file);
      setReferenceImage(loaded);
      setIsSampleLoaded(false);
      setVariables((prev) => ({ ...prev, product_details: '' }));
      setValidationErrors((prev) => ({ ...prev, referenceImage: undefined }));
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'Unable to read image file.');
    }
  };

  const handleLoadSample = () => {
    setAnalyzeError(null);
    setGenerationError(null);
    setReferenceImage({
      dataUrl: SAMPLE_PRODUCT_ASSETS.toteProductUrl,
      base64: '',
      mimeType: 'image/jpeg',
      filename: 'sample_quilted_bow_tote.jpg',
    });
    setIsSampleLoaded(true);
    setVariables((prev) => ({ ...prev, product_details: '' }));
    setValidationErrors((prev) => ({ ...prev, referenceImage: undefined }));
  };

  const handleClearImage = () => {
    setReferenceImage(null);
    setIsSampleLoaded(false);
    setAnalyzeError(null);
  };

  const ensureReferenceAssetBase64 = async (): Promise<LoadedImageAsset> => {
    if (!referenceImage) {
      throw new Error('No reference product image selected.');
    }
    if (referenceImage.base64) {
      return referenceImage;
    }
    const fetched = await fetchUrlAsImageAsset(
      referenceImage.dataUrl,
      referenceImage.filename
    );
    setReferenceImage(fetched);
    return fetched;
  };

  const handleAnalyzeProduct = async () => {
    if (!referenceImage) return;
    setIsAnalyzing(true);
    setAnalyzeError(null);
    try {
      const asset = await ensureReferenceAssetBase64();
      const response = await fetch('/api/analyze-product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: asset.base64,
          mimeType: asset.mimeType,
        }),
      });
      const data = (await response.json()) as {
        productDetails?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || `Analysis failed (${response.status}).`);
      }
      if (data.productDetails) {
        setVariables((prev) => ({
          ...prev,
          product_details: data.productDetails ?? prev.product_details,
        }));
      }
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'Product analysis failed.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCopyPromptForChat = async () => {
    try {
      await navigator.clipboard.writeText(fullPromptText);
      setCopiedCtaPrompt(true);
      window.setTimeout(() => setCopiedCtaPrompt(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleGenerate = async () => {
    const validation = validateGenerationInput(Boolean(referenceImage), variables, locale);
    if (!validation.valid) {
      setValidationErrors(validation.errors);
      return;
    }

    setValidationErrors({});
    setGenerationError(null);
    setActiveTab('result');
    setIsGenerating(true);

    try {
      const asset = await ensureReferenceAssetBase64();
      const response = await fetch('/api/generate-lifestyle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: asset.base64,
          mimeType: asset.mimeType,
          preset_id: selectedPresetId,
          variables,
          constraints: {
            strict_reference_lock: options.strictReferenceLock,
            deep_depth_of_field: options.deepDepthOfField,
            raw_unstaged_realism: options.rawUnstagedRealism,
            preserve_branding_and_labels: true,
          },
          compiledPrompt: fullPromptText,
          aspectRatio: options.aspectRatio,
          imageSize: options.imageSize,
          model: options.model,
        }),
      });

      const data = (await response.json()) as {
        imageUrl?: string;
        modelUsed?: string;
        appliedPrompt?: string;
        error?: string;
      };

      if (!response.ok || !data.imageUrl) {
        throw new Error(data.error || `Generation failed (${response.status}).`);
      }

      const activePreset = getPresetById(selectedPresetId);
      const now = new Date();
      const timestamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const newRecord: GeneratedPhotoRecord = {
        id: `${Date.now()}`,
        imageUrl: data.imageUrl,
        referenceImageUrl: asset.dataUrl,
        presetId: selectedPresetId,
        presetNameEn: activePreset.nameEn,
        presetNameZh: activePreset.nameZh,
        modelUsed: data.modelUsed ?? options.model,
        aspectRatio: options.aspectRatio,
        imageSize: options.model === 'gemini-nano-banana-3' ? options.imageSize : undefined,
        createdAt: timestamp,
        isSampleShowcase: false,
        compiledPrompt: data.appliedPrompt ?? fullPromptText,
      };

      setRecords((prev) => [newRecord, ...prev]);
      setActiveRecordId(newRecord.id);
    } catch (err) {
      setGenerationError(
        err instanceof Error ? err.message : 'Unable to generate lifestyle photograph.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950 flex flex-col">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-5 sm:px-8 py-3.5">
          <a
            href="#studio-top"
            className="font-editorial text-xl font-semibold tracking-tight text-zinc-950 whitespace-nowrap shrink-0"
          >
            Candid Studio
          </a>

          <nav
            aria-label={locale === 'zh' ? '主導覽列' : 'Primary navigation'}
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600"
          >
            <a
              href="#product-input"
              className="hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0"
            >
              {locale === 'zh' ? '參考商品圖' : 'Product'}
            </a>
            <a
              href="#style-presets"
              className="hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0"
            >
              {locale === 'zh' ? '接地氣場景' : 'Presets'}
            </a>
            <button
              type="button"
              onClick={() => {
                setActiveTab('prompt');
                document.getElementById('studio-workspace')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {locale === 'zh' ? 'Prompt 模組' : 'Prompt'}
            </button>
            <a
              href="#session-gallery"
              className="hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0"
            >
              {locale === 'zh' ? '拍攝底片室' : 'Gallery'}
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg bg-zinc-950 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {locale === 'zh' ? '上傳商品圖' : 'Upload Product'}
            </button>
          </div>
        </div>
      </header>

      <main
        id="studio-top"
        className="mx-auto w-full max-w-[1360px] flex-1 px-5 sm:px-8 py-8 sm:py-10 space-y-10"
      >
        {/* Editorial Intro & Language Switch Toolbar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-200 pb-6">
          <div className="max-w-3xl space-y-2">
            <p className="text-xs font-medium text-zinc-500">
              {locale === 'zh'
                ? '去 AI 感真手機隨手拍 · 26mm 廣角深景深 · LINE / Threads 脆文實拍模板'
                : 'De-AI Raw Smartphone Snapshot · 26mm Deep Depth of Field · Unstyled Everyday Realism'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950">
              {locale === 'zh'
                ? '拿掉網美濾鏡，像路人隨手用手機拍的真實商品實拍'
                : 'Raw, unedited smartphone product snapshots without AI gloss'}
            </h1>
          </div>

          <div
            role="group"
            aria-label="Language switcher"
            className="inline-flex items-center self-start md:self-auto rounded-lg bg-zinc-200/70 p-1"
          >
            <button
              type="button"
              aria-pressed={locale === 'zh'}
              onClick={() => setLocale('zh')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                locale === 'zh'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              繁體中文
            </button>
            <button
              type="button"
              aria-pressed={locale === 'en'}
              onClick={() => setLocale('en')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                locale === 'en'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Main 2-Column Studio Workspace */}
        <div
          id="studio-workspace"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start"
        >
          {/* Left Column: Controls & Style Preset Selector */}
          <div className="lg:col-span-7 min-w-0 space-y-9">
            <ProductUploadPanel
              referenceImage={referenceImage}
              isSampleLoaded={isSampleLoaded}
              isAnalyzing={isAnalyzing}
              analyzeError={analyzeError}
              validationError={validationErrors.referenceImage}
              locale={locale}
              fileInputRef={fileInputRef}
              onFileSelected={handleFileSelected}
              onLoadSample={handleLoadSample}
              onClearImage={handleClearImage}
              onAnalyzeProduct={handleAnalyzeProduct}
            />

            <div className="border-t border-zinc-200 pt-8">
              <StylePresetSelector
                selectedPresetId={selectedPresetId}
                isModified={presetModified}
                locale={locale}
                onSelectPreset={handleSelectPreset}
                onResetPreset={handleResetPreset}
              />
            </div>

            <div className="border-t border-zinc-200 pt-8">
              <SceneVariablesForm
                variables={variables}
                options={options}
                detectedAiWords={detectedAiWords}
                syncPulseKey={syncPulseKey}
                validationErrors={validationErrors}
                locale={locale}
                onVariableChange={handleVariableChange}
                onOptionsChange={handleOptionsChange}
                onCleanAiWords={handleCleanAiWords}
              />
            </div>

            {/* Primary Action Bar (Copy Prompt for Gemini Chat + Direct API Generate) */}
            <div className="border-t border-zinc-200 pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs text-zinc-500">
                <span className="font-medium text-zinc-800">
                  {options.model === 'gemini-nano-banana-3' ? 'Nano Banana 3' : 'Flash Lite Image'}
                </span>
                <span aria-hidden="true" className="mx-1.5">
                  ·
                </span>
                <span className="font-mono tabular-nums">
                  26mm Deep DOF · {options.aspectRatio}
                  {options.model === 'gemini-nano-banana-3' ? ` · ${options.imageSize}` : ''}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyPromptForChat}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm font-medium text-zinc-900 hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  {copiedCtaPrompt ? (
                    <Check className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {copiedCtaPrompt
                      ? locale === 'zh'
                        ? '已複製完整 Prompt'
                        : 'Prompt Copied'
                      : locale === 'zh'
                        ? '複製給 Gemini 對話'
                        : 'Copy Prompt'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={handleGenerate}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>
                        {locale === 'zh' ? `生成實拍照中 (${elapsedSeconds}s)…` : `Generating (${elapsedSeconds}s)…`}
                      </span>
                    </>
                  ) : (
                    <>
                      <Camera className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {locale === 'zh' ? '生成手機隨手拍' : 'Generate Snapshot'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Sticky Result Stage, Prompt Modules, API JSON */}
          <div className="lg:col-span-5 min-w-0">
            <StudioPreviewStage
              activeTab={activeTab}
              activeRecord={activeRecord}
              currentReferenceUrl={referenceImage?.dataUrl ?? null}
              promptModules={promptModules}
              fullPromptText={fullPromptText}
              apiPayload={apiPayload}
              isGenerating={isGenerating}
              elapsedSeconds={elapsedSeconds}
              generationError={generationError}
              locale={locale}
              onTabChange={setActiveTab}
              onRegenerate={handleGenerate}
              onOpenLightbox={setLightboxRecord}
            />
          </div>
        </div>

        {/* Bottom Section: Session Contact Sheet */}
        <GalleryStrip
          records={records}
          activeRecordId={activeRecord.id}
          locale={locale}
          onSelectRecord={(record) => {
            setActiveRecordId(record.id);
            setActiveTab('result');
          }}
        />
      </main>

      <footer className="border-t border-zinc-200 bg-white mt-12">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-5 sm:px-8 py-5 text-xs text-zinc-500">
          <span>Candid Studio</span>
          <span>
            {locale === 'zh'
              ? '去 AI 感手機實拍工作台 · 26mm 深景深與客觀參考圖鎖定'
              : 'Raw Smartphone Product Snapshot Studio · 26mm Deep DOF & Subject Lock'}
          </span>
        </div>
      </footer>

      <LightboxModal
        record={lightboxRecord}
        locale={locale}
        onClose={() => setLightboxRecord(null)}
      />
    </div>
  );
}
