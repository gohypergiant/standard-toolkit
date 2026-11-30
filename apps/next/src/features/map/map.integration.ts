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

import { expect, type Page, test } from '@playwright/test';

const MAP_CANVAS = 'canvas.maplibregl-canvas';

async function waitForMapReady(page: Page) {
  await page.waitForFunction(() => window.__mapTest?.ready === true);
}

function readCamera(page: Page) {
  return page.evaluate(() => window.__mapTest?.camera ?? null);
}

test.describe('BaseMap integration', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/map');
  });

  test('MapLibre initializes with a live WebGL context', async ({ page }) => {
    const canvas = page.locator(MAP_CANVAS);
    await expect(canvas).toHaveCount(1);
    await expect(canvas).toBeVisible();

    const gl = await canvas.evaluate((element: HTMLCanvasElement) => {
      const context =
        element.getContext('webgl2') ?? element.getContext('webgl');
      return {
        hasContext: context !== null,
        width: element.width,
        height: element.height,
      };
    });
    expect(gl.hasContext).toBe(true);
    expect(gl.width).toBeGreaterThan(0);
    expect(gl.height).toBeGreaterThan(0);

    await waitForMapReady(page);
    expect(await readCamera(page)).not.toBeNull();
  });

  test('applies className position utilities over MapLibre styles', async ({
    page,
  }) => {
    // MapLibre's stylesheet sets an unlayered `.maplibregl-map { position:
    // relative }`, which beats layered utilities such as `fixed`. The consumer
    // className therefore has to sit on an element MapLibre does not style.
    const outer = page.locator('div.fixed:has(canvas.maplibregl-canvas)');

    await expect(outer).toHaveCount(1);
    await expect(outer).toHaveCSS('position', 'fixed');
  });

  test('camera responds to pan and zoom interaction', async ({ page }) => {
    await waitForMapReady(page);

    const start = await readCamera(page);
    expect(start).not.toBeNull();

    const box = await page.locator(MAP_CANVAS).boundingBox();
    if (!box) {
      throw new Error('map canvas has no bounding box');
    }

    const centerX = box.x + box.width / 2;
    const centerY = box.y + box.height / 2;

    await page.mouse.move(centerX, centerY);
    await page.mouse.down();
    await page.mouse.move(centerX - 200, centerY - 120, { steps: 12 });
    await page.mouse.up();

    const startKey = `${start?.latitude.toFixed(4)},${start?.longitude.toFixed(4)}`;
    await expect
      .poll(async () => {
        const camera = await readCamera(page);
        return camera
          ? `${camera.latitude.toFixed(4)},${camera.longitude.toFixed(4)}`
          : '';
      })
      .not.toBe(startKey);

    const beforeZoom = (await readCamera(page))?.zoom ?? 0;
    await page.mouse.move(centerX, centerY);
    await page.mouse.wheel(0, -600);

    await expect
      .poll(async () => (await readCamera(page))?.zoom ?? 0)
      .toBeGreaterThan(beforeZoom);
  });
});
