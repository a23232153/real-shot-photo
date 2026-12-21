import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STYLE_PRESETS,
  applyStylePreset,
  autoCleanAiWords,
  buildApiPayload,
  compileFullPromptText,
  compilePromptModules,
  createInitialVariables,
  detectAiTriggerWords,
  isPresetModified,
  validateGenerationInput,
  type RealismOptions,
} from './promptEngine';

const defaultOptions: RealismOptions = {
  strictReferenceLock: true,
  deepDepthOfField: true,
  rawUnstagedRealism: true,
  aspectRatio: '3:4',
  imageSize: '2K',
  model: 'gemini-nano-banana-3',
};

test('STYLE_PRESETS contains all 4 grounded everyday scenarios with zero Pinterest trigger words', () => {
  const ids = STYLE_PRESETS.map((p) => p.id);
  assert.deepEqual(ids, [
    'casual-cafe',
    'everyday-home',
    'street-carry',
    'retail-shelf',
  ]);

  for (const preset of STYLE_PRESETS) {
    const detections = detectAiTriggerWords({
      product_details: '',
      ...preset.variables,
    });
    assert.equal(
      detections.length,
      0,
      `Preset ${preset.id} should not contain AI trigger words, found: ${JSON.stringify(detections)}`
    );
  }
});

test('applyStylePreset updates scene variables while preserving product_details', () => {
  const customProduct = 'matte black ceramic mug with white handle';
  const initial = {
    ...createInitialVariables('casual-cafe'),
    product_details: customProduct,
  };

  const updated = applyStylePreset(initial, 'retail-shelf');

  assert.equal(updated.product_details, customProduct);
  assert.match(updated.placement_and_angle, /chest level/i);
  assert.match(updated.scene_context, /clothing racks/i);
  assert.match(updated.lighting_condition, /fluorescent\/LED/i);
  assert.equal(isPresetModified(updated, 'retail-shelf'), false);
});

test('detectAiTriggerWords identifies Pinterest/DSLR buzzwords and autoCleanAiWords replaces them', () => {
  const polluted = {
    product_details: 'black leather bag',
    placement_and_angle: 'staged with shallow DOF and bokeh',
    scene_context: 'a serene minimalist room with sheer linen curtains',
    lighting_condition: 'soft diffused morning sunlight with natural color grading',
  };

  const found = detectAiTriggerWords(polluted);
  assert.ok(found.length >= 5);

  const cleaned = autoCleanAiWords(polluted);
  assert.equal(detectAiTriggerWords(cleaned).length, 0);
  assert.match(cleaned.scene_context, /ordinary everyday unstyled/i);
  assert.match(cleaned.placement_and_angle, /deep depth of field/i);
  assert.match(cleaned.lighting_condition, /flat overcast daylight/i);
});

test('compilePromptModules outputs the 4 raw smartphone sections with deep DOF and no hardcoded color when blank', () => {
  const vars = createInitialVariables('everyday-home');
  const modules = compilePromptModules(vars, defaultOptions);

  assert.equal(modules.length, 4);
  assert.equal(modules[0].heading, '[Subject Lock]');
  assert.match(modules[0].content, /without beautifying or redesigning it/i);
  assert.doesNotMatch(modules[0].content, /quilted/i);

  assert.equal(modules[1].heading, '[Candid Framing & Placement]');
  assert.match(modules[1].content, /LINE or post on Threads/i);

  assert.equal(modules[2].heading, '[Ordinary Environment & Imperfect Details]');
  assert.match(modules[2].content, /power cord/i);

  assert.equal(modules[3].heading, '[Raw Smartphone Physics & Lighting]');
  assert.match(modules[3].content, /26mm wide lens/i);
  assert.match(modules[3].content, /NOT creamy DSLR bokeh/i);
});

test('validateGenerationInput allows blank product_details (reference lock only) while requiring scene fields', () => {
  const vars = createInitialVariables('street-carry');
  assert.equal(vars.product_details, '');
  const ok = validateGenerationInput(true, vars, 'zh');
  assert.equal(ok.valid, true);

  const invalid = validateGenerationInput(
    false,
    { ...vars, placement_and_angle: '', scene_context: '   ' },
    'zh'
  );
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.referenceImage);
  assert.ok(invalid.errors.placement_and_angle);
  assert.ok(invalid.errors.scene_context);
});

test('buildApiPayload and compileFullPromptText reflect updated constraints and model options', () => {
  const vars = createInitialVariables('casual-cafe');
  const payload = buildApiPayload(vars, 'casual-cafe', 'item.jpg', defaultOptions);
  assert.equal(payload.preset_id, 'casual-cafe');
  assert.equal(payload.constraints.deep_depth_of_field, true);
  assert.equal(payload.constraints.raw_unstaged_realism, true);

  const full = compileFullPromptText(vars, defaultOptions);
  assert.match(full, /\[Subject Lock\]/);
  assert.match(full, /\[Raw Smartphone Physics & Lighting\]/);
});
