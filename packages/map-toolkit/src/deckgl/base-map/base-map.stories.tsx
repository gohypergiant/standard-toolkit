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

import '@/deckgl/text-layer/fiber';
import { useEmit, useOn } from '@accelint/bus/react';
import { type UniqueId, uuid } from '@accelint/core';
import { Button } from '@accelint/design-toolkit/components/button';
import { IconLayer, ScatterplotLayer } from '@deck.gl/layers';
import { extend } from '@deckgl-fiber-renderer/dom';
import { useState } from 'react';
import iconMapping from '../shapes/__fixtures__/atlas.json';
import iconAtlas from '../shapes/__fixtures__/atlas.png';
import { DARK_BASE_MAP_STYLE, LIGHT_BASE_MAP_STYLE } from './constants';
import { MapEvents } from './events';
import { BaseMap as BaseMapComponent } from './index';
import type { Meta, StoryObj } from '@storybook/react-vite';
import type {
  MapClickEvent,
  MapDisablePanEvent,
  MapDisableZoomEvent,
  MapEnablePanEvent,
  MapEnableZoomEvent,
  MapHoverEvent,
} from '../base-map/types';

type StoryArgs = {
  styleUrl: string;
};

type GlobeLayerDatum = {
  icon: string;
  position: [number, number];
  text: string;
};

extend({ IconLayer, ScatterplotLayer });

declare global {
  namespace React {
    // biome-ignore lint/style/useNamingConvention: Built-in React namespace.
    namespace JSX {
      interface IntrinsicElements {
        iconLayer: ConstructorParameters<typeof IconLayer>[0];
        scatterplotLayer: ConstructorParameters<typeof ScatterplotLayer>[0];
      }
    }
  }
}

const GLOBE_3D_STORY_ID = uuid();

// Workaround: MapLibre v6 globe depth handling otherwise hides these layers.
// Keep it after the deck.gl 9.4.2 upgrade: successful globe rendering also
// requires OverlayBridge's deterministic layer replay. Reevaluate on a future upgrade.
const GLOBE_DEPTH_PARAMETERS = {
  depthCompare: 'always',
  depthTest: false,
  depthWriteEnabled: false,
} as const;

const GLOBE_LAYER_DATA: GlobeLayerDatum[] = [
  {
    icon: 'marker',
    position: [-74.0445, 40.6892],
    text: 'Statue of Liberty',
  },
  {
    icon: 'marker-serious',
    position: [-122.4786, 37.8199],
    text: 'Golden Gate Bridge',
  },
  {
    icon: 'marker',
    position: [-112.1401, 36.1069],
    text: 'Grand Canyon',
  },
];

const meta: Meta<StoryArgs> = {
  title: 'DeckGL/Base Map',
  argTypes: {
    styleUrl: {
      control: 'select',
      options: [DARK_BASE_MAP_STYLE, LIGHT_BASE_MAP_STYLE],
      labels: {
        [DARK_BASE_MAP_STYLE]: 'Dark Matter',
        [LIGHT_BASE_MAP_STYLE]: 'Voyager (Light)',
      },
    },
  },
  args: {
    styleUrl: DARK_BASE_MAP_STYLE,
  },
};

export default meta;
type Story = StoryObj<StoryArgs>;

// Stable id for Storybook story
const BASE_MAP_STORY_ID = uuid();

export const BaseMap: Story = {
  render: (args) => {
    useOn<MapClickEvent>(MapEvents.click, (data: MapClickEvent) => {
      console.log('click:', data.payload);
    });

    useOn<MapHoverEvent>(MapEvents.hover, (data: MapHoverEvent) => {
      console.log('hover:', data.payload);
    });

    return (
      <BaseMapComponent
        className='h-dvh w-dvw'
        id={BASE_MAP_STORY_ID}
        styleUrl={args.styleUrl}
      />
    );
  },
};

const CONTROLS_STORY_ID = uuid();

function ControlsToolbar({ mapId }: { mapId: UniqueId }) {
  const [panEnabled, setPanEnabled] = useState(true);
  const [zoomEnabled, setZoomEnabled] = useState(true);

  const emitEnablePan = useEmit<MapEnablePanEvent>(MapEvents.enablePan);
  const emitDisablePan = useEmit<MapDisablePanEvent>(MapEvents.disablePan);
  const emitEnableZoom = useEmit<MapEnableZoomEvent>(MapEvents.enableZoom);
  const emitDisableZoom = useEmit<MapDisableZoomEvent>(MapEvents.disableZoom);

  const togglePan = () => {
    if (panEnabled) {
      emitDisablePan({ id: mapId });
    } else {
      emitEnablePan({ id: mapId });
    }
    setPanEnabled(!panEnabled);
  };

  const toggleZoom = () => {
    if (zoomEnabled) {
      emitDisableZoom({ id: mapId });
    } else {
      emitEnableZoom({ id: mapId });
    }
    setZoomEnabled(!zoomEnabled);
  };

  return (
    <div className='absolute top-l left-l flex w-[256px] flex-col gap-xl rounded-lg bg-surface-default p-l shadow-elevation-overlay'>
      <p className='font-bold text-header-l'>Map Controls</p>
      <div className='flex flex-col gap-s'>
        <Button
          variant={zoomEnabled ? 'filled' : 'outline'}
          color={zoomEnabled ? 'accent' : 'mono-muted'}
          onPress={toggleZoom}
          className='w-full'
        >
          Zoom: {zoomEnabled ? 'ON' : 'OFF'}
        </Button>
        <Button
          variant={panEnabled ? 'filled' : 'outline'}
          color={panEnabled ? 'accent' : 'mono-muted'}
          onPress={togglePan}
          className='w-full'
        >
          Pan: {panEnabled ? 'ON' : 'OFF'}
        </Button>
      </div>
    </div>
  );
}

export const WithControls: Story = {
  render: (args) => {
    return (
      <div className='relative h-dvh w-dvw'>
        <BaseMapComponent
          className='h-full w-full'
          id={CONTROLS_STORY_ID}
          styleUrl={args.styleUrl}
        />
        <ControlsToolbar mapId={CONTROLS_STORY_ID} />
      </div>
    );
  },
};

export const Globe3D: Story = {
  render: (args) => (
    <BaseMapComponent
      className='h-dvh w-dvw'
      defaultView='3D'
      id={GLOBE_3D_STORY_ID}
      styleUrl={args.styleUrl}
    >
      <scatterplotLayer
        id='globe-scatterplot'
        data={GLOBE_LAYER_DATA}
        getFillColor={[255, 80, 80, 255]}
        getPosition={(datum: unknown) => (datum as GlobeLayerDatum).position}
        getRadius={80_000}
        parameters={GLOBE_DEPTH_PARAMETERS}
        radiusMinPixels={8}
      />
      <textLayer
        id='globe-text'
        data={GLOBE_LAYER_DATA}
        getColor={[255, 255, 255, 255]}
        getPosition={(datum: unknown) => (datum as GlobeLayerDatum).position}
        getSize={16}
        getText={(datum: unknown) => (datum as GlobeLayerDatum).text}
        getTextAnchor='middle'
        outlineColor={[0, 0, 0, 255]}
        parameters={GLOBE_DEPTH_PARAMETERS}
      />
      <iconLayer
        id='globe-icons'
        data={GLOBE_LAYER_DATA}
        getIcon={(datum: unknown) => (datum as GlobeLayerDatum).icon}
        getPosition={(datum: unknown) => (datum as GlobeLayerDatum).position}
        getSize={32}
        parameters={GLOBE_DEPTH_PARAMETERS}
        iconAtlas={iconAtlas}
        iconMapping={iconMapping}
      />
    </BaseMapComponent>
  ),
};
