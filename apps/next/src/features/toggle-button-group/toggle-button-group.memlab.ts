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

import { createComponentTests } from '~/memlab/playwright/test-builder';
import type { Page } from '@playwright/test';

// Indexes into PROP_COMBOS (see ./variants.tsx)
const SINGLE_GROUP = 0;
const MULTIPLE_GROUP = 7;

const groupSelector = (index: number) =>
  `[data-testid="toggle-button-group-${index}"]`;

const optionSelector = (index: number, label: string) =>
  `${groupSelector(index)} button[aria-label="${label}"]`;

async function hideGroups(page: Page) {
  await page.click('[data-testid="toggle-groups"]');
  await page.waitForSelector('[data-testid="toggle-button-group-container"]', {
    state: 'hidden',
  });
}

createComponentTests({
  componentName: 'toggle-button-group',
  testPagePath: '/toggle-button-group/memlab',
  testSelector: '[data-testid="memlab-toggle-button-group-test"]',
  scenarios: [
    {
      name: 'mount/unmount cycle should not leak memory',
      action: async (page) => {
        // Single selection: selecting one option replaces the previous one
        await page.click(optionSelector(SINGLE_GROUP, 'Zoom in'));
        await page.click(optionSelector(SINGLE_GROUP, 'Zoom out'));
        // Multiple selection: options toggle independently
        await page.click(optionSelector(MULTIPLE_GROUP, 'Zoom out'));
        await page.click(optionSelector(MULTIPLE_GROUP, 'Zoom in'));
      },
      cleanup: hideGroups,
    },
    {
      name: 'toggle visibility should not leak memory',
      action: async (page) => {
        for (let i = 0; i < 3; i++) {
          await page.click('[data-testid="toggle-groups"]');
          await page.waitForTimeout(200);
          await page.click('[data-testid="toggle-groups"]');
          await page.waitForTimeout(200);
        }
      },
      cleanup: hideGroups,
    },
    {
      name: 'keyboard navigation and selection should not leak memory',
      action: async (page) => {
        await page.focus(optionSelector(MULTIPLE_GROUP, 'Zoom in'));
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('Space');
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('Space');
        await page.keyboard.press('ArrowLeft');
        await page.keyboard.press('Space');
      },
      cleanup: hideGroups,
    },
    {
      name: 'stress test: rapid mount/unmount cycles',
      action: async (page) => {
        await page.click('[data-testid="stress-test"]');
        await page.waitForFunction(
          () => {
            const btn = document.querySelector('[data-testid="stress-test"]');
            return btn && !btn.textContent?.includes('Testing');
          },
          { timeout: 30000 },
        );
      },
      actionWaitMs: 1000,
      cleanupWaitMs: 1000,
    },
  ],
});
