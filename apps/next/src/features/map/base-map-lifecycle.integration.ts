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

import { expect, type Locator, type Page, test } from '@playwright/test';
import type { UniqueId } from '@accelint/core/utility/uuid';

const MAP_CANVAS = 'canvas.maplibregl-canvas';
const ALPHA_ID = 'alpha';
const BETA_ID = 'beta';

async function waitForMapLoaded(page: Page) {
  await page.waitForFunction(() => window.__mapTest?.loaded === true);
}

function readCamera(page: Page, id?: typeof ALPHA_ID | typeof BETA_ID) {
  return page.evaluate(
    (mapId) =>
      mapId
        ? (window.__mapTest?.cameras[mapId] ?? null)
        : (window.__mapTest?.camera ?? null),
    id,
  );
}

async function dragCanvas(page: Page, canvas: Locator) {
  const box = await canvas.boundingBox();
  if (!box) {
    throw new Error('map canvas has no bounding box');
  }

  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  await page.mouse.move(centerX, centerY);
  await page.mouse.down();
  await page.mouse.move(centerX - 200, centerY - 120, { steps: 12 });
  await page.mouse.up();
}

function cameraPosition(
  camera: {
    latitude: number;
    longitude: number;
  } | null,
): string {
  return camera
    ? `${camera.latitude.toFixed(4)},${camera.longitude.toFixed(4)}`
    : '';
}

test.describe('BaseMap lifecycle integration', () => {
  test('settles to one StrictMode map canvas without errors', async ({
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

    await page.goto('/map');
    await waitForMapLoaded(page);

    await expect(page.locator(MAP_CANVAS)).toHaveCount(1);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('unmounts during style loading without leaving keyboard listeners', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const listenerCounts = {
        keydown: { added: 0, removed: 0 },
        keyup: { added: 0, removed: 0 },
      };
      const addEventListener = window.addEventListener.bind(window);
      const removeEventListener = window.removeEventListener.bind(window);

      window.addEventListener = (type: string, ...args: unknown[]) => {
        if (type === 'keydown' || type === 'keyup') {
          listenerCounts[type].added += 1;
        }
        Reflect.apply(addEventListener, window, [type, ...args]);
      };
      window.removeEventListener = (type: string, ...args: unknown[]) => {
        if (type === 'keydown' || type === 'keyup') {
          listenerCounts[type].removed += 1;
        }
        Reflect.apply(removeEventListener, window, [type, ...args]);
      };

      Object.defineProperty(window, '__mapListenerCounts', {
        configurable: true,
        value: listenerCounts,
      });
    });
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    await page.route(
      '**/map-test-style-dark.json',
      () => new Promise<void>(() => undefined),
    );
    await page.goto('/map/lifecycle', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__mapTest?.loaded === false);
    await page.getByRole('button', { name: 'Toggle mounted' }).click();

    await expect(page.locator(MAP_CANVAS)).toHaveCount(0);
    expect(pageErrors).toEqual([]);
    expect(
      await page.evaluate(() => {
        const counts = Reflect.get(window, '__mapListenerCounts') as {
          keydown: { added: number; removed: number };
          keyup: { added: number; removed: number };
        };

        return {
          keydown: counts.keydown.added - counts.keydown.removed,
          keyup: counts.keyup.added - counts.keyup.removed,
        };
      }),
    ).toEqual({ keydown: 0, keyup: 0 });
  });

  test('recreates a map with fresh camera state after an id change', async ({
    page,
  }) => {
    await page.goto('/map/lifecycle');
    await waitForMapLoaded(page);

    await page.evaluate(() => {
      window.__mapTest?.emit('camera:setCenter', {
        id: 'alpha' as UniqueId,
        latitude: 20,
        longitude: 10,
        zoom: 5,
      });
    });
    await expect
      .poll(() => readCamera(page, ALPHA_ID))
      .toMatchObject({
        latitude: 20,
        longitude: 10,
        zoom: 5,
      });

    await page.getByRole('button', { name: 'Toggle id' }).click();
    await waitForMapLoaded(page);

    await expect
      .poll(() => readCamera(page, BETA_ID))
      .toMatchObject({
        latitude: 38.9072,
        longitude: -77.0369,
        zoom: 4,
      });
  });

  test('recreates an interactive overlay and emits a viewport after Activity hide and show', async ({
    page,
  }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    await page.goto('/map/lifecycle');
    await waitForMapLoaded(page);
    const viewportCountBeforeHide = await page.evaluate(
      () => window.__mapTest?.viewportCount ?? 0,
    );

    await page.getByRole('button', { name: 'Toggle visibility' }).click();
    await expect(page.locator(MAP_CANVAS)).toHaveCount(0);

    await page.getByRole('button', { name: 'Toggle visibility' }).click();
    await waitForMapLoaded(page);
    await expect
      .poll(() => page.evaluate(() => window.__mapTest?.viewportCount ?? 0))
      .toBeGreaterThan(viewportCountBeforeHide);

    const canvas = page.locator(MAP_CANVAS);
    const box = await canvas.boundingBox();
    if (!box) {
      throw new Error('map canvas has no bounding box after Activity show');
    }

    const centerX = box.x + box.width / 2;
    const centerY = box.y + box.height / 2;
    await expect
      .poll(
        async () => {
          await page.mouse.click(centerX, centerY);
          return page.evaluate(
            () => window.__mapTest?.lastPick?.objectId ?? null,
          );
        },
        { timeout: 15_000 },
      )
      .toBe('lifecycle-center');

    const beforeZoom = (await readCamera(page, ALPHA_ID))?.zoom ?? 0;
    await page.mouse.move(centerX, centerY);
    await page.mouse.wheel(0, -10_000);
    await expect
      .poll(async () => (await readCamera(page, ALPHA_ID))?.zoom ?? 0)
      .toBeGreaterThan(beforeZoom);
    expect(pageErrors).toEqual([]);
  });

  test('isolates targeted pan controls between maps and applies last-wins events', async ({
    page,
  }) => {
    await page.goto('/map/multi');
    await waitForMapLoaded(page);

    const canvases = page.locator(MAP_CANVAS);
    await expect(canvases).toHaveCount(2);
    const alphaCanvas = canvases.nth(0);
    const betaCanvas = canvases.nth(1);

    await page.evaluate(() => {
      window.__mapTest?.emit('map:disablePan', { id: 'alpha' as UniqueId });
    });
    const alphaBeforeDisable = cameraPosition(await readCamera(page, ALPHA_ID));
    await dragCanvas(page, alphaCanvas);
    await expect
      .poll(async () => cameraPosition(await readCamera(page, ALPHA_ID)))
      .toBe(alphaBeforeDisable);

    const betaBefore = cameraPosition(await readCamera(page, BETA_ID));
    await dragCanvas(page, betaCanvas);
    await expect
      .poll(async () => cameraPosition(await readCamera(page, BETA_ID)))
      .not.toBe(betaBefore);

    await page.evaluate(() => {
      window.__mapTest?.emit('map:disablePan', { id: 'alpha' as UniqueId });
      window.__mapTest?.emit('map:disablePan', { id: 'alpha' as UniqueId });
      window.__mapTest?.emit('map:enablePan', { id: 'alpha' as UniqueId });
    });
    const alphaBeforeEnable = cameraPosition(await readCamera(page, ALPHA_ID));
    await dragCanvas(page, alphaCanvas);
    await expect
      .poll(async () => cameraPosition(await readCamera(page, ALPHA_ID)))
      .not.toBe(alphaBeforeEnable);
  });
});
