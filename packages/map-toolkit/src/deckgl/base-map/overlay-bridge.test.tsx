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
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OverlayBridge } from './overlay-bridge';
import { MapInstanceContext } from './use-map-instance';
import type { ReactNode } from 'react';

type FakeOverlay = {
  props: Record<string, unknown>;
};

type FakeMap = {
  addControl: ReturnType<typeof vi.fn>;
  removeControl: ReturnType<typeof vi.fn>;
};

const state = vi.hoisted(() => ({
  overlays: [] as FakeOverlay[],
  setDeckgl: vi.fn(),
  storeState: undefined as unknown,
}));

vi.mock('@deck.gl/maplibre', () => ({
  MapLibreOverlay: class FakeMapLibreOverlay {
    props: Record<string, unknown>;

    constructor(props: Record<string, unknown>) {
      this.props = props;
      state.overlays.push(this);
    }
  },
}));

vi.mock('@deckgl-fiber-renderer/shared', () => ({
  useStore: {
    getState: () => state.storeState,
  },
}));

const STORE_ERROR =
  '@deckgl-fiber-renderer/shared@1.4.0 must expose store.setDeckgl for MapLibreOverlay.';

function createMap(): FakeMap {
  return { addControl: vi.fn(), removeControl: vi.fn() };
}

function withMap(map: FakeMap | null, children: ReactNode) {
  return (
    <MapInstanceContext.Provider value={map as never}>
      {children}
    </MapInstanceContext.Provider>
  );
}

beforeEach(() => {
  state.overlays.length = 0;
  state.setDeckgl.mockClear();
  state.storeState = { setDeckgl: state.setDeckgl };
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('OverlayBridge', () => {
  it('does not create an overlay before BaseMap provides an owned map', () => {
    // Act
    render(<OverlayBridge controller={true} pickingRadius={8} />);

    // Assert
    expect(state.overlays).toHaveLength(0);
    expect(state.setDeckgl).not.toHaveBeenCalled();
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['a non-object', 'store'],
    ['an object without setDeckgl', {}],
    ['an object with a non-function setDeckgl', { setDeckgl: 'nope' }],
  ])('should throw when the fiber store state is %s', (_label, storeState) => {
    // Arrange
    state.storeState = storeState;
    const map = createMap();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    // Act & Assert
    expect(() =>
      render(withMap(map, <OverlayBridge controller={true} />)),
    ).toThrow(STORE_ERROR);
    expect(state.overlays).toHaveLength(0);
    expect(map.addControl).not.toHaveBeenCalled();
  });

  it('should hand the overlay to fiber and attach it to the map', () => {
    // Arrange
    const map = createMap();

    // Act
    render(withMap(map, <OverlayBridge controller={true} pickingRadius={8} />));

    // Assert
    expect(state.overlays).toHaveLength(1);
    const overlay = state.overlays[0] as FakeOverlay;
    expect(state.setDeckgl).toHaveBeenCalledExactlyOnceWith(overlay);
    expect(map.addControl).toHaveBeenCalledExactlyOnceWith(overlay);
    expect(state.setDeckgl.mock.invocationCallOrder[0]).toBeLessThan(
      map.addControl.mock.invocationCallOrder[0] as number,
    );
    expect(overlay.props).toEqual({
      controller: true,
      interleaved: true,
      pickingRadius: 8,
    });
  });

  it('should default interleaved to true when omitted', () => {
    // Act
    render(withMap(createMap(), <OverlayBridge />));

    // Assert
    expect(state.overlays[0]?.props.interleaved).toBe(true);
  });

  it('should let an explicit interleaved=false override the default', () => {
    // Act
    render(withMap(createMap(), <OverlayBridge interleaved={false} />));

    // Assert
    expect(state.overlays[0]?.props.interleaved).toBe(false);
  });

  it('should remove the control from the map on unmount', () => {
    // Arrange
    const map = createMap();
    const { unmount } = render(withMap(map, <OverlayBridge />));
    const overlay = state.overlays[0];

    // Act
    unmount();

    // Assert
    expect(map.removeControl).toHaveBeenCalledExactlyOnceWith(overlay);
  });

  it('should remove the old overlay and attach a new one when the map changes', () => {
    // Arrange
    const mapA = createMap();
    const mapB = createMap();
    const { rerender } = render(withMap(mapA, <OverlayBridge />));
    const overlayA = state.overlays[0];

    // Act
    rerender(withMap(mapB, <OverlayBridge />));

    // Assert
    expect(state.overlays).toHaveLength(2);
    const overlayB = state.overlays[1];
    expect(mapA.removeControl).toHaveBeenCalledExactlyOnceWith(overlayA);
    expect(mapB.addControl).toHaveBeenCalledExactlyOnceWith(overlayB);
    expect(mapB.removeControl).not.toHaveBeenCalled();
    expect(state.setDeckgl).toHaveBeenCalledTimes(2);
    expect(state.setDeckgl).toHaveBeenLastCalledWith(overlayB);
  });

  it('should attach once the map becomes available and detach when it is cleared', () => {
    // Arrange
    const map = createMap();
    const { rerender } = render(withMap(null, <OverlayBridge />));
    expect(state.overlays).toHaveLength(0);

    // Act
    rerender(withMap(map, <OverlayBridge />));

    // Assert
    expect(state.overlays).toHaveLength(1);
    expect(map.addControl).toHaveBeenCalledExactlyOnceWith(state.overlays[0]);

    // Act
    rerender(withMap(null, <OverlayBridge />));

    // Assert
    expect(map.removeControl).toHaveBeenCalledExactlyOnceWith(
      state.overlays[0],
    );
    expect(state.overlays).toHaveLength(1);
  });

  it('should construct the overlay with the latest props at effect time', () => {
    // Arrange
    const map = createMap();
    const { rerender } = render(
      withMap(null, <OverlayBridge pickingRadius={1} />),
    );

    // Act
    rerender(withMap(map, <OverlayBridge pickingRadius={9} />));

    // Assert
    expect(state.overlays).toHaveLength(1);
    expect(state.overlays[0]?.props.pickingRadius).toBe(9);
  });

  it('should not recreate the overlay when only props change', () => {
    // Arrange
    const map = createMap();
    const { rerender } = render(
      withMap(map, <OverlayBridge pickingRadius={1} />),
    );

    // Act
    rerender(withMap(map, <OverlayBridge pickingRadius={2} />));

    // Assert
    expect(state.overlays).toHaveLength(1);
    expect(map.addControl).toHaveBeenCalledTimes(1);
    expect(map.removeControl).not.toHaveBeenCalled();
  });

  it('should remount children exactly once after attaching, then keep them stable', () => {
    // Arrange
    const mounts = vi.fn();

    function Probe() {
      useEffect(() => {
        mounts();
      }, []);

      return null;
    }

    const map = createMap();

    // Act
    const { rerender } = render(
      withMap(
        map,
        <OverlayBridge pickingRadius={1}>
          <Probe />
        </OverlayBridge>,
      ),
    );

    // Assert: initial mount plus one reconcile remount after the effect
    expect(mounts).toHaveBeenCalledTimes(2);

    // Act
    rerender(
      withMap(
        map,
        <OverlayBridge pickingRadius={2}>
          <Probe />
        </OverlayBridge>,
      ),
    );

    // Assert
    expect(mounts).toHaveBeenCalledTimes(2);
  });

  it('should not remount children while no map is available', () => {
    // Arrange
    const mounts = vi.fn();

    function Probe() {
      useEffect(() => {
        mounts();
      }, []);

      return null;
    }

    // Act
    render(
      withMap(
        null,
        <OverlayBridge>
          <Probe />
        </OverlayBridge>,
      ),
    );

    // Assert
    expect(mounts).toHaveBeenCalledTimes(1);
  });
});
