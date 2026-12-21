export type StylePresetId =
  | 'casual-cafe'
  | 'everyday-home'
  | 'street-carry'
  | 'retail-shelf';

export type AspectRatioOption = '3:4' | '1:1' | '4:5' | '16:9';
export type ImageSizeOption = '1K' | '2K' | '4K';
export type ImageModelOption = 'gemini-nano-banana-3' | 'gemini-3.1-flash-lite-image';

export interface SceneVariables {
  product_details: string;
  placement_and_angle: string;
  scene_context: string;
  lighting_condition: string;
}

export interface StylePreset {
  id: StylePresetId;
  code: string;
  nameEn: string;
  nameZh: string;
  useCaseZh: string;
  useCaseEn: string;
  shortDescEn: string;
  shortDescZh: string;
  thumbnail: string;
  recommendedAspectRatio: AspectRatioOption;
  cameraCue: string;
  variables: Pick<
    SceneVariables,
    'placement_and_angle' | 'scene_context' | 'lighting_condition'
  >;
}

export interface RealismOptions {
  strictReferenceLock: boolean;
  deepDepthOfField: boolean;
  rawUnstagedRealism: boolean;
  aspectRatio: AspectRatioOption;
  imageSize: ImageSizeOption;
  model: ImageModelOption;
}

export interface PromptModuleSection {
  key: 'subject' | 'framing' | 'environment' | 'physics';
  heading: string;
  headingZh: string;
  content: string;
}

export interface DeAiWordRule {
  id: string;
  avoidDisplay: string;
  patterns: RegExp[];
  replacement: string;
  recommendDisplay: string;
  reasonZh: string;
  reasonEn: string;
}

export interface DetectedAiWord {
  ruleId: string;
  matchedTerm: string;
  field: keyof SceneVariables;
  replacement: string;
}

export interface ApiGenerationPayload {
  reference_image: string;
  model: ImageModelOption;
  preset_id: StylePresetId;
  preset_modified: boolean;
  aspect_ratio: AspectRatioOption;
  image_size?: ImageSizeOption;
  prompt_template: string;
  variables: SceneVariables;
  constraints: {
    strict_reference_lock: boolean;
    deep_depth_of_field: boolean;
    raw_unstaged_realism: boolean;
  };
}

export const SAMPLE_PRODUCT_ASSETS = {
  toteProductUrl: '/src/assets/images/sample_product_tote_1797816680713.jpg',
  toteTokyoResultUrl: '/src/assets/images/sample_result_tokyo_tote_1797816676020.jpg',
  toteProductName: 'Quilted Bow Tote',
  toteProductDetails:
    'black quilted nylon tote bag with diamond stitching and a white patterned ribbon tied to the top handles',
} as const;

export const DE_AI_WORD_RULES: DeAiWordRule[] = [
  {
    id: 'aesthetic-adjectives',
    avoidDisplay: 'minimalist, serene, aesthetic',
    patterns: [/\bminimalist\b/gi, /\bserene\b/gi, /\baesthetic\b/gi, /\bpinterest\b/gi],
    replacement: 'ordinary everyday unstyled',
    recommendDisplay: 'ordinary, everyday, lived-in, unstyled',
    reasonZh: '拿掉網美審美詞，避免畫面變成樣品屋或型錄。',
    reasonEn: 'Removes catalog buzzwords that trigger staged showroom looks.',
  },
  {
    id: 'cinematic-light',
    avoidDisplay: 'soft diffused morning sunlight, golden hour',
    patterns: [
      /\bsoft diffused morning sunlight\b/gi,
      /\bdiffused morning sunlight\b/gi,
      /\bgolden[- ]hour\b/gi,
      /\bdelicate shadow lines\b/gi,
    ],
    replacement: 'flat overcast daylight',
    recommendDisplay: 'flat overcast daylight / plain indoor overhead ceiling light',
    reasonZh: '改用普通室內頂燈或陰天平光，避免過度戲劇光影。',
    reasonEn: 'Uses plain everyday indoor or overcast light instead of cinematic beams.',
  },
  {
    id: 'dslr-bokeh',
    avoidDisplay: 'organic background blur, shallow DOF, bokeh',
    patterns: [
      /\borganic background blur\b/gi,
      /\bshallow depth of field\b/gi,
      /\bshallow dof\b/gi,
      /\bcreamy bokeh\b/gi,
      /\bbokeh\b/gi,
    ],
    replacement: 'deep depth of field on a 26mm smartphone wide lens',
    recommendDisplay: 'deep depth of field, 26mm smartphone wide lens',
    reasonZh: '關掉單眼大光圈散景，保留手機廣角清晰的背景層次。',
    reasonEn: 'Disables DSLR portrait blur so backgrounds stay realistic like a phone.',
  },
  {
    id: 'editorial-grading',
    avoidDisplay: 'natural color grading, editorial, studio',
    patterns: [
      /\bnatural color grading\b/gi,
      /\beditorial\b/gi,
      /\bcinematic\b/gi,
      /\bluxury\b/gi,
    ],
    replacement: 'raw ungraded unedited phone snapshot',
    recommendDisplay: 'raw ungraded colors, unedited phone snapshot, casual LINE/Threads photo',
    reasonZh: '保留未調色直出手機色彩，更像傳給朋友或發脆文的實拍。',
    reasonEn: 'Keeps flat ungraded phone color instead of magazine retouching.',
  },
  {
    id: 'vague-details',
    avoidDisplay: 'subtle household details, sheer linen curtains, matte plaster',
    patterns: [
      /\bsubtle household details\b/gi,
      /\bsheer linen curtains\b/gi,
      /\bmatte textured plaster\b/gi,
      /\bmatte plaster\b/gi,
    ],
    replacement: 'plastic cup, paper napkin, power cord, folded jacket',
    recommendDisplay: '直接點名普通雜物：plastic cup, napkin, tiled floor, folded jacket, charging cable',
    reasonZh: '用具體日常雜物取代抽象居家形容詞，立刻增加生活真實感。',
    reasonEn: 'Names mundane everyday clutter instead of abstract interior terms.',
  },
];

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'casual-cafe',
    code: 'A',
    nameEn: 'Casual Cafe Table',
    nameZh: '普通餐桌／咖啡廳',
    useCaseZh: '最泛用',
    useCaseEn: 'Most versatile',
    shortDescEn: 'Worn cafe table, half-drunk plastic iced cup, paper napkin, 45° seated POV',
    shortDescZh: '略帶使用痕跡的普通木桌或美耐板桌，旁有喝一半的冰飲杯與紙巾',
    thumbnail: '/src/assets/images/preset_raw_cafe_1797819397037.jpg',
    recommendedAspectRatio: '3:4',
    cameraCue: '26mm · 45° Seated POV · Deep DOF',
    variables: {
      placement_and_angle:
        'The product is casually set down on an ordinary cafe table, shot from a slightly high 45-degree seated POV.',
      scene_context:
        'A casual local cafe or brunch spot with a slightly worn laminate or wooden table, a half-drunk iced drink in a plastic or glass cup, a napkin, and ordinary chairs/customers faintly visible in the background.',
      lighting_condition:
        'Mixed indoor overhead ceiling lights and flat window daylight, slight shadows.',
    },
  },
  {
    id: 'everyday-home',
    code: 'B',
    nameEn: 'Everyday Home',
    nameZh: '家裡隨手拍開箱',
    useCaseZh: '真實台日居家感',
    useCaseEn: 'Real home unboxing',
    shortDescEn: 'Plain bedsheet or desk, drywall, charging cable & folded jacket at frame edge',
    shortDescZh: '素色床單或普通書桌，邊角帶到充電線、摺疊外套與日常白牆吸頂燈',
    thumbnail: '/src/assets/images/preset_raw_home_1797819397009.jpg',
    recommendedAspectRatio: '3:4',
    cameraCue: '26mm · Downward Standing POV · Ceiling Light',
    variables: {
      placement_and_angle:
        'The product is resting casually on a plain bedsheet or an ordinary desk/chair, photographed from a quick downward standing angle.',
      scene_context:
        'An ordinary everyday bedroom or living room corner with normal painted drywall, a power cord, a folded jacket, or everyday clutter partially cropped at the edge of the frame.',
      lighting_condition:
        'Plain indoor white/neutral room ceiling light or overcast window light, slightly flat contrast.',
    },
  },
  {
    id: 'street-carry',
    code: 'C',
    nameEn: 'Street & Commute',
    nameZh: '逛街／通勤實拿',
    useCaseZh: '服飾、包款專用',
    useCaseEn: 'Apparel & bags',
    shortDescEn: 'Held mid-step on an ordinary Taiwanese/Japanese sidewalk or tiled arcade',
    shortDescZh: '手提或肩背從脖子以下裁切，背景為普通台日騎樓、人行道與路人',
    thumbnail: '/src/assets/images/preset_raw_street_1797819399971.jpg',
    recommendedAspectRatio: '3:4',
    cameraCue: '26mm · Mid-Step Handheld · Overcast',
    variables: {
      placement_and_angle:
        "Held casually by a person's hand or worn on the shoulder, cropped from the neck down, snapped mid-step or while waiting.",
      scene_context:
        'An ordinary Taiwanese or Japanese city sidewalk, tiled arcade, or store interior with everyday street signs, gray pavement, and passersby in normal clothes.',
      lighting_condition:
        'Flat, slightly overcast outdoor daylight without harsh cinematic sunbeams.',
    },
  },
  {
    id: 'retail-shelf',
    code: 'D',
    nameEn: 'Retail Store Find',
    nameZh: '實體店面／貨架',
    useCaseZh: '代購挖寶神角度',
    useCaseEn: 'In-store shopper POV',
    shortDescEn: 'Held up at chest level in front of clothing racks under bright store LEDs',
    shortDescZh: '單手在衣架或貨架前舉起快拍，明亮偏冷的商場日光燈實拍感',
    thumbnail: '/src/assets/images/preset_raw_retail_1797819397825.jpg',
    recommendedAspectRatio: '3:4',
    cameraCue: '26mm · Chest-Level Snap · Retail LED',
    variables: {
      placement_and_angle:
        'Held up briefly in one hand in front of a store display, snapped quickly at chest level.',
      scene_context:
        'Inside a bright retail shop or department store corner with clothing racks, price tags blurred out, and other merchandise visible on shelves behind.',
      lighting_condition:
        'Bright, slightly cool overhead retail fluorescent/LED store lighting.',
    },
  },
];

export const CORE_PROMPT_TEMPLATE = `[Subject Lock]
A raw, unedited smartphone snapshot of the exact product shown in the reference image. Strictly preserve the exact color, material, stitching, text, logo, proportions, and every detail of the product from the reference image without beautifying or redesigning it.

[Candid Framing & Placement]
{placement_and_angle}
Slightly off-center, casual handheld framing as if quickly snapped by a regular person to send to a friend on LINE or post on Threads. Not symmetrically staged.

[Ordinary Environment & Imperfect Details]
{scene_context}
Include mundane, lived-in everyday details in the background so it feels like a real unstyled space rather than an interior design magazine.

[Raw Smartphone Physics & Lighting]
Shot on a standard iPhone rear camera (26mm wide lens). Deep depth of field where the background stays mostly clear and recognizable, NOT creamy DSLR bokeh. {lighting_condition} Natural, slightly flat ungraded colors, subtle sensor grain in the shadows, mild handheld imperfection. Avoid golden-hour drama, studio lighting, minimalist aesthetic styling, Pinterest perfection, airbrushed textures, or commercial ad composition. No text, watermarks, or borders.`;

export function getPresetById(presetId: StylePresetId): StylePreset {
  return STYLE_PRESETS.find((preset) => preset.id === presetId) ?? STYLE_PRESETS[0];
}

export function createInitialVariables(presetId: StylePresetId = 'casual-cafe'): SceneVariables {
  const preset = getPresetById(presetId);
  return {
    product_details: '',
    ...preset.variables,
  };
}

/**
 * Applies a chosen grounded style preset while preserving `product_details`.
 */
export function applyStylePreset(
  currentVariables: SceneVariables,
  presetId: StylePresetId
): SceneVariables {
  const preset = getPresetById(presetId);
  return {
    product_details: currentVariables.product_details,
    placement_and_angle: preset.variables.placement_and_angle,
    scene_context: preset.variables.scene_context,
    lighting_condition: preset.variables.lighting_condition,
  };
}

/**
 * Checks whether the user has manually edited any scene variable away from the active preset.
 */
export function isPresetModified(
  variables: SceneVariables,
  presetId: StylePresetId
): boolean {
  const preset = getPresetById(presetId);
  return (
    variables.placement_and_angle.trim() !== preset.variables.placement_and_angle.trim() ||
    variables.scene_context.trim() !== preset.variables.scene_context.trim() ||
    variables.lighting_condition.trim() !== preset.variables.lighting_condition.trim()
  );
}

const NEGATION_PREFIX_RE = /\b(?:no|not|without|avoid|avoiding|never)\s+(?:\w+\s+){0,3}$/i;

function isNegatedAt(text: string, matchIndex: number): boolean {
  const lookbehindStart = Math.max(0, matchIndex - 32);
  const prefix = text.slice(lookbehindStart, matchIndex);
  return NEGATION_PREFIX_RE.test(prefix);
}

/**
 * Scans user-edited variables for Pinterest / magazine / DSLR buzzwords that make outputs look AI-generated.
 */
export function detectAiTriggerWords(variables: SceneVariables): DetectedAiWord[] {
  const fields: (keyof SceneVariables)[] = [
    'product_details',
    'placement_and_angle',
    'scene_context',
    'lighting_condition',
  ];
  const findings: DetectedAiWord[] = [];
  const seen = new Set<string>();

  for (const field of fields) {
    const value = variables[field];
    if (!value) continue;

    for (const rule of DE_AI_WORD_RULES) {
      for (const pattern of rule.patterns) {
        const regex = new RegExp(pattern.source, pattern.flags);
        let match: RegExpExecArray | null;
        while ((match = regex.exec(value)) !== null) {
          if (isNegatedAt(value, match.index)) {
            continue;
          }
          const matchedTerm = match[0];
          const dedupeKey = `${field}:${matchedTerm.toLowerCase()}`;
          if (!seen.has(dedupeKey)) {
            seen.add(dedupeKey);
            findings.push({
              ruleId: rule.id,
              matchedTerm,
              field,
              replacement: rule.replacement,
            });
          }
        }
      }
    }
  }

  return findings;
}

/**
 * Replaces detected Pinterest / DSLR buzzwords across all variables with raw smartphone equivalents.
 */
export function autoCleanAiWords(variables: SceneVariables): SceneVariables {
  const cleanField = (text: string): string => {
    let next = text;
    for (const rule of DE_AI_WORD_RULES) {
      for (const pattern of rule.patterns) {
        const regex = new RegExp(pattern.source, pattern.flags);
        next = next.replace(regex, (matched, ...args) => {
          const offset = args[args.length - 2] as number;
          const full = args[args.length - 1] as string;
          if (typeof offset === 'number' && typeof full === 'string' && isNegatedAt(full, offset)) {
            return matched;
          }
          return rule.replacement;
        });
      }
    }
    return next.replace(/\s{2,}/g, ' ').trim();
  };

  return {
    product_details: cleanField(variables.product_details),
    placement_and_angle: cleanField(variables.placement_and_angle),
    scene_context: cleanField(variables.scene_context),
    lighting_condition: cleanField(variables.lighting_condition),
  };
}

/**
 * Builds the 4 De-AI'd Raw Smartphone Snapshot prompt modules.
 */
export function compilePromptModules(
  variables: SceneVariables,
  options: RealismOptions
): PromptModuleSection[] {
  const objectiveProduct = variables.product_details.trim();
  const placement =
    variables.placement_and_angle.trim() ||
    'The product is casually placed in an everyday setting, photographed from a quick natural handheld angle.';
  const scene =
    variables.scene_context.trim() ||
    'An ordinary lived-in everyday environment with normal background objects.';
  const lighting =
    variables.lighting_condition.trim() ||
    'Plain indoor overhead ceiling light or flat overcast daylight.';

  const subjectIntro = objectiveProduct
    ? `A raw, unedited smartphone snapshot of the exact product shown in the reference image (${objectiveProduct}).`
    : 'A raw, unedited smartphone snapshot of the exact product shown in the reference image.';

  const subjectLock = options.strictReferenceLock
    ? `${subjectIntro} Strictly preserve the exact color, material, stitching, text, logo, proportions, and every detail of the product from the reference image without beautifying or redesigning it.`
    : `${subjectIntro} Keep the product design, proportions, and recognizable details faithful to the reference image.`;

  const framingText = options.rawUnstagedRealism
    ? `${placement}\nSlightly off-center, casual handheld framing as if quickly snapped by a regular person to send to a friend on LINE or post on Threads. Not symmetrically staged.`
    : `${placement}\nCasual handheld framing with natural everyday composition.`;

  const environmentText = options.rawUnstagedRealism
    ? `${scene}\nInclude mundane, lived-in everyday details in the background so it feels like a real unstyled space rather than an interior design magazine.`
    : scene;

  const lensLine = options.deepDepthOfField
    ? 'Shot on a standard iPhone rear camera (26mm wide lens). Deep depth of field where the background stays mostly clear and recognizable, NOT creamy DSLR bokeh.'
    : 'Shot on a standard iPhone rear camera (26mm wide lens) with natural everyday focus.';

  const rawTail = options.rawUnstagedRealism
    ? 'Natural, slightly flat ungraded colors, subtle sensor grain in the shadows, mild handheld imperfection. Avoid golden-hour drama, studio lighting, minimalist aesthetic styling, Pinterest perfection, airbrushed textures, or commercial ad composition. No text, watermarks, or borders.'
    : 'Natural ungraded smartphone colors with authentic everyday lighting. No text, watermarks, or borders.';

  const physicsText = `${lensLine} ${lighting} ${rawTail}`;

  return [
    {
      key: 'subject',
      heading: '[Subject Lock]',
      headingZh: '原圖商品鎖定（不美化、不改設計）',
      content: subjectLock,
    },
    {
      key: 'framing',
      heading: '[Candid Framing & Placement]',
      headingZh: '隨手取景與擺放角度（LINE / Threads 感）',
      content: framingText,
    },
    {
      key: 'environment',
      heading: '[Ordinary Environment & Imperfect Details]',
      headingZh: '接地氣日常環境與真實雜物',
      content: environmentText,
    },
    {
      key: 'physics',
      heading: '[Raw Smartphone Physics & Lighting]',
      headingZh: '26mm 深景深手機物理特性與平光約束',
      content: physicsText,
    },
  ];
}

export function compileFullPromptText(
  variables: SceneVariables,
  options: RealismOptions
): string {
  const modules = compilePromptModules(variables, options);
  return modules.map((m) => `${m.heading}\n${m.content}`).join('\n\n');
}

export function buildApiPayload(
  variables: SceneVariables,
  presetId: StylePresetId,
  referenceFilename: string,
  options: RealismOptions
): ApiGenerationPayload {
  const payload: ApiGenerationPayload = {
    reference_image: referenceFilename || 'user_uploaded_product.jpg',
    model: options.model,
    preset_id: presetId,
    preset_modified: isPresetModified(variables, presetId),
    aspect_ratio: options.aspectRatio,
    prompt_template: CORE_PROMPT_TEMPLATE,
    variables: { ...variables },
    constraints: {
      strict_reference_lock: options.strictReferenceLock,
      deep_depth_of_field: options.deepDepthOfField,
      raw_unstaged_realism: options.rawUnstagedRealism,
    },
  };

  if (options.model === 'gemini-nano-banana-3') {
    payload.image_size = options.imageSize;
  }

  return payload;
}

export interface ValidationResult {
  valid: boolean;
  errors: {
    referenceImage?: string;
    placement_and_angle?: string;
    scene_context?: string;
    lighting_condition?: string;
  };
}

export function validateGenerationInput(
  hasReferenceImage: boolean,
  variables: SceneVariables,
  locale: 'zh' | 'en' = 'en'
): ValidationResult {
  const errors: ValidationResult['errors'] = {};

  if (!hasReferenceImage) {
    errors.referenceImage =
      locale === 'zh'
        ? '請先上傳商品原圖，或點擊「使用範例托特包」。'
        : 'Please upload a product photo or load the sample product first.';
  }
  if (!variables.placement_and_angle.trim()) {
    errors.placement_and_angle =
      locale === 'zh'
        ? '請填寫擺放與拍攝角度（placement_and_angle）。'
        : 'Placement and camera angle cannot be empty.';
  }
  if (!variables.scene_context.trim()) {
    errors.scene_context =
      locale === 'zh'
        ? '請填寫日常場景與雜物細節（scene_context）。'
        : 'Scene context cannot be empty.';
  }
  if (!variables.lighting_condition.trim()) {
    errors.lighting_condition =
      locale === 'zh'
        ? '請填寫環境光線條件（lighting_condition）。'
        : 'Lighting condition cannot be empty.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
