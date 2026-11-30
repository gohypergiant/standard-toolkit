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
const MAIN_ID = 'main';

type Bounds = [number, number, number, number];
type Camera = {
  latitude: number;
  longitude: number;
  zoom: number;
};
type RbzOptionMode =
  | 'center-origin'
  | 'constrained-aspect-ratio'
  | 'buffer'
  | 'default-style'
  | 'custom-style'
  | 'blocked-activation';

async function waitForMapLoaded(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__mapTest?.loaded === true);
}

async function selectOptionMode(
  page: Page,
  mode: RbzOptionMode,
): Promise<Locator> {
  await page.goto(`/map/rbz?option=${mode}`);
  await waitForMapLoaded(page);

  const canvas = page.locator(MAP_CANVAS);
  await expect(canvas).toHaveCount(1);
  return canvas;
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

async function drawRectangle(
  page: Page,
  start: { x: number; y: number },
  end: { x: number; y: number },
): Promise<void> {
  await page.mouse.move(start.x, start.y);
  await page.keyboard.down('Shift');
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 12 });
}

async function finishRectangle(page: Page): Promise<void> {
  await page.mouse.up();
  await page.keyboard.up('Shift');
}

async function setCamera(page: Page, camera: Camera): Promise<void> {
  await page.evaluate(
    ({ mapId, nextCamera }) => {
      window.__mapTest?.emit('camera:setCenter', { id: mapId, ...nextCamera });
    },
    { mapId: MAIN_ID, nextCamera: camera },
  );
  await expect
    .poll(() =>
      page.evaluate(
        (mapId) => window.__mapTest?.cameras[mapId] ?? null,
        MAIN_ID,
      ),
    )
    .toMatchObject(camera);
}

function boundsForCamera(camera: Camera): Bounds {
  const worldSize = 512 * 2 ** camera.zoom;
  const centerX = ((camera.longitude + 180) / 360) * worldSize;
  const latitudeRadians = (camera.latitude * Math.PI) / 180;
  const centerY =
    ((1 -
      Math.log(Math.tan(latitudeRadians) + 1 / Math.cos(latitudeRadians)) /
        Math.PI) /
      2) *
    worldSize;
  const longitudeForX = (x: number) => (x / worldSize) * 360 - 180;
  const latitudeForY = (y: number) =>
    (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / worldSize))) * 180) / Math.PI;

  return [
    longitudeForX(centerX - 640),
    latitudeForY(centerY + 360),
    longitudeForX(centerX + 640),
    latitudeForY(centerY - 360),
  ];
}

async function zoomToRectangle(page: Page, canvas: Locator): Promise<Bounds> {
  await setCamera(page, { latitude: 20.5, longitude: 10.5, zoom: 3 });
  await page.waitForTimeout(500);
  const start = await center(canvas);
  const viewportCount = await page.evaluate(
    () => window.__mapTest?.viewportCount ?? 0,
  );

  await drawRectangle(page, start, { x: start.x + 300, y: start.y + 180 });
  await finishRectangle(page);

  await expect
    .poll(() =>
      page.evaluate(
        (mapId) => window.__mapTest?.cameras[mapId]?.zoom ?? 0,
        MAIN_ID,
      ),
    )
    .toBeGreaterThan(3);
  await expect
    .poll(() => page.evaluate(() => window.__mapTest?.viewportCount ?? 0))
    .toBeGreaterThan(viewportCount);
  await page.waitForTimeout(500);

  const camera = await page.evaluate(
    (mapId) => window.__mapTest?.cameras[mapId] ?? null,
    MAIN_ID,
  );
  if (!camera) {
    throw new Error('map camera snapshot is missing');
  }

  return boundsForCamera(camera);
}

function nauticalMilesBetween(
  [longitudeA, latitudeA]: [number, number],
  [longitudeB, latitudeB]: [number, number],
): number {
  const radians = Math.PI / 180;
  const latitudeDelta = (latitudeB - latitudeA) * radians;
  const longitudeDelta = (longitudeB - longitudeA) * radians;
  const latitudeAInRadians = latitudeA * radians;
  const latitudeBInRadians = latitudeB * radians;
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(latitudeAInRadians) *
      Math.cos(latitudeBInRadians) *
      Math.sin(longitudeDelta / 2) ** 2;

  return (
    3440.065 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
  );
}

test.describe('RBZ option integration', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/map/rbz');
    await waitForMapLoaded(page);
  });

  test('grows a center-origin rectangle symmetrically from the drag start', async ({
    page,
  }) => {
    const canvas = await selectOptionMode(page, 'center-origin');
    const start = { x: 400, y: 300 };

    await drawRectangle(page, start, { x: start.x + 100, y: start.y + 50 });

    const rectangle = rectangleForCanvas(canvas);
    await expect(rectangle).toBeVisible();
    const box = await rectangle.boundingBox();
    if (!box) {
      throw new Error('RBZ rectangle has no bounding box');
    }

    expect(box.width).toBe(200);
    expect(box.height).toBe(100);
    expect(box.x + box.width / 2).toBe(start.x);
    expect(box.y + box.height / 2).toBe(start.y);

    await finishRectangle(page);
  });

  test('constrains the rectangle to the 1280:720 map aspect ratio', async ({
    page,
  }) => {
    const canvas = await selectOptionMode(page, 'constrained-aspect-ratio');
    const start = await center(canvas);

    await drawRectangle(page, start, { x: start.x + 240, y: start.y + 30 });

    const rectangle = rectangleForCanvas(canvas);
    await expect(rectangle).toBeVisible();
    const box = await rectangle.boundingBox();
    if (!box) {
      throw new Error('RBZ rectangle has no bounding box');
    }

    expect(box.width / box.height).toBeCloseTo(1280 / 720, 2);

    await finishRectangle(page);
  });

  test('adds an approximately 10 NM geographic buffer around the selected bounds', async ({
    page,
  }) => {
    const unbufferedCanvas = await selectOptionMode(page, 'default-style');
    const unbufferedBounds = await zoomToRectangle(page, unbufferedCanvas);
    const bufferedCanvas = await selectOptionMode(page, 'buffer');
    const bufferedBounds = await zoomToRectangle(page, bufferedCanvas);

    const [
      unbufferedMinLongitude,
      unbufferedMinLatitude,
      unbufferedMaxLongitude,
      unbufferedMaxLatitude,
    ] = unbufferedBounds;
    const [
      bufferedMinLongitude,
      bufferedMinLatitude,
      bufferedMaxLongitude,
      bufferedMaxLatitude,
    ] = bufferedBounds;

    expect(bufferedMinLongitude).toBeLessThan(unbufferedMinLongitude);
    expect(bufferedMinLatitude).toBeLessThan(unbufferedMinLatitude);
    expect(bufferedMaxLongitude).toBeGreaterThan(unbufferedMaxLongitude);
    expect(bufferedMaxLatitude).toBeGreaterThan(unbufferedMaxLatitude);
    const southwestMargin = nauticalMilesBetween(
      [unbufferedMinLongitude, unbufferedMinLatitude],
      [bufferedMinLongitude, bufferedMinLatitude],
    );
    const northeastMargin = nauticalMilesBetween(
      [unbufferedMaxLongitude, unbufferedMaxLatitude],
      [bufferedMaxLongitude, bufferedMaxLatitude],
    );

    expect(southwestMargin).toBeGreaterThanOrEqual(10);
    expect(southwestMargin).toBeLessThanOrEqual(20);
    expect(northeastMargin).toBeGreaterThanOrEqual(10);
    expect(northeastMargin).toBeLessThanOrEqual(20);
  });

  test('uses default styles and preserves unspecified styles when overridden', async ({
    page,
  }) => {
    const defaultCanvas = await selectOptionMode(page, 'default-style');
    const defaultStart = await center(defaultCanvas);

    await drawRectangle(page, defaultStart, {
      x: defaultStart.x + 160,
      y: defaultStart.y + 80,
    });

    const defaultStyle = await rectangleForCanvas(defaultCanvas).evaluate(
      (rectangle) => {
        const style = getComputedStyle(rectangle);
        return {
          backgroundColor: style.backgroundColor,
          borderColor: style.borderColor,
          borderWidth: style.borderWidth,
        };
      },
    );
    expect(defaultStyle).toEqual({
      backgroundColor: 'rgba(57, 183, 250, 0.1)',
      borderColor: 'rgb(57, 183, 250)',
      borderWidth: '2px',
    });
    await finishRectangle(page);

    const customCanvas = await selectOptionMode(page, 'custom-style');
    const customStart = await center(customCanvas);
    await drawRectangle(page, customStart, {
      x: customStart.x + 160,
      y: customStart.y + 80,
    });

    const customStyle = await rectangleForCanvas(customCanvas).evaluate(
      (rectangle) => {
        const style = getComputedStyle(rectangle);
        return {
          backgroundColor: style.backgroundColor,
          borderColor: style.borderColor,
          borderWidth: style.borderWidth,
        };
      },
    );
    expect(customStyle).toEqual({
      backgroundColor: defaultStyle.backgroundColor,
      borderColor: 'rgb(255, 0, 0)',
      borderWidth: defaultStyle.borderWidth,
    });
    await finishRectangle(page);
  });

  test('does not arm when shouldActivate returns false', async ({ page }) => {
    const canvas = await selectOptionMode(page, 'blocked-activation');
    const start = await center(canvas);

    await drawRectangle(page, start, { x: start.x + 160, y: start.y + 80 });
    await expect(rectangleForCanvas(canvas)).toBeHidden();
    await finishRectangle(page);
  });
});
