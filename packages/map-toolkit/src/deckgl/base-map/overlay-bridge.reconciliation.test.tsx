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

import { ScatterplotLayer } from '@deck.gl/layers';
import { Deckgl, extend } from '@deckgl-fiber-renderer/dom';
import { render, waitFor } from '@testing-library/react';
import { createElement, StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OverlayBridge } from './overlay-bridge';
import { MapInstanceContext } from './use-map-instance';

type FakeMapLibreOverlay = {
  finalize: ReturnType<typeof vi.fn>;
  props: Record<string, unknown>;
  setProps: ReturnType<typeof vi.fn>;
};

const state = vi.hoisted(() => ({
  overlays: [] as FakeMapLibreOverlay[],
}));

vi.mock('@deck.gl/maplibre', () => ({
  MapLibreOverlay: class FakeMapLibreOverlay {
    finalize = vi.fn();
    props: Record<string, unknown>;
    setProps = vi.fn((props: Record<string, unknown>) => {
      this.props = { ...this.props, ...props };
    });

    constructor(props: Record<string, unknown>) {
      this.props = props;
      state.overlays.push(this);
    }
  },
}));

extend({ ScatterplotLayer });

afterEach(() => {
  state.overlays.length = 0;
});

describe('OverlayBridge reconciliation', () => {
  it('replays initial JSX layers to the attached MapLibreOverlay after replacing fiber’s temporary overlay', async () => {
    // Arrange
    const map = {
      addControl: vi.fn(),
      removeControl: vi.fn(),
    };

    // Act
    const { unmount } = render(
      <MapInstanceContext.Provider value={map as never}>
        <Deckgl controller={true} interleaved>
          <OverlayBridge controller={true}>
            {createElement('scatterplotLayer', { id: 'initial-scatterplot' })}
          </OverlayBridge>
        </Deckgl>
      </MapInstanceContext.Provider>,
    );

    // Assert
    await waitFor(() => {
      expect(state.overlays).toHaveLength(1);
      expect(map.addControl).toHaveBeenCalledExactlyOnceWith(state.overlays[0]);
      expect(state.overlays[0]?.setProps).toHaveBeenCalledWith({
        layers: expect.arrayContaining([
          expect.objectContaining({ id: 'initial-scatterplot' }),
        ]),
      });
    });

    const overlay = state.overlays[0] as FakeMapLibreOverlay;
    expect(map.addControl.mock.invocationCallOrder[0]).toBeLessThan(
      overlay.setProps.mock.invocationCallOrder[0] as number,
    );

    unmount();
    expect(map.removeControl).toHaveBeenCalledExactlyOnceWith(overlay);
  });

  it('attaches one live overlay after StrictMode replays the initial JSX layers', async () => {
    // Arrange
    const controls = new Set<FakeMapLibreOverlay>();
    const map = {
      addControl: vi.fn((overlay: FakeMapLibreOverlay) =>
        controls.add(overlay),
      ),
      removeControl: vi.fn((overlay: FakeMapLibreOverlay) =>
        controls.delete(overlay),
      ),
    };

    // Act
    const { unmount } = render(
      <StrictMode>
        <MapInstanceContext.Provider value={map as never}>
          <Deckgl controller={true} interleaved>
            <OverlayBridge controller={true}>
              {createElement('scatterplotLayer', { id: 'strict-scatterplot' })}
            </OverlayBridge>
          </Deckgl>
        </MapInstanceContext.Provider>
      </StrictMode>,
    );

    // Assert
    await waitFor(() => {
      expect(controls).toHaveLength(1);
      const overlay = [...controls][0];
      expect(overlay?.props.layers).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: 'strict-scatterplot' }),
        ]),
      );
    });
    expect(map.addControl).toHaveBeenCalledExactlyOnceWith([...controls][0]);
    expect(map.removeControl).not.toHaveBeenCalled();

    unmount();
  });
});
