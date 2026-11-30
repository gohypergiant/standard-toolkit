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
import type { UniqueId } from '@accelint/core/utility/uuid';
import type { Page } from '@playwright/test';

const MAP_ID = 'tilt';
const MAP_CENTER = { longitude: 10, latitude: 20, zoom: 3 };

async function waitForMapLoaded(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__mapTest?.loaded === true);
}

async function setMapCenter(page: Page): Promise<void> {
  await page.evaluate(
    ({ id, camera }) => {
      window.__mapTest?.emit('camera:setCenter', {
        id: id as UniqueId,
        ...camera,
      });
    },
    { id: MAP_ID, camera: MAP_CENTER },
  );
  await expect
    .poll(() => page.evaluate(() => window.__mapTest?.camera ?? null))
    .toMatchObject(MAP_CENTER);
}

async function ctrlLeftDrag(page: Page, endY: number): Promise<void> {
  await page.mouse.move(400, 300);
  await page.keyboard.down('Control');
  await page.mouse.down();
  await page.mouse.move(400, endY, { steps: 12 });
  await page.mouse.up();
  await page.keyboard.up('Control');
}

async function rightDrag(page: Page): Promise<void> {
  await page.mouse.move(400, 300);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(460, 300, { steps: 12 });
  await page.mouse.up({ button: 'right' });
}

function readCamera(page: Page) {
  return page.evaluate(() => window.__mapTest?.camera ?? null);
}

function expectCenterUnchanged(
  camera: { latitude: number; longitude: number } | null,
): void {
  expect(camera).not.toBeNull();
  expect(camera?.longitude).toBeCloseTo(MAP_CENTER.longitude, 10);
  expect(camera?.latitude).toBeCloseTo(MAP_CENTER.latitude, 10);
}

test.describe('BaseMap tilt integration', () => {
  test('Ctrl-left drag tilts from [10, 20] in 2.5D without moving the center', async ({
    page,
  }) => {
    await page.goto('/map/tilt');
    await waitForMapLoaded(page);
    await setMapCenter(page);

    const initialPitch = (await readCamera(page))?.pitch ?? 0;
    await ctrlLeftDrag(page, 360);

    await expect
      .poll(async () => (await readCamera(page))?.pitch ?? 0)
      .not.toBe(initialPitch);
    expectCenterUnchanged(await readCamera(page));
  });

  test('right drag tilts or rotates from [10, 20] in 2.5D without moving the center', async ({
    page,
  }) => {
    await page.goto('/map/tilt');
    await waitForMapLoaded(page);
    await setMapCenter(page);

    const initialCamera = await readCamera(page);
    await rightDrag(page);

    await expect
      .poll(async () => {
        const camera = await readCamera(page);
        return (
          camera?.pitch !== initialCamera?.pitch ||
          camera?.rotation !== initialCamera?.rotation
        );
      })
      .toBe(true);
    expectCenterUnchanged(await readCamera(page));
  });

  test('does not tilt in 2D', async ({ page }) => {
    await page.goto('/map/lifecycle');
    await waitForMapLoaded(page);

    await ctrlLeftDrag(page, 360);

    await expect
      .poll(async () => (await readCamera(page))?.pitch ?? -1)
      .toBe(0);
  });

  test('clamps pitch at 85 degrees without repeating camera-store writes at the limit', async ({
    page,
  }) => {
    await page.goto('/map/tilt');
    await waitForMapLoaded(page);
    await setMapCenter(page);

    await ctrlLeftDrag(page, 120);
    await expect
      .poll(async () => (await readCamera(page))?.pitch ?? -1)
      .toBe(85);

    const updateCountAtLimit = await page.evaluate(
      () => window.__mapTest?.cameraUpdateCount ?? 0,
    );
    await ctrlLeftDrag(page, 120);
    await page.waitForTimeout(250);

    expect(await readCamera(page)).toMatchObject({ pitch: 85 });
    expect(
      await page.evaluate(() => window.__mapTest?.cameraUpdateCount ?? 0),
    ).toBe(updateCountAtLimit);
  });
});
