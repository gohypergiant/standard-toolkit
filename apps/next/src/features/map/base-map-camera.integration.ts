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
const MAP_ID = 'alpha';

async function waitForMapLoaded(page: Page) {
  await page.waitForFunction(() => window.__mapTest?.loaded === true);
}

function readCamera(page: Page) {
  return page.evaluate(() => window.__mapTest?.camera ?? null);
}

async function setCamera(
  page: Page,
  camera: { latitude: number; longitude: number; zoom: number },
) {
  await page.evaluate(
    ({ id, nextCamera }) => {
      window.__mapTest?.emit('camera:setCenter', { id, ...nextCamera });
    },
    { id: MAP_ID, nextCamera: camera },
  );
  await expect.poll(() => readCamera(page)).toMatchObject(camera);
}

test.describe('BaseMap camera integration', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/map/lifecycle');
    await waitForMapLoaded(page);
  });

  test('renders one Mercator canvas without page or console errors', async ({
    page,
  }) => {
    const pageErrors: Error[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));
    page.on('console', (message) => {
      if (message.type() === 'error') {
        consoleErrors.push(message.text());
      }
    });

    await page.reload();
    await waitForMapLoaded(page);

    await expect(page.locator(MAP_CANVAS)).toHaveCount(1);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('reflects wheel zoom and honors the maximum zoom', async ({ page }) => {
    await setCamera(page, { longitude: 0, latitude: 0, zoom: 3 });
    const canvas = page.locator(MAP_CANVAS);
    const box = await canvas.boundingBox();
    if (!box) {
      throw new Error('map canvas has no bounding box');
    }

    const centerX = box.x + box.width / 2;
    const centerY = box.y + box.height / 2;

    // MapLibre limits a single wheel event to one zoom level. Two large wheel
    // events therefore exercise the public user interaction from zoom 3 to 5.
    for (let index = 0; index < 2; index += 1) {
      await page.mouse.move(centerX, centerY);
      await page.mouse.wheel(0, -10_000);
      await page.waitForTimeout(750);
    }
    await expect
      .poll(async () => (await readCamera(page))?.zoom ?? 0)
      .toBeCloseTo(5, 5);

    await setCamera(page, { longitude: 0, latitude: 0, zoom: 17 });
    await page.waitForTimeout(750);
    await page.mouse.wheel(0, -10_000);
    await expect
      .poll(async () => (await readCamera(page))?.zoom ?? 0)
      .toBeCloseTo(18, 5);
  });

  test('settles a programmatic store update without an echo loop', async ({
    page,
  }) => {
    await setCamera(page, { longitude: 10, latitude: 20, zoom: 5 });
    const countAfterSettle = await page.evaluate(
      () => window.__mapTest?.cameraUpdateCount ?? 0,
    );

    await page.waitForTimeout(500);

    expect(
      await page.evaluate(() => window.__mapTest?.cameraUpdateCount ?? 0),
    ).toBe(countAfterSettle);
  });

  test('applies a lower maximum zoom after the map loads', async ({ page }) => {
    await setCamera(page, { longitude: 0, latitude: 0, zoom: 17 });
    await page.getByRole('button', { name: 'Set max zoom to 10' }).click();

    await expect.poll(async () => (await readCamera(page))?.zoom ?? 0).toBe(10);
  });

  test('keeps camera and canvas stable through a style swap', async ({
    page,
  }) => {
    await setCamera(page, { longitude: 10, latitude: 20, zoom: 5 });

    await page.getByRole('button', { name: 'Toggle style' }).click();

    await expect(page.locator(MAP_CANVAS)).toHaveCount(1);
    await expect
      .poll(() => readCamera(page))
      .toMatchObject({
        longitude: 10,
        latitude: 20,
        zoom: 5,
      });
  });

  test('uses the outer className and fills its 1000 x 500 parent', async ({
    page,
  }) => {
    const map = page.locator(
      '[class~="h-500"][class~="w-1000"] > div.h-full.w-full',
    );
    const canvas = page.locator(MAP_CANVAS);

    await expect(map).toHaveCount(1);
    await expect(map).toHaveClass(/h-full/);
    const mapBox = await map.boundingBox();
    const canvasBox = await canvas.boundingBox();
    if (!(mapBox && canvasBox)) {
      throw new Error('map or canvas has no bounding box');
    }

    expect(mapBox.width).toBe(1000);
    expect(mapBox.height).toBe(500);
    expect(canvasBox.width).toBe(1000);
    expect(canvasBox.height).toBe(500);
  });
});
