export interface ConsistencyVariablesInput {
  product_details?: string;
  placement_and_angle?: string;
  pose_and_interaction?: string;
  scene_context?: string;
  lighting_condition?: string;
  lighting_mood?: string;
}

export interface ConsistencyConstraintsInput {
  strict_reference_lock?: boolean;
  deep_depth_of_field?: boolean;
  raw_unstaged_realism?: boolean;
  preserve_branding_and_labels?: boolean;
}

export interface ServerImageToImageRequest {
  imageBase64: string;
  mimeType?: string;
  preset_id?: string;
  variables?: ConsistencyVariablesInput;
  constraints?: ConsistencyConstraintsInput;
  compiledPrompt?: string;
  aspectRatio?: string;
  imageSize?: string;
  model?: string;
}

export interface BuiltPipelinePrompt {
  finalPrompt: string;
  consistencyLevel: 'strict' | 'balanced';
  appliedDirectives: string[];
}

const REFERENCE_LOCK_DIRECTIVE =
  'REFERENCE IMAGE LOCK (IMAGE-TO-IMAGE CONSISTENCY): Treat the attached input image as the immutable ground-truth product reference. Strictly preserve the exact color, material, stitching, text, logo, proportions, and every detail of the product from the reference image without beautifying or redesigning it.';

const RAW_SMARTPHONE_DIRECTIVE =
  'Shot on a standard iPhone rear camera (26mm wide lens). Deep depth of field where the background stays mostly clear and recognizable, NOT creamy DSLR bokeh.';

const ANTI_AI_GUARDRAIL =
  'Natural, slightly flat ungraded colors, subtle sensor grain in the shadows, mild handheld imperfection. Avoid golden-hour drama, studio lighting, minimalist aesthetic styling, Pinterest perfection, airbrushed textures, or commercial ad composition. No text, watermarks, or borders.';

/**
 * Server-side dynamic image-to-image prompt composer that guarantees
 * strict reference-image subject lock and raw smartphone physics (deep DOF, ungraded colors).
 */
export function buildServerConsistencyPrompt(input: {
  variables?: ConsistencyVariablesInput;
  constraints?: ConsistencyConstraintsInput;
  compiledPrompt?: string;
}): BuiltPipelinePrompt {
  const strictLock = input.constraints?.strict_reference_lock !== false;
  const deepDof = input.constraints?.deep_depth_of_field !== false;
  const rawRealism = input.constraints?.raw_unstaged_realism !== false;

  const appliedDirectives: string[] = [];

  const placement =
    input.variables?.placement_and_angle?.trim() ||
    input.variables?.pose_and_interaction?.trim() ||
    '';
  const scene = input.variables?.scene_context?.trim() || '';
  const lighting =
    input.variables?.lighting_condition?.trim() ||
    input.variables?.lighting_mood?.trim() ||
    'Plain indoor overhead ceiling light or flat overcast daylight.';
  const objectiveProduct = input.variables?.product_details?.trim() || '';

  if (placement && scene) {
    const sections: string[] = [];

    if (strictLock) {
      appliedDirectives.push('strict_reference_lock');
    }

    const subjectLine = objectiveProduct
      ? `A raw, unedited smartphone snapshot of the exact product shown in the reference image (${objectiveProduct}).`
      : 'A raw, unedited smartphone snapshot of the exact product shown in the reference image.';

    sections.push(
      `[Subject Lock]\n${subjectLine} ${
        strictLock
          ? 'Strictly preserve the exact color, material, stitching, text, logo, proportions, and every detail of the product from the reference image without beautifying or redesigning it.'
          : 'Keep the product faithfully matching the attached reference image.'
      }`
    );

    sections.push(
      `[Candid Framing & Placement]\n${placement}${
        rawRealism
          ? '\nSlightly off-center, casual handheld framing as if quickly snapped by a regular person to send to a friend on LINE or post on Threads. Not symmetrically staged.'
          : ''
      }`
    );

    sections.push(
      `[Ordinary Environment & Imperfect Details]\n${scene}${
        rawRealism
          ? '\nInclude mundane, lived-in everyday details in the background so it feels like a real unstyled space rather than an interior design magazine.'
          : ''
      }`
    );

    const physicsParts: string[] = [];
    if (deepDof) {
      physicsParts.push(RAW_SMARTPHONE_DIRECTIVE);
      appliedDirectives.push('deep_depth_of_field');
    }
    physicsParts.push(lighting);
    if (rawRealism) {
      physicsParts.push(ANTI_AI_GUARDRAIL);
      appliedDirectives.push('raw_unstaged_realism');
    }

    sections.push(`[Raw Smartphone Physics & Lighting]\n${physicsParts.join(' ')}`);

    return {
      finalPrompt: sections.join('\n\n'),
      consistencyLevel: strictLock ? 'strict' : 'balanced',
      appliedDirectives,
    };
  }

  const baseCompiled = (input.compiledPrompt || '').trim();
  const prefixParts: string[] = [];

  if (strictLock && !/strictly preserve/i.test(baseCompiled)) {
    prefixParts.push(REFERENCE_LOCK_DIRECTIVE);
    appliedDirectives.push('strict_reference_lock');
  }
  if (deepDof && !/deep depth of field/i.test(baseCompiled)) {
    prefixParts.push(RAW_SMARTPHONE_DIRECTIVE);
    appliedDirectives.push('deep_depth_of_field');
  }

  return {
    finalPrompt: [...prefixParts, baseCompiled].filter(Boolean).join('\n\n'),
    consistencyLevel: strictLock ? 'strict' : 'balanced',
    appliedDirectives,
  };
}

export function validateServerGenerationPayload(body: ServerImageToImageRequest): {
  valid: boolean;
  error?: string;
} {
  if (typeof body?.imageBase64 !== 'string' || body.imageBase64.trim().length < 32) {
    return { valid: false, error: 'Missing or invalid reference product image (imageBase64).' };
  }

  const hasVariables = Boolean(
    body.variables &&
      ((typeof body.variables.placement_and_angle === 'string' &&
        body.variables.placement_and_angle.trim().length > 0) ||
        (typeof body.variables.pose_and_interaction === 'string' &&
          body.variables.pose_and_interaction.trim().length > 0)) &&
      typeof body.variables.scene_context === 'string' &&
      body.variables.scene_context.trim().length > 0
  );
  const hasCompiledPrompt =
    typeof body.compiledPrompt === 'string' && body.compiledPrompt.trim().length > 0;

  if (!hasVariables && !hasCompiledPrompt) {
    return {
      valid: false,
      error:
        'Provide either structured scene variables (placement_and_angle + scene_context) or compiledPrompt.',
    };
  }

  return { valid: true };
}
