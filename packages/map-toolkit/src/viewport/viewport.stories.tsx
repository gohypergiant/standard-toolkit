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

import { uuid } from '@accelint/core';
import { ActionBar } from '@accelint/design-toolkit';
import { BaseMap } from '../deckgl/base-map';
import { ViewportSize as ViewportSizeComponent } from './index';
import type { Meta, StoryObj } from '@storybook/react-vite';

const BASE_MAP_STORY_ID = uuid();

const FIXED_VIEW_STATE = {
  latitude: 37,
  longitude: -76.5,
  zoom: 5,
} as const;

const meta: Meta = {
  title: 'Viewport',
  args: {
    unit: 'NM',
  },
  argTypes: {
    unit: {
      control: 'select',
      options: ['km', 'm', 'NM', 'mi', 'ft'],
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const BasicUsage: Story = {
  render: ({ unit }) => (
    <div className='relative h-[600px] w-[800px]'>
      <BaseMap
        id={BASE_MAP_STORY_ID}
        className='absolute inset-0'
        initialViewState={FIXED_VIEW_STATE}
      />
      <ActionBar className='absolute right-l bottom-xxl'>
        <ViewportSizeComponent instanceId={BASE_MAP_STORY_ID} unit={unit} />
      </ActionBar>
    </div>
  ),
};
