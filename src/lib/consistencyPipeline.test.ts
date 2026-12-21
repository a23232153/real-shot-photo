import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildServerConsistencyPrompt,
  validateServerGenerationPayload,
} from './consistencyPipeline';

test('buildServerConsistencyPrompt emits raw smartphone snapshot sections with deep DOF and subject lock', () => {
  const built = buildServerConsistencyPrompt({
    variables: {
      product_details: '',
      placement_and_angle:
        'The product is casually set down on an ordinary cafe table, shot from a slightly high 45-degree seated POV.',
      scene_context:
        'A casual local cafe or brunch spot with a slightly worn laminate table, a half-drunk iced drink in a plastic cup, and a napkin.',
      lighting_condition:
        'Mixed indoor overhead ceiling lights and flat window daylight, slight shadows.',
    },
    constraints: {
      strict_reference_lock: true,
      deep_depth_of_field: true,
      raw_unstaged_realism: true,
    },
  });

  assert.equal(built.consistencyLevel, 'strict');
  assert.match(built.finalPrompt, /\[Subject Lock\]/);
  assert.match(built.finalPrompt, /without beautifying or redesigning it/i);
  assert.match(built.finalPrompt, /LINE or post on Threads/i);
  assert.match(built.finalPrompt, /NOT creamy DSLR bokeh/i);
  assert.ok(built.appliedDirectives.includes('strict_reference_lock'));
  assert.ok(built.appliedDirectives.includes('deep_depth_of_field'));
  assert.ok(built.appliedDirectives.includes('raw_unstaged_realism'));
});

test('validateServerGenerationPayload accepts blank product_details when placement and scene are present', () => {
  const valid = validateServerGenerationPayload({
    imageBase64: 'a'.repeat(64),
    variables: {
      product_details: '',
      placement_and_angle: 'Held up briefly in one hand in front of a store display.',
      scene_context: 'Inside a bright retail shop with clothing racks.',
    },
  });
  assert.equal(valid.valid, true);

  const missingScene = validateServerGenerationPayload({
    imageBase64: 'a'.repeat(64),
    variables: {
      placement_and_angle: 'On a table',
      scene_context: '',
    },
  });
  assert.equal(missingScene.valid, false);
});
