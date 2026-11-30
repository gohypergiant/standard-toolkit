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
import { BaseMap } from '@accelint/map-toolkit/deckgl';
import { useCallback, useState } from 'react';
import '~/features/map/maplibre-worker';
import { MapTestBridge } from '~/features/map/test-bridge';
import { MAP_TEST_DARK_STYLE_URL } from '~/features/map/test-style';
import type { UniqueId } from '@accelint/core';

const ALPHA_ID = 'alpha' as UniqueId;
const BETA_ID = 'beta' as UniqueId;

/**
 * Renders two independently-addressable BaseMap instances for browser tests.
 *
 * @returns The multi-map test route.
 */
export default function Page() {
  const [loaded, setLoaded] = useState(false);
  const handleLoad = useCallback(() => {
    setLoaded(true);
  }, []);

  return (
    <main className='grid h-dvh grid-cols-2 gap-s p-s'>
      <div className='min-h-0'>
        <BaseMap
          className='h-full w-full'
          id={ALPHA_ID}
          onLoad={handleLoad}
          styleUrl={MAP_TEST_DARK_STYLE_URL}
        />
      </div>
      <div className='min-h-0'>
        <BaseMap
          className='h-full w-full'
          id={BETA_ID}
          onLoad={handleLoad}
          styleUrl={MAP_TEST_DARK_STYLE_URL}
        />
      </div>
      <MapTestBridge id={ALPHA_ID} ids={[BETA_ID]} loaded={loaded} />
    </main>
  );
}
