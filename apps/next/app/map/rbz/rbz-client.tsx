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
import { useMeasurement } from '@accelint/map-toolkit/deckgl/measurement-layer';
import { useCallback, useState } from 'react';
import '~/features/map/maplibre-worker';
import { MapTestBridge } from '~/features/map/test-bridge';
import { MAP_TEST_DARK_STYLE_URL } from '~/features/map/test-style';
import type { UniqueId } from '@accelint/core';
import type { RbzOptions } from '@accelint/map-toolkit/maplibre';
import type { ReactNode } from 'react';

const ALPHA_ID = 'alpha' as UniqueId;
const BETA_ID = 'beta' as UniqueId;
const MAIN_ID = 'main' as UniqueId;

export type RbzOptionMode =
  | 'center-origin'
  | 'constrained-aspect-ratio'
  | 'buffer'
  | 'default-style'
  | 'custom-style'
  | 'blocked-activation';

export type RbzControlMode = 'measurement' | 'native' | 'cleanup';

type RbzClientProps = {
  controlMode?: RbzControlMode;
  optionMode: RbzOptionMode | 'default';
};

const RBZ_OPTION_MODES: readonly RbzOptionMode[] = [
  'center-origin',
  'constrained-aspect-ratio',
  'buffer',
  'default-style',
  'custom-style',
  'blocked-activation',
];

const RBZ_OPTIONS: Record<RbzOptionMode, RbzOptions> = {
  'center-origin': { origin: 'center' },
  'constrained-aspect-ratio': { constrainAspectRatio: true },
  buffer: { buffer: { amount: 10, unit: 'nauticalmiles' } },
  'default-style': {},
  'custom-style': { style: { borderColor: '#ff0000' } },
  'blocked-activation': { shouldActivate: () => false },
};

function OptionLinks(): ReactNode {
  return (
    <nav className='fixed z-10 flex gap-s p-s'>
      {RBZ_OPTION_MODES.map((mode) => (
        <a href={`/map/rbz?option=${mode}`} key={mode}>
          {mode}
        </a>
      ))}
    </nav>
  );
}

function ShiftMeasurement(): null {
  useMeasurement(MAIN_ID, 'shift');

  return null;
}

type RbzControlsProps = {
  mode: RbzControlMode;
};

function RbzControls({ mode }: RbzControlsProps): ReactNode {
  const [loaded, setLoaded] = useState(false);
  const [mounted, setMounted] = useState(true);
  const [measurementMounted, setMeasurementMounted] = useState(true);
  const handleLoad = useCallback(() => {
    setLoaded(true);
  }, []);
  const unmountMap = useCallback(() => {
    setLoaded(false);
    setMounted(false);
  }, []);
  const unmountMeasurement = useCallback(() => {
    setMeasurementMounted(false);
  }, []);
  const enableRbz = mode !== 'native';

  return (
    <main className='h-dvh w-dvw'>
      {mode === 'cleanup' && (
        <button onClick={unmountMap} type='button'>
          Unmount map
        </button>
      )}
      {mode === 'measurement' && measurementMounted && (
        <button onClick={unmountMeasurement} type='button'>
          Unmount measurement
        </button>
      )}
      {mounted && (
        <div className='h-full w-full'>
          <BaseMap
            className='h-full w-full'
            enableRbz={enableRbz || undefined}
            id={MAIN_ID}
            onLoad={handleLoad}
            styleUrl={MAP_TEST_DARK_STYLE_URL}
          />
          {mode === 'measurement' && measurementMounted && <ShiftMeasurement />}
          <MapTestBridge id={MAIN_ID} loaded={loaded} />
        </div>
      )}
    </main>
  );
}

/**
 * Renders RBZ-enabled maps for real-browser rubber-band zoom coverage.
 * Option links load isolated maps so constructor-only RBZ options are applied
 * without remounting one of the two-map arming route in place.
 *
 * @param props - The selected RBZ configuration, if any.
 * @returns The RBZ test route.
 */
export function RbzClient({ controlMode, optionMode }: RbzClientProps) {
  const [loaded, setLoaded] = useState(false);
  const handleLoad = useCallback(() => {
    setLoaded(true);
  }, []);

  if (controlMode) {
    return <RbzControls mode={controlMode} />;
  }

  if (optionMode !== 'default') {
    return (
      <main className='h-dvh w-dvw'>
        <OptionLinks />
        <div className='h-[720px] w-[1280px]'>
          <BaseMap
            className='h-full w-full'
            enableRbz
            id={MAIN_ID}
            onLoad={handleLoad}
            rbzOptions={RBZ_OPTIONS[optionMode]}
            styleUrl={MAP_TEST_DARK_STYLE_URL}
          />
        </div>
        <MapTestBridge id={MAIN_ID} loaded={loaded} />
      </main>
    );
  }

  return (
    <main className='grid h-dvh w-dvw grid-cols-2 gap-s p-s'>
      <OptionLinks />
      <div className='min-h-0'>
        <BaseMap
          className='h-full w-full'
          enableRbz
          id={ALPHA_ID}
          onLoad={handleLoad}
          rbzOptions={{}}
          styleUrl={MAP_TEST_DARK_STYLE_URL}
        />
      </div>
      <div className='min-h-0'>
        <BaseMap
          className='h-full w-full'
          enableRbz
          id={BETA_ID}
          onLoad={handleLoad}
          rbzOptions={{}}
          styleUrl={MAP_TEST_DARK_STYLE_URL}
        />
      </div>
      <MapTestBridge id={ALPHA_ID} ids={[BETA_ID]} loaded={loaded} />
    </main>
  );
}
