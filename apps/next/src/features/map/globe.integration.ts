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

import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const PIXEL_STABILITY_TOLERANCE = 0.02;
const STABILITY_SAMPLE_ATTEMPTS = 60;
const STABILITY_SAMPLE_DELAY_MS = 250;

type GlobePixels = {
  hasBackgroundCorners: boolean;
  layerPixelCount: number;
};

declare global {
  interface Window {
    __globePixelSnapshot?: GlobePixels;
  }
}

async function waitForMapReady(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__mapTest?.ready === true);
}

function readGlobePixels(page: Page): Promise<GlobePixels> {
  return page.evaluate(() => {
    const snapshot = window.__globePixelSnapshot;
    if (!snapshot) {
      throw new Error('deck.gl has not completed a globe render');
    }

    return snapshot;
  });
}

async function waitForStableGlobePixels(page: Page): Promise<GlobePixels> {
  await expect
    .poll(async () => (await readGlobePixels(page)).layerPixelCount, {
      timeout: 15_000,
    })
    .toBeGreaterThan(0);

  let previous = await readGlobePixels(page);
  for (let attempt = 0; attempt < STABILITY_SAMPLE_ATTEMPTS; attempt += 1) {
    await page.waitForTimeout(STABILITY_SAMPLE_DELAY_MS);
    const current = await readGlobePixels(page);
    const difference = Math.abs(
      current.layerPixelCount - previous.layerPixelCount,
    );

    if (
      current.hasBackgroundCorners &&
      difference / previous.layerPixelCount <= PIXEL_STABILITY_TOLERANCE
    ) {
      return current;
    }

    previous = current;
  }

  throw new Error('globe layer-coloured pixel count did not settle');
}

async function loadGlobeAndCountPixels(page: Page): Promise<GlobePixels> {
  await page.goto('/map/globe');
  await waitForMapReady(page);
  return waitForStableGlobePixels(page);
}

test.describe('Globe BaseMap integration', () => {
  test('renders stable complete layers and preserves the globe through a style swap', async ({
    page,
  }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    const reference = await loadGlobeAndCountPixels(page);
    expect(reference.layerPixelCount).toBeGreaterThan(0);

    for (let run = 0; run < 3; run += 1) {
      const result = await loadGlobeAndCountPixels(page);
      const difference = Math.abs(
        result.layerPixelCount - reference.layerPixelCount,
      );

      expect(difference / reference.layerPixelCount).toBeLessThanOrEqual(
        PIXEL_STABILITY_TOLERANCE,
      );
    }

    await page.getByRole('button', { name: 'Toggle style' }).click();
    await expect
      .poll(async () => (await readGlobePixels(page)).layerPixelCount)
      .toBeGreaterThan(0);
    expect((await readGlobePixels(page)).hasBackgroundCorners).toBe(true);
    await expect
      .poll(() => page.evaluate(() => window.__mapTest?.camera?.projection))
      .toBe('globe');
    expect((await readGlobePixels(page)).layerPixelCount).toBeGreaterThan(0);
    expect(pageErrors).toEqual([]);
  });
});
