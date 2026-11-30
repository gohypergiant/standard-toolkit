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
const RBZ_BOX =
  'div[style*="pointer-events: none"][style*="box-sizing: border-box"]';
const ALPHA_ID = 'alpha';
const BETA_ID = 'beta';

type Camera = {
  latitude: number;
  longitude: number;
  zoom: number;
};

type Bounds = [number, number, number, number];

async function waitForMapLoaded(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__mapTest?.loaded === true);
}

function readCamera(page: Page, id: typeof ALPHA_ID | typeof BETA_ID) {
  return page.evaluate((mapId) => window.__mapTest?.cameras[mapId] ?? null, id);
}

async function setCamera(
  page: Page,
  id: typeof ALPHA_ID | typeof BETA_ID,
  camera: Camera,
): Promise<void> {
  await page.evaluate(
    ({ mapId, nextCamera }) => {
      window.__mapTest?.emit('camera:setCenter', { id: mapId, ...nextCamera });
    },
    { mapId: id, nextCamera: camera },
  );
  await expect.poll(() => readCamera(page, id)).toMatchObject(camera);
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

async function drag(
  page: Page,
  start: { x: number; y: number },
  end: { x: number; y: number },
): Promise<void> {
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 12 });
  await page.mouse.up();
}

function cameraPosition(camera: Camera | null): string {
  return camera
    ? `${camera.latitude.toFixed(6)},${camera.longitude.toFixed(6)}`
    : '';
}

function project(
  lng: number,
  lat: number,
  zoom: number,
): { x: number; y: number } {
  const worldSize = 512 * 2 ** zoom;
  const latitudeRadians = (lat * Math.PI) / 180;

  return {
    x: ((lng + 180) / 360) * worldSize,
    y:
      ((1 -
        Math.log(Math.tan(latitudeRadians) + 1 / Math.cos(latitudeRadians)) /
          Math.PI) /
        2) *
      worldSize,
  };
}

async function screenPointForCoordinate(
  canvas: Locator,
  centerCamera: Camera,
  coordinate: { longitude: number; latitude: number },
): Promise<{ x: number; y: number }> {
  const canvasCenter = await center(canvas);
  const mapCenter = project(
    centerCamera.longitude,
    centerCamera.latitude,
    centerCamera.zoom,
  );
  const point = project(
    coordinate.longitude,
    coordinate.latitude,
    centerCamera.zoom,
  );

  return {
    x: canvasCenter.x + point.x - mapCenter.x,
    y: canvasCenter.y + point.y - mapCenter.y,
  };
}

test.describe('RBZ integration', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/map/rbz');
    await waitForMapLoaded(page);
    await expect(page.locator(MAP_CANVAS)).toHaveCount(2);
  });

  test('arms the hovered map, draws a rectangle, and suppresses pan during Shift-drag', async ({
    page,
  }) => {
    const betaCanvas = page.locator(MAP_CANVAS).nth(1);
    const betaCenter = await center(betaCanvas);
    const before = cameraPosition(await readCamera(page, BETA_ID));

    await page.mouse.move(betaCenter.x, betaCenter.y);
    await page.keyboard.down('Shift');
    await page.mouse.down();
    await page.mouse.move(betaCenter.x + 200, betaCenter.y + 100, {
      steps: 12,
    });

    const rectangle = rectangleForCanvas(betaCanvas);
    await expect(rectangle).toBeVisible();
    expect(cameraPosition(await readCamera(page, BETA_ID))).toBe(before);

    await page.mouse.up();
    await page.keyboard.up('Shift');
  });

  test('pans without Shift and when Shift was pressed before the map was hovered', async ({
    page,
  }) => {
    const betaCanvas = page.locator(MAP_CANVAS).nth(1);
    const betaCenter = await center(betaCanvas);
    const rectangle = rectangleForCanvas(betaCanvas);
    const beforePlainDrag = cameraPosition(await readCamera(page, BETA_ID));

    await drag(page, betaCenter, {
      x: betaCenter.x - 150,
      y: betaCenter.y - 80,
    });
    await expect
      .poll(async () => cameraPosition(await readCamera(page, BETA_ID)))
      .not.toBe(beforePlainDrag);
    await expect(rectangle).toBeHidden();

    await page.reload();
    await waitForMapLoaded(page);
    const reloadedBeta = page.locator(MAP_CANVAS).nth(1);
    const reloadedCenter = await center(reloadedBeta);
    const beforeUnhoveredShiftDrag = cameraPosition(
      await readCamera(page, BETA_ID),
    );
    await page.keyboard.down('Shift');
    await drag(page, reloadedCenter, {
      x: reloadedCenter.x - 150,
      y: reloadedCenter.y - 80,
    });
    await page.keyboard.up('Shift');

    await expect
      .poll(async () => cameraPosition(await readCamera(page, BETA_ID)))
      .not.toBe(beforeUnhoveredShiftDrag);
    await expect(rectangleForCanvas(reloadedBeta)).toBeHidden();
  });

  test('arms only the most recently hovered map and ignores repeated Shift keydown events', async ({
    page,
  }) => {
    const alphaCanvas = page.locator(MAP_CANVAS).nth(0);
    const betaCanvas = page.locator(MAP_CANVAS).nth(1);
    const alphaCenter = await center(alphaCanvas);
    const betaCenter = await center(betaCanvas);

    await page.mouse.move(alphaCenter.x, alphaCenter.y);
    await page.mouse.move(betaCenter.x, betaCenter.y);
    await page.keyboard.down('Shift');
    await page.evaluate(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Shift', repeat: true }),
      );
    });
    await page.mouse.down();
    await page.mouse.move(betaCenter.x + 100, betaCenter.y + 80, { steps: 8 });

    await expect(rectangleForCanvas(betaCanvas)).toBeVisible();
    await expect(rectangleForCanvas(alphaCanvas)).toBeHidden();
    await page.mouse.up();
    await page.keyboard.up('Shift');

    const beforePan = cameraPosition(await readCamera(page, BETA_ID));
    await drag(page, betaCenter, {
      x: betaCenter.x - 100,
      y: betaCenter.y - 80,
    });
    await expect
      .poll(async () => cameraPosition(await readCamera(page, BETA_ID)))
      .not.toBe(beforePan);
  });

  test('fits the Shift-dragged geographic rectangle and emits bounds containing both corners', async ({
    page,
  }) => {
    const betaCanvas = page.locator(MAP_CANVAS).nth(1);
    const initialCamera = { longitude: 10.5, latitude: 20.5, zoom: 3 };
    await setCamera(page, BETA_ID, initialCamera);

    const southwest = { longitude: 10, latitude: 20 };
    const northeast = { longitude: 11, latitude: 21 };
    const start = await screenPointForCoordinate(
      betaCanvas,
      initialCamera,
      northeast,
    );
    const end = await screenPointForCoordinate(
      betaCanvas,
      initialCamera,
      southwest,
    );
    const viewportCount = await page.evaluate(
      () => window.__mapTest?.viewportCount ?? 0,
    );

    await page.mouse.move(start.x, start.y);
    await page.keyboard.down('Shift');
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 8 });
    await page.mouse.up();
    await page.keyboard.up('Shift');

    await expect
      .poll(async () => (await readCamera(page, BETA_ID))?.zoom ?? 0)
      .toBeGreaterThan(initialCamera.zoom);
    await expect
      .poll(() => page.evaluate(() => window.__mapTest?.viewportCount ?? 0))
      .toBeGreaterThan(viewportCount);

    const bounds = await page.evaluate(
      () => window.__mapTest?.viewport?.bounds ?? null,
    );
    expect(bounds).not.toBeNull();
    const [minLongitude, minLatitude, maxLongitude, maxLatitude] =
      bounds as Bounds;
    expect(minLongitude).toBeLessThanOrEqual(southwest.longitude);
    expect(minLatitude).toBeLessThanOrEqual(southwest.latitude);
    expect(maxLongitude).toBeGreaterThanOrEqual(northeast.longitude);
    expect(maxLatitude).toBeGreaterThanOrEqual(northeast.latitude);
  });

  test('ignores tiny drags and Escape cancels an in-progress rectangle', async ({
    page,
  }) => {
    const betaCanvas = page.locator(MAP_CANVAS).nth(1);
    const betaCenter = await center(betaCanvas);
    const rectangle = rectangleForCanvas(betaCanvas);
    const initialZoom = (await readCamera(page, BETA_ID))?.zoom ?? 0;

    await page.mouse.move(betaCenter.x, betaCenter.y);
    await page.keyboard.down('Shift');
    await drag(page, betaCenter, { x: betaCenter.x + 1, y: betaCenter.y + 1 });
    await page.keyboard.up('Shift');
    await page.waitForTimeout(300);
    expect((await readCamera(page, BETA_ID))?.zoom ?? 0).toBe(initialZoom);
    await expect(rectangle).toBeHidden();

    await betaCanvas.focus();
    await page.mouse.move(betaCenter.x, betaCenter.y);
    await page.keyboard.down('Shift');
    await page.mouse.down();
    await page.mouse.move(betaCenter.x + 150, betaCenter.y + 80, { steps: 8 });
    await expect(rectangle).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(rectangle).toBeHidden();
    await page.mouse.up();
    await page.keyboard.up('Shift');

    await page.waitForTimeout(300);
    expect((await readCamera(page, BETA_ID))?.zoom ?? 0).toBe(initialZoom);
  });
});
