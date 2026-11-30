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

import { render } from '@testing-library/react';
import { Activity, StrictMode, useRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useMapInstance } from './use-map-instance';
import type { UniqueId } from '@accelint/core';
import type { RefObject } from 'react';
import type { RbzHandler } from '@/maplibre/rbz-handler';
import type { CameraState } from '../../camera';

const state = vi.hoisted(() => ({
  clearAllMapStores: vi.fn(),
  creationError: null as Error | null,
  instances: [] as Array<{
    remove: ReturnType<typeof vi.fn>;
    options: Record<string, unknown>;
  }>,
  order: [] as string[],
}));

vi.mock('@/shared/cleanup', () => ({
  clearAllMapStores: (id: string) => {
    state.order.push(`clear:${id}`);
    state.clearAllMapStores(id);
  },
}));

vi.mock('maplibre-gl', () => ({
  Map: class FakeMap {
    remove = vi.fn(() => {
      state.order.push('remove');
    });

    options: Record<string, unknown>;

    constructor(options: Record<string, unknown>) {
      this.options = options;

      if (state.creationError) {
        throw state.creationError;
      }
      state.instances.push(this);
    }
  },
}));

const CAMERA_STATE: CameraState = {
  latitude: 20,
  longitude: 10,
  zoom: 5,
  pitch: 45,
  projection: 'mercator',
  rotation: 30,
  view: '2.5D',
};

type HarnessProps = {
  id: UniqueId;
};

function MapHarness({ id }: HarnessProps) {
  const rbzRef = useRef({
    destroy: vi.fn(() => {
      state.order.push('rbz.destroy');
    }),
  });
  const { containerRef } = useMapInstance({
    id,
    styleUrl: 'https://example.test/style.json',
    mapLibreOptions: { doubleClickZoom: false },
    cameraState: CAMERA_STATE,
    canvasContextAttributes: { contextType: 'webgl2' },
    rbzRef: rbzRef as RefObject<RbzHandler | null>,
  });

  return <div ref={containerRef} />;
}

beforeEach(() => {
  state.clearAllMapStores.mockClear();
  state.creationError = null;
  state.instances.length = 0;
  state.order.length = 0;
});

describe('useMapInstance', () => {
  it('creates one map instance with the current camera when mounted', () => {
    render(<MapHarness id={'main' as UniqueId} />);

    expect(state.instances).toHaveLength(1);
    expect(state.instances[0]?.options).toMatchObject({
      style: 'https://example.test/style.json',
      center: [10, 20],
      zoom: 5,
      bearing: 30,
      pitch: 45,
      doubleClickZoom: false,
      canvasContextAttributes: { contextType: 'webgl2' },
    });
    expect(state.instances[0]?.options.container).toBeInstanceOf(
      HTMLDivElement,
    );
  });

  it('recreates the map and clears the old id when id changes', () => {
    const { rerender } = render(<MapHarness id={'a' as UniqueId} />);

    rerender(<MapHarness id={'b' as UniqueId} />);

    expect(state.instances).toHaveLength(2);
    expect(state.instances[0]?.remove).toHaveBeenCalledExactlyOnceWith();
    expect(state.clearAllMapStores).toHaveBeenCalledExactlyOnceWith('a');
  });

  it('destroys RBZ, removes the map, then clears stores on unmount', () => {
    const { unmount } = render(<MapHarness id={'main' as UniqueId} />);

    unmount();

    expect(state.order).toEqual(['rbz.destroy', 'remove', 'clear:main']);
    expect(state.clearAllMapStores).toHaveBeenCalledExactlyOnceWith('main');
  });

  it('leaves one live map after React StrictMode remounts it', () => {
    render(
      <StrictMode>
        <MapHarness id={'main' as UniqueId} />
      </StrictMode>,
    );

    expect(state.instances).toHaveLength(2);
    expect(state.instances[0]?.remove).toHaveBeenCalledExactlyOnceWith();
    expect(state.instances[1]?.remove).not.toHaveBeenCalled();
  });

  it('recreates the map when an Activity is hidden and shown', () => {
    const { rerender } = render(
      <Activity mode='visible'>
        <MapHarness id={'main' as UniqueId} />
      </Activity>,
    );

    rerender(
      <Activity mode='hidden'>
        <MapHarness id={'main' as UniqueId} />
      </Activity>,
    );
    rerender(
      <Activity mode='visible'>
        <MapHarness id={'main' as UniqueId} />
      </Activity>,
    );

    expect(state.instances).toHaveLength(2);
    expect(state.instances[0]?.remove).toHaveBeenCalledExactlyOnceWith();
    expect(state.instances[1]?.remove).not.toHaveBeenCalled();
  });

  it('logs a constructor failure and leaves the container mounted', () => {
    const error = new Error('WebGL2 unavailable');
    state.creationError = error;
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    const { container, unmount } = render(
      <MapHarness id={'main' as UniqueId} />,
    );

    expect(consoleError).toHaveBeenCalledExactlyOnceWith(error);
    expect(state.instances).toHaveLength(0);
    expect(container.querySelector('div')).toBeInstanceOf(HTMLDivElement);

    unmount();

    expect(state.order).toEqual([]);
    expect(state.clearAllMapStores).not.toHaveBeenCalled();
  });
});
