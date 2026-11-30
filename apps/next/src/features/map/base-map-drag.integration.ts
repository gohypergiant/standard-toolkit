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
import type { UniqueId } from '@accelint/core';
import type { Page } from '@playwright/test';

const MAP_CANVAS = 'canvas.maplibregl-canvas';
const MAP_ID = 'tilt';
const DRAG_PAYLOAD_KEYS = ['altKey', 'coordinate', 'ctrlKey', 'id', 'shiftKey'];

async function waitForMapLoaded(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__mapTest?.loaded === true);
}

async function clearDragEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    const current = window.__mapTest;
    if (current) {
      current.dragEvents = [];
    }
  });
}

async function plainDrag(page: Page): Promise<void> {
  await page.mouse.move(400, 300);
  await page.mouse.down();
  await page.mouse.move(460, 360, { steps: 12 });
  await page.mouse.up();
}

async function ctrlLeftDrag(page: Page): Promise<void> {
  await page.mouse.move(400, 300);
  await page.keyboard.down('Control');
  await page.mouse.down();
  await page.mouse.move(400, 360, { steps: 12 });
  await page.mouse.up();
  await page.keyboard.up('Control');
}

function readCamera(page: Page) {
  return page.evaluate(() => window.__mapTest?.camera ?? null);
}

test.describe('BaseMap drag integration', () => {
  test('emits complete plain-drag payloads', async ({ page }) => {
    await page.goto('/map/tilt');
    await waitForMapLoaded(page);
    await clearDragEvents(page);

    await plainDrag(page);
    await expect
      .poll(async () => {
        const events = await page.evaluate(
          () => window.__mapTest?.dragEvents ?? [],
        );
        return events.at(-1)?.type === 'map:dragEnd';
      })
      .toBe(true);

    const events = await page.evaluate(
      () => window.__mapTest?.dragEvents ?? [],
    );
    expect(events[0]?.type).toBe('map:dragStart');
    expect(events.at(-1)?.type).toBe('map:dragEnd');
    expect(
      events.slice(1, -1).every((event) => event.type === 'map:drag'),
    ).toBe(true);
    expect(events.slice(1, -1)).not.toHaveLength(0);

    for (const event of events) {
      expect(
        Object.keys(event.payload).sort((a, b) => a.localeCompare(b)),
      ).toEqual(DRAG_PAYLOAD_KEYS);
      expect(event.payload.id).toBe(MAP_ID);
      expect(event.payload.coordinate).not.toBeNull();
      expect(event.payload.coordinate).toHaveLength(2);
      expect(event.payload.coordinate?.every(Number.isFinite)).toBe(true);
      expect(event.payload.shiftKey).toBe(false);
      expect(event.payload.ctrlKey).toBe(false);
      expect(event.payload.altKey).toBe(false);
    }
  });

  test('emits no drag events for a tilt gesture', async ({ page }) => {
    await page.goto('/map/tilt');
    await waitForMapLoaded(page);
    await clearDragEvents(page);

    await ctrlLeftDrag(page);
    await page.waitForTimeout(250);

    expect(
      await page.evaluate(() => window.__mapTest?.dragEvents ?? []),
    ).toEqual([]);
  });

  test('emits dragEnd with a null coordinate when a 3D drag releases off the globe', async ({
    page,
  }) => {
    await page.goto('/map/globe');
    await waitForMapLoaded(page);
    await clearDragEvents(page);

    const box = await page.locator(MAP_CANVAS).boundingBox();
    if (!box) {
      throw new Error('map canvas has no bounding box');
    }

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width + 100, box.y + box.height / 2, {
      steps: 12,
    });
    await page.mouse.up();

    await expect
      .poll(async () => {
        const events = await page.evaluate(
          () => window.__mapTest?.dragEvents ?? [],
        );
        return events.at(-1)?.type === 'map:dragEnd';
      })
      .toBe(true);
    const dragEnd = await page.evaluate(() =>
      window.__mapTest?.dragEvents.at(-1),
    );

    expect(dragEnd).toEqual({
      type: 'map:dragEnd',
      payload: {
        id: 'globe',
        coordinate: null,
        shiftKey: false,
        ctrlKey: false,
        altKey: false,
      },
    });
  });

  test('does not pan after map:disablePan', async ({ page }) => {
    await page.goto('/map/tilt');
    await waitForMapLoaded(page);
    await page.evaluate((id) => {
      window.__mapTest?.emit('camera:setCenter', {
        id: id as UniqueId,
        longitude: 10,
        latitude: 20,
        zoom: 3,
      });
    }, MAP_ID);
    await expect
      .poll(() => readCamera(page))
      .toMatchObject({ longitude: 10, latitude: 20, zoom: 3 });

    await page.evaluate((id) => {
      window.__mapTest?.emit('map:disablePan', { id: id as UniqueId });
    }, MAP_ID);
    await plainDrag(page);
    await page.waitForTimeout(250);

    const camera = await readCamera(page);
    expect(camera?.longitude).toBeCloseTo(10, 10);
    expect(camera?.latitude).toBeCloseTo(20, 10);
  });
});
