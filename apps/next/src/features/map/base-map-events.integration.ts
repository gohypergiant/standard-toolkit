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

const MAP_CANVAS = 'canvas.maplibregl-canvas';
const POINTER_PAYLOAD_KEYS = ['event', 'id', 'info'];
const VIEWPORT_PAYLOAD_KEYS = [
  'bounds',
  'height',
  'id',
  'latitude',
  'longitude',
  'width',
  'zoom',
];

type ViewportPayload = {
  bounds?: [number, number, number, number];
  height: number;
  id: string;
  latitude: number;
  longitude: number;
  width: number;
  zoom: number;
};

async function waitForMapReady(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__mapTest?.ready === true);
}

async function centerOfMap(page: Page): Promise<{ x: number; y: number }> {
  const box = await page.locator(MAP_CANVAS).boundingBox();
  if (!box) {
    throw new Error('map canvas has no bounding box');
  }

  return {
    x: box.x + box.width / 2,
    y: box.y + box.height / 2,
  };
}

function readViewport(page: Page): Promise<ViewportPayload | null> {
  return page.evaluate(() => window.__mapTest?.viewport ?? null);
}

function assertViewportPayload(viewport: ViewportPayload | null): void {
  expect(viewport).not.toBeNull();
  expect(
    Object.keys(viewport ?? {}).sort((a, b) => a.localeCompare(b)),
  ).toEqual(VIEWPORT_PAYLOAD_KEYS);
  const { bounds } = viewport ?? {};
  if (!bounds) {
    throw new Error('viewport event is missing bounds');
  }
  expect(bounds).toHaveLength(4);
  expect(bounds.every(Number.isFinite)).toBe(true);
  expect(viewport?.latitude).toEqual(expect.any(Number));
  expect(viewport?.longitude).toEqual(expect.any(Number));
  expect(viewport?.zoom).toEqual(expect.any(Number));
  expect(viewport?.width).toBeGreaterThan(0);
  expect(viewport?.height).toBeGreaterThan(0);
  expect(viewport?.id).toEqual(expect.any(String));
}

test.describe('BaseMap event integration', () => {
  test('emits pick, hover, and viewport payloads for the emitting map', async ({
    page,
  }) => {
    await page.goto('/map/symbol-layer');
    await waitForMapReady(page);

    const initialViewport = await readViewport(page);
    assertViewportPayload(initialViewport);

    const center = await centerOfMap(page);
    await expect
      .poll(
        async () => {
          await page.mouse.click(center.x, center.y);
          return page.evaluate(() => window.__mapTest?.lastClick ?? null);
        },
        { timeout: 15_000 },
      )
      .toMatchObject({ info: { object: { id: 'center' } } });

    const click = await page.evaluate(() => window.__mapTest?.lastClick);
    expect(click).not.toBeNull();
    expect(Object.keys(click ?? {}).sort((a, b) => a.localeCompare(b))).toEqual(
      POINTER_PAYLOAD_KEYS,
    );
    expect(click?.event).not.toBeNull();
    expect(click?.id).toEqual(initialViewport?.id);
    expect(click?.info.layerId).toContain('symbols');

    await page.mouse.move(center.x, center.y);
    await expect
      .poll(() => page.evaluate(() => window.__mapTest?.lastHover ?? null))
      .toMatchObject({ id: click?.id, info: { object: { id: 'center' } } });

    const hover = await page.evaluate(() => window.__mapTest?.lastHover);
    expect(hover).not.toBeNull();
    expect(Object.keys(hover ?? {}).sort((a, b) => a.localeCompare(b))).toEqual(
      POINTER_PAYLOAD_KEYS,
    );
    expect(hover?.event).not.toBeNull();
    expect(hover?.id).toBe(click?.id);

    const initialViewportCount = await page.evaluate(
      () => window.__mapTest?.viewportCount ?? 0,
    );
    await page.setViewportSize({ width: 800, height: 600 });

    // BaseMap debounces resize-driven viewport events by 200 ms.
    await expect
      .poll(() => page.evaluate(() => window.__mapTest?.viewportCount ?? 0))
      .toBeGreaterThan(initialViewportCount);

    const resizedViewport = await readViewport(page);
    assertViewportPayload(resizedViewport);
    expect(resizedViewport?.id).toBe(initialViewport?.id);
    expect(resizedViewport?.width).toBeLessThan(initialViewport?.width ?? 0);
    expect(resizedViewport?.height).toBeLessThan(initialViewport?.height ?? 0);
  });
});
