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
import { BaseMap } from '@accelint/map-toolkit/deckgl';
import { Activity, useCallback, useState } from 'react';
import '~/features/map/maplibre-worker';
import { DEFAULT_VIEW_STATE } from '@accelint/map-toolkit/shared/constants';
import { MapTestBridge } from '~/features/map/test-bridge';
import {
  MAP_TEST_DARK_STYLE_URL,
  MAP_TEST_LIGHT_STYLE_URL,
} from '~/features/map/test-style';
import type { UniqueId } from '@accelint/core';

const ALPHA_ID = 'alpha' as UniqueId;
const BETA_ID = 'beta' as UniqueId;
const LIFECYCLE_SYMBOL_DATA = [
  {
    id: 'lifecycle-center',
    sidc: '130301000011010100000000000000',
    position: [DEFAULT_VIEW_STATE.longitude, DEFAULT_VIEW_STATE.latitude],
  },
];

/**
 * Interactive test seam for BaseMap lifecycle and mutable-option integration
 * coverage. Its controls intentionally expose only the scenarios the browser
 * suite needs; it is not a consumer-facing example.
 *
 * @returns The lifecycle test route.
 */
export default function Page() {
  const [visible, setVisible] = useState(true);
  const [mounted, setMounted] = useState(true);
  const [id, setId] = useState(ALPHA_ID);
  const [styleUrl, setStyleUrl] = useState(MAP_TEST_DARK_STYLE_URL);
  const [maxZoom, setMaxZoom] = useState(18);
  const [loaded, setLoaded] = useState(false);
  const handleLoad = useCallback(() => {
    setLoaded(true);
  }, []);

  const toggleVisibility = useCallback(() => {
    setLoaded(false);
    setVisible((current) => !current);
  }, []);
  const toggleMounted = useCallback(() => {
    setLoaded(false);
    setMounted((current) => !current);
  }, []);
  const toggleId = useCallback(() => {
    setLoaded(false);
    setId((current) => (current === ALPHA_ID ? BETA_ID : ALPHA_ID));
  }, []);
  const toggleStyle = useCallback(() => {
    setStyleUrl((current) =>
      current === MAP_TEST_DARK_STYLE_URL
        ? MAP_TEST_LIGHT_STYLE_URL
        : MAP_TEST_DARK_STYLE_URL,
    );
  }, []);
  const lowerMaxZoom = useCallback(() => {
    setMaxZoom(10);
  }, []);

  return (
    <main>
      <div className='flex gap-s p-s'>
        <button onClick={toggleVisibility} type='button'>
          Toggle visibility
        </button>
        <button onClick={toggleMounted} type='button'>
          Toggle mounted
        </button>
        <button onClick={toggleId} type='button'>
          Toggle id
        </button>
        <button onClick={toggleStyle} type='button'>
          Toggle style
        </button>
        <button onClick={lowerMaxZoom} type='button'>
          Set max zoom to 10
        </button>
      </div>
      {mounted && (
        <Activity mode={visible ? 'visible' : 'hidden'}>
          <div className='h-500 w-1000'>
            <BaseMap
              className='h-full w-full'
              id={id}
              mapLibreOptions={{ maxZoom }}
              onLoad={handleLoad}
              styleUrl={styleUrl}
            >
              <symbolLayer
                data={LIFECYCLE_SYMBOL_DATA}
                defaultSymbolOptions={{ colorMode: 'Dark', square: true }}
                id='lifecycle-symbols'
                pickable
              />
            </BaseMap>
          </div>
          <MapTestBridge id={id} loaded={loaded} />
        </Activity>
      )}
    </main>
  );
}
