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
import type { Locator, Page } from '@playwright/test';

const MAP_CANVAS = 'canvas.maplibregl-canvas';
const RBZ_BOX = 'div[data-rbz-selection]';
const NATIVE_BOX_ZOOM = '.maplibregl-boxzoom';

async function waitForMapLoaded(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__mapTest?.loaded === true);
}

async function center(canvas: Locator): Promise<{ x: number; y: number }> {
  const box = await canvas.boundingBox();
  if (!box) {
    throw new Error('map canvas has no bounding box');
  }

  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

function rectangleForCanvas(canvas: Locator): Locator {
  return canvas.locator('xpath=../..').locator(RBZ_BOX);
}

async function startShiftDrag(
  page: Page,
  start: { x: number; y: number },
  end: { x: number; y: number },
): Promise<void> {
  await page.mouse.move(start.x, start.y);
  await page.keyboard.down('Shift');
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 12 });
}

async function finishShiftDrag(page: Page): Promise<void> {
  await page.mouse.up();
  await page.keyboard.up('Shift');
}

test.describe('RBZ controls integration', () => {
  test('coordinates Shift measurement zoom suppression and restores RBZ after measurement unmounts', async ({
    page,
  }) => {
    await page.goto('/map/rbz?controls=measurement');
    await waitForMapLoaded(page);

    const canvas = page.locator(MAP_CANVAS);
    const mapCenter = await center(canvas);
    const rectangle = rectangleForCanvas(canvas);

    await startShiftDrag(page, mapCenter, {
      x: mapCenter.x + 180,
      y: mapCenter.y + 100,
    });
    await expect(rectangle).toBeHidden();
    await finishShiftDrag(page);

    await expect
      .poll(() =>
        page.evaluate(() => window.__mapTest?.zoomControlEvents ?? []),
      )
      .toEqual([
        { type: 'map:disableZoom', payload: { id: 'main' } },
        { type: 'map:enableZoom', payload: { id: 'main' } },
      ]);

    await page.getByRole('button', { name: 'Unmount measurement' }).click();
    await startShiftDrag(page, mapCenter, {
      x: mapCenter.x + 180,
      y: mapCenter.y + 100,
    });
    await expect(rectangle).toBeVisible();
    await finishShiftDrag(page);
  });

  test('applies disableZoom only to its named map', async ({ page }) => {
    await page.goto('/map/rbz');
    await waitForMapLoaded(page);

    const alphaCanvas = page.locator(MAP_CANVAS).nth(0);
    const betaCanvas = page.locator(MAP_CANVAS).nth(1);
    const alphaCenter = await center(alphaCanvas);
    const betaCenter = await center(betaCanvas);

    await page.evaluate(() => {
      window.__mapTest?.emit('map:disableZoom', { id: 'alpha' });
    });
    await page.mouse.move(betaCenter.x, betaCenter.y);
    await startShiftDrag(page, betaCenter, {
      x: betaCenter.x + 120,
      y: betaCenter.y + 80,
    });

    await expect(rectangleForCanvas(betaCanvas)).toBeVisible();
    await expect(rectangleForCanvas(alphaCanvas)).toBeHidden();
    await finishShiftDrag(page);
    await page.mouse.move(alphaCenter.x, alphaCenter.y);
  });

  test('uses RBZ alone when enabled and native box zoom when RBZ is disabled', async ({
    page,
  }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    await page.goto('/map/rbz?controls=cleanup');
    await waitForMapLoaded(page);
    const rbzCanvas = page.locator(MAP_CANVAS);
    const rbzCenter = await center(rbzCanvas);
    const initialRbzZoom = await page.evaluate(
      () => window.__mapTest?.camera?.zoom ?? 0,
    );

    await startShiftDrag(page, rbzCenter, {
      x: rbzCenter.x + 300,
      y: rbzCenter.y + 180,
    });
    await expect(rectangleForCanvas(rbzCanvas)).toBeVisible();
    await expect(page.locator(NATIVE_BOX_ZOOM)).toHaveCount(0);
    await finishShiftDrag(page);
    await expect
      .poll(() => page.evaluate(() => window.__mapTest?.camera?.zoom ?? 0))
      .toBeGreaterThan(initialRbzZoom);

    await page.goto('/map/rbz?controls=native');
    await waitForMapLoaded(page);
    const nativeCanvas = page.locator(MAP_CANVAS);
    const nativeCenter = await center(nativeCanvas);

    await startShiftDrag(page, nativeCenter, {
      x: nativeCenter.x + 300,
      y: nativeCenter.y + 180,
    });
    await expect(page.locator(NATIVE_BOX_ZOOM)).toBeVisible();
    await expect(rectangleForCanvas(nativeCanvas)).toHaveCount(0);
    await finishShiftDrag(page);
    await expect
      .poll(() => page.evaluate(() => window.__mapTest?.camera?.zoom ?? 0))
      .toBeGreaterThanOrEqual(5.5);
    await expect
      .poll(() => page.evaluate(() => window.__mapTest?.camera?.zoom ?? 0))
      .toBeLessThanOrEqual(6.5);
    expect(pageErrors).toEqual([]);
  });

  test('removes Shift listeners and an in-progress rectangle when its map unmounts', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const listeners = {
        keydown: { added: 0, removed: 0 },
        keyup: { added: 0, removed: 0 },
      };
      const addEventListener = window.addEventListener.bind(window);
      const removeEventListener = window.removeEventListener.bind(window);

      window.addEventListener = (type, ...args) => {
        if (type === 'keydown' || type === 'keyup') {
          listeners[type].added += 1;
        }
        addEventListener(type, ...args);
      };
      window.removeEventListener = (type, ...args) => {
        if (type === 'keydown' || type === 'keyup') {
          listeners[type].removed += 1;
        }
        removeEventListener(type, ...args);
      };

      Object.defineProperty(window, '__rbzListenerCounts', {
        configurable: true,
        value: listeners,
      });
    });
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    await page.goto('/map/rbz?controls=cleanup');
    await waitForMapLoaded(page);
    const canvas = page.locator(MAP_CANVAS);
    const mapCenter = await center(canvas);

    await startShiftDrag(page, mapCenter, {
      x: mapCenter.x + 180,
      y: mapCenter.y + 100,
    });
    await expect(rectangleForCanvas(canvas)).toBeVisible();
    await page.getByRole('button', { name: 'Unmount map' }).click();

    await expect(page.locator(MAP_CANVAS)).toHaveCount(0);
    await expect(page.locator(RBZ_BOX)).toHaveCount(0);
    expect(
      await page.evaluate(() => {
        const counts = Reflect.get(window, '__rbzListenerCounts') as {
          keydown: { added: number; removed: number };
          keyup: { added: number; removed: number };
        };
        return {
          keydown: counts.keydown.added - counts.keydown.removed,
          keyup: counts.keyup.added - counts.keyup.removed,
        };
      }),
    ).toEqual({ keydown: 0, keyup: 0 });

    await page.keyboard.up('Shift');
    await page.keyboard.press('Shift');
    expect(pageErrors).toEqual([]);
  });
});
