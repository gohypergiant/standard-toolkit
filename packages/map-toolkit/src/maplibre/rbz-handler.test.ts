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

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_RBZ_STYLE, RbzHandler } from './rbz-handler';

// ---------------------------------------------------------------------------
// Fakes
// ---------------------------------------------------------------------------

function makePoint(x: number, y: number) {
  return {
    x,
    y,
    equals: (other: { x: number; y: number }) => x === other.x && y === other.y,
    dist: (other: { x: number; y: number }) =>
      Math.hypot(x - other.x, y - other.y),
  };
}

type FakePoint = ReturnType<typeof makePoint>;

/**
 * Minimal MapLibre map fake. Captures container div, scroll-zoom handler, and
 * cameraForBounds/unproject calls so assertions can inspect them.
 */
function makeMap(containerWidth = 1920, containerHeight = 1080) {
  const container = document.createElement('div');
  Object.defineProperty(container, 'clientWidth', {
    get: () => containerWidth,
  });
  Object.defineProperty(container, 'clientHeight', {
    get: () => containerHeight,
  });

  const scrollZoom = {
    disable: vi.fn(),
    enable: vi.fn(),
  };

  const dragPan = {
    disable: vi.fn(),
    enable: vi.fn(),
  };

  const unproject = vi.fn(([x, y]: [number, number]) => ({
    lng: x / 10,
    lat: y / 10,
  }));
  const cameraForBounds = vi.fn<
    (
      bounds: [{ lng: number; lat: number }, { lng: number; lat: number }],
    ) => { center: [number, number]; zoom: number } | undefined
  >(() => ({
    center: [20, 20],
    zoom: 5,
  }));

  const jumpTo = vi.fn();
  const remove = vi.fn();
  const map = {
    getContainer: () => container,
    scrollZoom,
    dragPan,
    unproject,
    cameraForBounds,
    jumpTo,
    remove,
  };

  return {
    map,
    container,
    scrollZoom,
    dragPan,
    unproject,
    cameraForBounds,
    jumpTo,
    remove,
  };
}

function makeMouseEvent(button = 0): MouseEvent {
  return { button } as MouseEvent;
}

function makeKeyEvent(code: string): KeyboardEvent {
  return { code } as KeyboardEvent;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Dispatches a real KeyboardEvent on `window` to exercise the handler's
 * global keyboard listeners installed by `startListening()`.
 */
function dispatchKey(type: 'keydown' | 'keyup', key: string): void {
  window.dispatchEvent(new KeyboardEvent(type, { key }));
}

/**
 * Simulates a complete drag gesture: mousedown → one or more mousemoves → mouseup.
 * Returns the HandlerResult from mouseup (if any).
 */
function simulateDrag(
  handler: RbzHandler,
  start: FakePoint,
  end: FakePoint,
  intermediate: FakePoint[] = [],
) {
  handler.mousedown(makeMouseEvent(), start as never);
  for (const pt of intermediate) {
    handler.mousemove(makeMouseEvent(), pt as never);
  }
  handler.mousemove(makeMouseEvent(), end as never);
  return handler.mouseup(makeMouseEvent(), end as never);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('RbzHandler', () => {
  describe('constructor', () => {
    it('should be disabled and inactive by default', () => {
      const { map } = makeMap();

      const handler = new RbzHandler(map as never);

      expect(handler.isEnabled()).toBe(false);
      expect(handler.isActive()).toBe(false);
    });

    it('should append a selection box div to the map container', () => {
      const { map, container } = makeMap();

      new RbzHandler(map as never);

      expect(container.children).toHaveLength(1);
    });

    it('should apply default style to the selection box', () => {
      const { map, container } = makeMap();

      new RbzHandler(map as never);

      const box = container.children[0] as HTMLElement;
      // jsdom normalizes hex colors to rgb() in shorthand border property
      expect(box.style.border).toContain('rgb(57, 183, 250)'); // #39b7fa
      expect(box.style.border).toContain(`${DEFAULT_RBZ_STYLE.borderWidth}px`);
      expect(box.style.backgroundColor).toBe(DEFAULT_RBZ_STYLE.fillColor);
      expect(box.style.display).toBe('none');
    });

    it('should apply custom style overrides', () => {
      const { map, container } = makeMap();

      new RbzHandler(map as never, {
        style: { borderColor: '#FF0000', borderWidth: 4 },
      });

      const box = container.children[0] as HTMLElement;
      // jsdom normalizes hex to rgb() in the border shorthand
      expect(box.style.border).toContain('rgb(255, 0, 0)'); // #FF0000
      expect(box.style.border).toContain('4px');
      // fillColor should still be the default
      expect(box.style.backgroundColor).toBe(DEFAULT_RBZ_STYLE.fillColor);
    });
  });

  describe('enable / disable', () => {
    it('should enable the handler', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();

      expect(handler.isEnabled()).toBe(true);
    });

    it('should disable the handler', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.disable();

      expect(handler.isEnabled()).toBe(false);
    });

    it('should restore scroll zoom when disabled with a drag in progress', () => {
      const { map, scrollZoom } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);
      handler.disable();

      expect(scrollZoom.enable).toHaveBeenCalledOnce();
    });
  });

  describe('mousedown', () => {
    it('should do nothing when disabled', () => {
      const { map, scrollZoom } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);

      expect(scrollZoom.disable).not.toHaveBeenCalled();
    });

    it('should do nothing for non-primary mouse buttons', () => {
      const { map, scrollZoom } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(2), makePoint(100, 100) as never);

      expect(scrollZoom.disable).not.toHaveBeenCalled();
    });

    it('should suppress scroll zoom on primary click when enabled', () => {
      const { map, scrollZoom } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);

      expect(scrollZoom.disable).toHaveBeenCalledOnce();
    });

    it('should reset _isDrawing to false on each new mousedown', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      // First gesture — draw something
      simulateDrag(handler, makePoint(100, 100), makePoint(200, 200));

      // Re-enable and start a new mousedown before moving
      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(50, 50) as never);

      expect(handler.isActive()).toBe(false);
    });

    it('should suppress scroll zoom only once when mousedown fires multiple times', () => {
      const { map, scrollZoom } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);
      handler.mousedown(makeMouseEvent(), makePoint(110, 110) as never);

      expect(scrollZoom.disable).toHaveBeenCalledOnce();
    });
  });

  describe('mousemove', () => {
    it('should do nothing when disabled', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.mousemove(makeMouseEvent(), makePoint(200, 200) as never);

      expect(handler.isActive()).toBe(false);
    });

    it('should not activate when no mousedown has occurred', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousemove(makeMouseEvent(), makePoint(200, 200) as never);

      expect(handler.isActive()).toBe(false);
    });

    it('should not set isDrawing when cursor is within the distance threshold', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);
      // 2px diagonal — below DISTANCE_THRESHOLD of 3
      handler.mousemove(makeMouseEvent(), makePoint(101, 101) as never);

      expect(handler.isActive()).toBe(false);
    });

    it('should set isDrawing when cursor exceeds the distance threshold', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);
      handler.mousemove(makeMouseEvent(), makePoint(150, 150) as never);

      expect(handler.isActive()).toBe(true);
    });
  });

  describe('mouseup', () => {
    it('should do nothing when disabled', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      const result = handler.mouseup(
        makeMouseEvent(),
        makePoint(200, 200) as never,
      );

      expect(result).toBeUndefined();
    });

    it('should do nothing for non-primary mouse buttons', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);
      handler.mousemove(makeMouseEvent(), makePoint(200, 200) as never);

      const result = handler.mouseup(
        makeMouseEvent(2),
        makePoint(200, 200) as never,
      );

      expect(result).toBeUndefined();
    });

    it('should return undefined when the cursor did not move enough to draw', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      // A 3px drag is at the threshold, so it is not a real selection.
      const result = simulateDrag(
        handler,
        makePoint(100, 100),
        makePoint(103, 100),
      );

      expect(result).toBeUndefined();
    });

    it('should return an easeTo result when a valid drag is completed', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      const result = simulateDrag(
        handler,
        makePoint(100, 100),
        makePoint(200, 200),
      );

      expect(result).toMatchObject({
        easeTo: {
          center: [20, 20],
          zoom: 5,
          essential: true,
        },
      });
    });

    it('should compute the camera with cameraForBounds', () => {
      const { map, cameraForBounds } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      simulateDrag(handler, makePoint(100, 100), makePoint(200, 200));

      expect(cameraForBounds).toHaveBeenCalledWith([
        { lng: 10, lat: 20 },
        { lng: 20, lat: 10 },
      ]);
    });

    it('should return undefined when cameraForBounds cannot calculate a camera', () => {
      const { map, cameraForBounds } = makeMap();
      cameraForBounds.mockReturnValueOnce(undefined);
      const handler = new RbzHandler(map as never);

      handler.enable();
      const result = simulateDrag(
        handler,
        makePoint(100, 100),
        makePoint(200, 200),
      );

      expect(result).toBeUndefined();
    });

    it('should disable itself after a completed gesture', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      simulateDrag(handler, makePoint(100, 100), makePoint(200, 200));

      expect(handler.isEnabled()).toBe(false);
    });

    it('should disable itself after a click (no real drag)', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      simulateDrag(handler, makePoint(100, 100), makePoint(101, 100));

      expect(handler.isEnabled()).toBe(false);
    });

    it('should restore scroll zoom on mouseup', () => {
      const { map, scrollZoom } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      simulateDrag(handler, makePoint(100, 100), makePoint(200, 200));

      expect(scrollZoom.enable).toHaveBeenCalledOnce();
    });
  });

  describe('keydown', () => {
    it('should do nothing when disabled', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.keydown(makeKeyEvent('Escape'));

      expect(handler.isEnabled()).toBe(false);
    });

    it('should cancel an in-progress drag on Escape', () => {
      const { map, scrollZoom } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);
      handler.mousemove(makeMouseEvent(), makePoint(200, 200) as never);

      handler.keydown(makeKeyEvent('Escape'));

      expect(handler.isEnabled()).toBe(false);
      expect(handler.isActive()).toBe(false);
      expect(scrollZoom.enable).toHaveBeenCalledOnce();
    });

    it('should ignore non-Escape keys', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.keydown(makeKeyEvent('Enter'));

      expect(handler.isEnabled()).toBe(true);
    });
  });

  describe('v6 gesture cleanup', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('completes a mid-drag programmatic camera move without reset', async () => {
      const { map, container, jumpTo, cameraForBounds } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);
      handler.mousemove(makeMouseEvent(), makePoint(200, 200) as never);
      await vi.runAllTimersAsync();
      expect((container.children[0] as HTMLElement).style.display).toBe(
        'block',
      );

      map.jumpTo({ center: [10, 20], zoom: 5 });
      expect(jumpTo).toHaveBeenCalledOnce();
      expect(handler.isActive()).toBe(true);

      const result = handler.mouseup(
        makeMouseEvent(),
        makePoint(200, 200) as never,
      );

      expect(result).toMatchObject({ easeTo: expect.any(Object) });
      expect(cameraForBounds).toHaveBeenCalledOnce();
      expect(handler.isActive()).toBe(false);
      expect((container.children[0] as HTMLElement).style.display).toBe('none');
    });

    it('cancels on Escape so a later mouseup does not zoom', async () => {
      const { map, container, cameraForBounds } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);
      handler.mousemove(makeMouseEvent(), makePoint(200, 200) as never);
      await vi.runAllTimersAsync();
      expect((container.children[0] as HTMLElement).style.display).toBe(
        'block',
      );

      handler.keydown(makeKeyEvent('Escape'));
      const result = handler.mouseup(
        makeMouseEvent(),
        makePoint(200, 200) as never,
      );

      expect(result).toBeUndefined();
      expect(cameraForBounds).not.toHaveBeenCalled();
      expect(handler.isActive()).toBe(false);
      expect((container.children[0] as HTMLElement).style.display).toBe('none');
    });

    it('clears state when the window blurs', async () => {
      const { map, container, scrollZoom } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);
      handler.mousemove(makeMouseEvent(), makePoint(200, 200) as never);
      await vi.runAllTimersAsync();

      // HandlerManager calls reset() when its window blur listener fires.
      handler.reset();

      expect(handler.isEnabled()).toBe(false);
      expect(handler.isActive()).toBe(false);
      expect(scrollZoom.enable).toHaveBeenCalledOnce();
      expect((container.children[0] as HTMLElement).style.display).toBe('none');
    });

    it('clears state when an earlier active handler blocks RBZ', async () => {
      const { map, container, scrollZoom } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);
      handler.mousemove(makeMouseEvent(), makePoint(200, 200) as never);
      await vi.runAllTimersAsync();

      // HandlerManager calls reset() when an earlier active handler blocks RBZ.
      handler.reset();

      expect(handler.isEnabled()).toBe(false);
      expect(handler.isActive()).toBe(false);
      expect(scrollZoom.enable).toHaveBeenCalledOnce();
      expect((container.children[0] as HTMLElement).style.display).toBe('none');
    });
  });

  describe('reset', () => {
    it('should clear drawing state', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);
      handler.mousemove(makeMouseEvent(), makePoint(200, 200) as never);

      handler.reset();

      expect(handler.isActive()).toBe(false);
    });

    it('should restore scroll zoom when MapLibre cancels an in-progress gesture', () => {
      // MapLibre v6 resets handlers when input is cancelled (for example, on
      // window blur), not for programmatic camera transitions.
      const { map, scrollZoom } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);
      expect(scrollZoom.disable).toHaveBeenCalledOnce();

      handler.reset();

      expect(scrollZoom.enable).toHaveBeenCalledOnce();
      expect(handler.isEnabled()).toBe(false);
    });
  });

  describe('origin option', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should place the box from the top-left by default (topLeft origin)', async () => {
      const { map, container } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);
      // Drag right and down
      handler.mousemove(makeMouseEvent(), makePoint(200, 200) as never);

      // flush rAF
      await vi.runAllTimersAsync();

      const box = container.children[0] as HTMLElement;
      // Box should be anchored at start (100,100) and extend to (200,200)
      expect(box.style.transform).toBe('translate(100px, 100px)');
      expect(box.style.width).toBe('100px');
      expect(box.style.height).toBe('100px');
    });

    it('should place the box from the top-left when dragging up-left (topLeft origin)', async () => {
      const { map, container } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(200, 200) as never);
      // Drag up and left
      handler.mousemove(makeMouseEvent(), makePoint(100, 100) as never);

      await vi.runAllTimersAsync();

      const box = container.children[0] as HTMLElement;
      // Box extends from (100,100) to (200,200) — upper-left corner at (100,100)
      expect(box.style.transform).toBe('translate(100px, 100px)');
      expect(box.style.width).toBe('100px');
      expect(box.style.height).toBe('100px');
    });

    it('should place the box from the center when origin is center', async () => {
      const { map, container } = makeMap();
      const handler = new RbzHandler(map as never, { origin: 'center' });

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(200, 200) as never);
      // Move 50px right and 30px down → half-widths
      handler.mousemove(makeMouseEvent(), makePoint(250, 230) as never);

      await vi.runAllTimersAsync();

      const box = container.children[0] as HTMLElement;
      // Width = deltaX * 2 = 100; Height = deltaY * 2 = 60
      expect(box.style.transform).toBe('translate(150px, 170px)');
      expect(box.style.width).toBe('100px');
      expect(box.style.height).toBe('60px');
    });
  });

  describe('constrainAspectRatio option', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should constrain the rectangle to the viewport aspect ratio when enabled', async () => {
      // 1920×1080 = 16:9 aspect ratio
      const { map, container } = makeMap(1920, 1080);
      const handler = new RbzHandler(map as never, {
        constrainAspectRatio: true,
      });

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);
      // Drag a wide rectangle — deltaX=200, deltaY=10 → pointer angle is ~3°, below threshold
      handler.mousemove(makeMouseEvent(), makePoint(300, 110) as never);

      await vi.runAllTimersAsync();

      const box = container.children[0] as HTMLElement;
      const width = Number.parseInt(box.style.width, 10);
      const height = Number.parseInt(box.style.height, 10);

      // The ratio width/height should approximate the viewport ratio (1.78)
      expect(width / height).toBeCloseTo(1920 / 1080, 1);
    });

    it('should allow freeform rectangles when constrainAspectRatio is false (default)', async () => {
      const { map, container } = makeMap(1920, 1080);
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);
      handler.mousemove(makeMouseEvent(), makePoint(300, 150) as never);

      await vi.runAllTimersAsync();

      const box = container.children[0] as HTMLElement;
      expect(box.style.width).toBe('200px');
      expect(box.style.height).toBe('50px');
    });

    it('should constrain the rectangle when dragging in a tall direction', async () => {
      // 1920×1080 viewport; aspectRatioAngle ≈ 29.36°. A tall drag (pointer
      // angle ≥ threshold) takes the `width = deltaY * aspectRatio` branch.
      const { map, container } = makeMap(1920, 1080);
      const handler = new RbzHandler(map as never, {
        constrainAspectRatio: true,
      });

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(100, 100) as never);
      // deltaX=20, deltaY=200 → pointer angle ≈ 84°, well above threshold
      handler.mousemove(makeMouseEvent(), makePoint(120, 300) as never);

      await vi.runAllTimersAsync();

      const box = container.children[0] as HTMLElement;
      const width = Number.parseInt(box.style.width, 10);
      const height = Number.parseInt(box.style.height, 10);

      // Height is driven by deltaY; width is scaled to match viewport ratio.
      expect(height).toBe(200);
      expect(width / height).toBeCloseTo(1920 / 1080, 1);
    });

    it('should constrain the rectangle when origin is center', async () => {
      // Center origin doubles width/height symmetrically from the start point.
      // Aspect ratio should still be preserved.
      const { map, container } = makeMap(1920, 1080);
      const handler = new RbzHandler(map as never, {
        constrainAspectRatio: true,
        origin: 'center',
      });

      handler.enable();
      handler.mousedown(makeMouseEvent(), makePoint(500, 500) as never);
      // Wide drag: deltaX=200, deltaY=10 → below threshold, width = deltaX
      handler.mousemove(makeMouseEvent(), makePoint(700, 510) as never);

      await vi.runAllTimersAsync();

      const box = container.children[0] as HTMLElement;
      const width = Number.parseInt(box.style.width, 10);
      const height = Number.parseInt(box.style.height, 10);

      // Aspect ratio should match viewport
      expect(width / height).toBeCloseTo(1920 / 1080, 1);
      // Center origin places start at the box center
      expect(box.style.transform).toBe(
        `translate(${500 - width / 2}px, ${500 - height / 2}px)`,
      );
    });
  });

  describe('buffer option', () => {
    it('should expand SW/NE bounds before cameraForBounds when buffer is configured', () => {
      const { map, cameraForBounds, unproject } = makeMap();
      const handler = new RbzHandler(map as never, {
        buffer: { amount: 10, unit: 'kilometers' },
      });

      handler.enable();
      const result = simulateDrag(
        handler,
        makePoint(100, 100),
        makePoint(300, 300),
      );
      expect(result).toMatchObject({ easeTo: expect.any(Object) });

      expect(unproject).toHaveBeenCalledTimes(2);
      expect(cameraForBounds).toHaveBeenCalledOnce();

      // cameraForBounds([sw, ne]) → calls[0][0] is the [sw, ne] array
      // biome-ignore lint/correctness/noUnsafeOptionalChaining: cameraForBounds.mock.calls[0] might be undefined
      const [sw, ne] = cameraForBounds.mock.calls[0]?.[0] as [
        { lng: number; lat: number },
        { lng: number; lat: number },
      ];

      // The fake unproject returns {lng: x/10, lat: y/10}.
      // Pixel SW = bottom-left = [100, 300] → {lng: 10, lat: 30}
      // After 10km SW buffer (bearing 225°), lng and lat should decrease.
      expect(sw.lng).toBeLessThan(10);
      expect(sw.lat).toBeLessThan(30);

      // Pixel NE = top-right = [300, 100] → {lng: 30, lat: 10}
      // After 10km NE buffer (bearing 45°), lng and lat should increase.
      expect(ne.lng).toBeGreaterThan(30);
      expect(ne.lat).toBeGreaterThan(10);
    });

    it('should not modify bounds when no buffer is configured', () => {
      const { map, cameraForBounds, unproject } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      const result = simulateDrag(
        handler,
        makePoint(100, 100),
        makePoint(300, 300),
      );
      expect(result).toMatchObject({ easeTo: expect.any(Object) });

      expect(unproject).toHaveBeenCalledTimes(2);
      // biome-ignore lint/correctness/noUnsafeOptionalChaining: cameraForBounds.mock.calls[0] might be undefined
      const [sw, ne] = cameraForBounds.mock.calls[0]?.[0] as [
        { lng: number; lat: number },
        { lng: number; lat: number },
      ];

      // No buffer — values should be exactly what unproject returned
      // SW pixel = [100, 300] → {lng: 10, lat: 30}
      expect(sw).toStrictEqual({ lng: 10, lat: 30 });
      // NE pixel = [300, 100] → {lng: 30, lat: 10}
      expect(ne).toStrictEqual({ lng: 30, lat: 10 });
    });
  });

  describe('startListening / stopListening', () => {
    it('ignores key-repeat Shift keydowns so a held Shift cannot re-arm the handler', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);
      handler.startListening();

      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Shift', repeat: true }),
      );

      expect(handler.isEnabled()).toBe(false);
      handler.destroy();
    });

    it('should enable the handler and disable dragPan on Shift keydown after startListening', () => {
      const { map, dragPan } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.startListening();
      dispatchKey('keydown', 'Shift');

      expect(handler.isEnabled()).toBe(true);
      expect(dragPan.disable).toHaveBeenCalledOnce();

      handler.destroy();
    });

    it('should disable the handler and re-enable dragPan on Shift keyup', () => {
      const { map, dragPan } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.startListening();
      dispatchKey('keydown', 'Shift');
      dispatchKey('keyup', 'Shift');

      expect(handler.isEnabled()).toBe(false);
      expect(dragPan.enable).toHaveBeenCalledOnce();

      handler.destroy();
    });

    it('should ignore non-Shift keys', () => {
      const { map, dragPan } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.startListening();
      dispatchKey('keydown', 'Control');
      dispatchKey('keydown', 'a');

      expect(handler.isEnabled()).toBe(false);
      expect(dragPan.disable).not.toHaveBeenCalled();

      handler.destroy();
    });

    it('should not respond to Shift after stopListening', () => {
      const { map, dragPan } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.startListening();
      handler.stopListening();
      dispatchKey('keydown', 'Shift');

      expect(handler.isEnabled()).toBe(false);
      expect(dragPan.disable).not.toHaveBeenCalled();

      handler.destroy();
    });

    it('should disable the handler when stopListening is called while active', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.startListening();
      dispatchKey('keydown', 'Shift');
      expect(handler.isEnabled()).toBe(true);

      handler.stopListening();

      expect(handler.isEnabled()).toBe(false);

      handler.destroy();
    });

    it('should re-enable dragPan when stopListening is called while armed', () => {
      const { map, dragPan } = makeMap();
      const handler = new RbzHandler(map as never);
      handler.startListening();
      dispatchKey('keydown', 'Shift');
      expect(dragPan.disable).toHaveBeenCalledOnce();

      handler.stopListening();

      expect(dragPan.enable).toHaveBeenCalledOnce();

      handler.destroy();
    });

    it('should leave dragPan alone when stopListening is called while not armed', () => {
      const { map, dragPan } = makeMap();
      const handler = new RbzHandler(map as never);
      handler.startListening();

      handler.stopListening();

      expect(dragPan.enable).not.toHaveBeenCalled();

      handler.destroy();
    });

    it('should be idempotent — calling startListening twice attaches listeners once', () => {
      const { map, dragPan } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.startListening();
      handler.startListening();
      dispatchKey('keydown', 'Shift');

      // If listeners were attached twice, dragPan.disable would be called twice
      expect(dragPan.disable).toHaveBeenCalledOnce();

      handler.destroy();
    });

    it('should be idempotent — calling stopListening without startListening is safe', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      expect(() => handler.stopListening()).not.toThrow();

      handler.destroy();
    });
  });

  describe('shouldActivate option', () => {
    it('should activate when shouldActivate returns true', () => {
      const { map, dragPan } = makeMap();
      const handler = new RbzHandler(map as never, {
        shouldActivate: () => true,
      });

      handler.startListening();
      dispatchKey('keydown', 'Shift');

      expect(handler.isEnabled()).toBe(true);
      expect(dragPan.disable).toHaveBeenCalledOnce();

      handler.destroy();
    });

    it('should skip activation when shouldActivate returns false', () => {
      const { map, dragPan } = makeMap();
      const handler = new RbzHandler(map as never, {
        shouldActivate: () => false,
      });

      handler.startListening();
      dispatchKey('keydown', 'Shift');

      expect(handler.isEnabled()).toBe(false);
      expect(dragPan.disable).not.toHaveBeenCalled();

      handler.destroy();
    });

    it('should check shouldActivate on each Shift press', () => {
      const { map } = makeMap();
      let allowed = false;
      const handler = new RbzHandler(map as never, {
        shouldActivate: () => allowed,
      });

      handler.startListening();

      dispatchKey('keydown', 'Shift');
      expect(handler.isEnabled()).toBe(false);

      dispatchKey('keyup', 'Shift');
      allowed = true;

      dispatchKey('keydown', 'Shift');
      expect(handler.isEnabled()).toBe(true);

      handler.destroy();
    });
  });

  describe('destroy', () => {
    it('should remove the selection box from the container', () => {
      const { map, container } = makeMap();
      const handler = new RbzHandler(map as never);

      expect(container.children).toHaveLength(1);

      handler.destroy();

      expect(container.children).toHaveLength(0);
    });

    it('should disable the handler on destroy', () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      handler.destroy();

      expect(handler.isEnabled()).toBe(false);
    });

    it('should stop listening on destroy', () => {
      const { map, dragPan } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.startListening();
      handler.destroy();

      // After destroy, Shift keydown should have no effect
      dispatchKey('keydown', 'Shift');
      expect(dragPan.disable).not.toHaveBeenCalled();
    });

    it('should not throw when destroyed after the map is removed', () => {
      const { map, remove } = makeMap();
      const handler = new RbzHandler(map as never);

      map.remove();

      expect(remove).toHaveBeenCalledOnce();
      expect(() => handler.destroy()).not.toThrow();
    });
  });

  describe('easeTo arguments', () => {
    it("should return an essential easeTo result that keeps MapLibre's default easing", () => {
      const { map } = makeMap();
      const handler = new RbzHandler(map as never);

      handler.enable();
      const result = simulateDrag(
        handler,
        makePoint(100, 100),
        makePoint(200, 200),
      );

      // The old `fitBounds({ linear: true })` meant "ease, don't fly", not a
      // linear curve. Leaving `easing` unset keeps MapLibre's default ease.
      expect(result?.easeTo).toMatchObject({ essential: true });
      expect(result?.easeTo).not.toHaveProperty('easing');
    });
  });
});
