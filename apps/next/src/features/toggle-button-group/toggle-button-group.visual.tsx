/*
 * Copyright 2026 Hypergiant Galactic Systems Inc. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

import { ToggleButtonGroup } from '@accelint/design-toolkit/components/toggle-button-group';
import { BentoGroup, BentoItem } from '~/components/bento';
import {
  createInteractiveVisualTests,
  createVisualTests,
  generateVariantMatrix,
} from '~/visual-regression/vitest';
import { OPTIONS, PROP_COMBOS } from './variants';
import type { ToggleButtonGroupProps } from '@accelint/design-toolkit/components/toggle-button-group/types';

function ToggleButtonGroupVariants() {
  return (
    <BentoGroup>
      {PROP_COMBOS.map((props, k) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: PROP_COMBOS is a static list
        <BentoItem key={k}>
          <ToggleButtonGroup {...props} />
        </BentoItem>
      ))}
    </BentoGroup>
  );
}

// All variants (size, orientation, selection, icon-only, disabled) in one screenshot
createVisualTests({
  componentName: 'ToggleButtonGroup',
  variantsComponent: ToggleButtonGroupVariants,
});

// Interaction states target the first button; unselected styling
const unselectedVariants = generateVariantMatrix<ToggleButtonGroupProps>({
  dimensions: {
    size: ['xsmall', 'small', 'medium', 'large'],
    orientation: ['horizontal', 'vertical'],
  },
  baseProps: { options: OPTIONS },
});

// Interaction states target the first button; selected styling differs per state
const selectedVariants = generateVariantMatrix<ToggleButtonGroupProps>({
  dimensions: {
    orientation: ['horizontal', 'vertical'],
  },
  baseProps: {
    options: OPTIONS,
    size: 'medium',
    defaultSelectedKeys: ['zoom-in'],
  },
});

createInteractiveVisualTests({
  componentName: 'ToggleButtonGroup',
  renderComponent: (props: ToggleButtonGroupProps) => (
    <ToggleButtonGroup {...props} />
  ),
  testId: 'test-toggle-button-group',
  interactionTarget: 'button',
  variants: unselectedVariants,
  states: ['default', 'hover', 'focus', 'pressed', 'disabled'],
});

createInteractiveVisualTests({
  componentName: 'ToggleButtonGroupSelected',
  renderComponent: (props: ToggleButtonGroupProps) => (
    <ToggleButtonGroup {...props} />
  ),
  testId: 'test-toggle-button-group',
  interactionTarget: 'button',
  variants: selectedVariants,
  states: ['default', 'hover', 'focus', 'pressed', 'disabled'],
});
