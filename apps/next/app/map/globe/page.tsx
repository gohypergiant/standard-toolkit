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

'use client';

import 'client-only';
import '@accelint/map-toolkit/deckgl/symbol-layer/fiber';
import '@accelint/map-toolkit/deckgl/text-layer/fiber';
import { BaseMap } from '@accelint/map-toolkit/deckgl';
import { DEFAULT_VIEW_STATE } from '@accelint/map-toolkit/shared/constants';
import { ScatterplotLayer } from '@deck.gl/layers';
import { extend } from '@deckgl-fiber-renderer/dom';
import { useCallback, useState } from 'react';
import '~/features/map/maplibre-worker';
import { MapTestBridge } from '~/features/map/test-bridge';
import {
  MAP_TEST_DARK_STYLE_URL,
  MAP_TEST_LIGHT_STYLE_URL,
} from '~/features/map/test-style';
import type { UniqueId } from '@accelint/core';

const MAP_ID = 'globe' as UniqueId;

type GlobeLayerDatum = {
  id: string;
  position: [number, number];
  sidc: string;
  text: string;
};

type GlobePixelSnapshot = {
  hasBackgroundCorners: boolean;
  layerPixelCount: number;
};

extend({ ScatterplotLayer });

declare global {
  interface Window {
    __globePixelSnapshot?: GlobePixelSnapshot;
  }

  namespace React {
    // biome-ignore lint/style/useNamingConvention: Built-in React namespace.
    namespace JSX {
      interface IntrinsicElements {
        scatterplotLayer: ConstructorParameters<typeof ScatterplotLayer>[0];
      }
    }
  }
}

function recordGlobePixels({ gl }: { gl: WebGL2RenderingContext }): void {
  const { drawingBufferHeight: height, drawingBufferWidth: width } = gl;
  const pixels = new Uint8Array(width * height * 4);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

  const isLayerColor = (offset: number): boolean =>
    pixels[offset]! > 200 &&
    pixels[offset + 1]! >= 30 &&
    pixels[offset + 1]! <= 130 &&
    pixels[offset + 2]! < 130 &&
    pixels[offset + 3]! > 0;

  let layerPixelCount = 0;
  for (let offset = 0; offset < pixels.length; offset += 4) {
    if (isLayerColor(offset)) {
      layerPixelCount += 1;
    }
  }

  const cornerOffsets = [
    0,
    (width - 1) * 4,
    (height - 1) * width * 4,
    ((height - 1) * width + width - 1) * 4,
  ];
  const hasBackgroundCorners = cornerOffsets.every(
    (offset) => pixels[offset + 3]! > 0 && !isLayerColor(offset),
  );

  window.__globePixelSnapshot = { hasBackgroundCorners, layerPixelCount };
}

const GLOBE_LAYER_DATA: GlobeLayerDatum[] = [
  {
    id: 'center',
    position: [DEFAULT_VIEW_STATE.longitude, DEFAULT_VIEW_STATE.latitude],
    sidc: '130301000011010100000000000000',
    text: 'Washington, D.C.',
  },
  {
    id: 'west',
    position: [-122.4786, 37.8199],
    sidc: '130340000015011300000000000000',
    text: 'Golden Gate Bridge',
  },
  {
    id: 'southwest',
    position: [-112.1401, 36.1069],
    sidc: '130540000014080000000000000000',
    text: 'Grand Canyon',
  },
];

/**
 * Globe rendering route for the browser integration suite.
 *
 * @returns A globe BaseMap with scatterplot, text, and icon layers.
 */
export default function Page() {
  const [loaded, setLoaded] = useState(false);
  const [styleUrl, setStyleUrl] = useState(MAP_TEST_DARK_STYLE_URL);
  const handleLoad = useCallback(() => {
    setLoaded(true);
  }, []);
  const toggleStyle = useCallback(() => {
    setStyleUrl((current) =>
      current === MAP_TEST_DARK_STYLE_URL
        ? MAP_TEST_LIGHT_STYLE_URL
        : MAP_TEST_DARK_STYLE_URL,
    );
  }, []);

  return (
    <main className='h-[calc(100vh-48px)] w-full'>
      <button className='absolute z-10 m-s' onClick={toggleStyle} type='button'>
        Toggle style
      </button>
      <BaseMap
        className='h-full w-full'
        defaultView='3D'
        id={MAP_ID}
        initialViewState={DEFAULT_VIEW_STATE}
        onAfterRender={recordGlobePixels}
        onLoad={handleLoad}
        styleUrl={styleUrl}
      >
        <scatterplotLayer
          data={GLOBE_LAYER_DATA}
          getFillColor={[255, 80, 80, 255]}
          getPosition={(datum: unknown) => (datum as GlobeLayerDatum).position}
          getRadius={80_000}
          id='globe-scatterplot'
          radiusMinPixels={8}
        />
        <textLayer
          data={GLOBE_LAYER_DATA}
          getColor={[255, 255, 255, 255]}
          getPosition={(datum: unknown) => (datum as GlobeLayerDatum).position}
          getSize={16}
          getText={(datum: unknown) => (datum as GlobeLayerDatum).text}
          getTextAnchor='middle'
          id='globe-text'
          outlineColor={[0, 0, 0, 255]}
        />
        <symbolLayer
          data={GLOBE_LAYER_DATA}
          defaultSymbolOptions={{ colorMode: 'Dark', square: true }}
          getPosition={(datum: unknown) => (datum as GlobeLayerDatum).position}
          id='globe-icons'
        />
      </BaseMap>
      <MapTestBridge id={MAP_ID} loaded={loaded} />
    </main>
  );
}
