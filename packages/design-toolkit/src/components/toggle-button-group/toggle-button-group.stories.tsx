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

import { ZoomIn, ZoomOut, ZoomTo } from '@accelint/icons';
import { ToggleButtonGroup } from './';
import type { Meta, StoryObj } from '@storybook/react-vite';

const meta = {
  title: 'Components/ToggleButtonGroup',
  component: ToggleButtonGroup,
  args: {
    isIconOnly: false,
    orientation: 'horizontal',
    selectionMode: 'single',
    size: 'medium',
    options: [
      { value: 'zoom-in', label: 'Zoom in', icon: <ZoomIn /> },
      {
        value: 'zoom-out',
        label: 'Zoom out',
        icon: <ZoomOut />,
      },
      { value: 'zoom-to', label: 'Zoom to', icon: <ZoomTo /> },
    ],
  },
  argTypes: {
    isIconOnly: {
      control: 'boolean',
    },
    orientation: {
      control: 'radio',
      options: ['horizontal', 'vertical'],
    },
    selectionMode: {
      control: 'radio',
      options: ['single', 'multiple'],
    },
    size: {
      control: 'radio',
      options: ['xsmall', 'small', 'medium', 'large'],
    },
  },
} satisfies Meta<typeof ToggleButtonGroup>;

export default meta;

export const Default: StoryObj<typeof meta> = {
  render: ({ ...args }) => {
    return <ToggleButtonGroup {...args} />;
  },
};

export const MultipleSelection: StoryObj<typeof meta> = {
  args: {
    selectionMode: 'multiple',
  },
  render: ({ ...args }) => {
    return <ToggleButtonGroup {...args} selectionMode='multiple' />;
  },
};

export const IconOnly: StoryObj<typeof meta> = {
  args: {
    isIconOnly: true,
  },
  render: ({ ...args }) => {
    return <ToggleButtonGroup {...args} isIconOnly />;
  },
};

export const LabelOnly: StoryObj<typeof meta> = {
  args: {
    options: [
      { value: 'zoom-in', label: 'Zoom in' },
      { value: 'zoom-out', label: 'Zoom out' },
      { value: 'zoom-to', label: 'Zoom to' },
    ],
  },
  render: ({ ...args }) => {
    return <ToggleButtonGroup {...args} />;
  },
};

export const Vertical: StoryObj<typeof meta> = {
  args: {
    orientation: 'vertical',
  },
  render: ({ ...args }) => {
    return <ToggleButtonGroup {...args} orientation='vertical' />;
  },
};

export const Disabled: StoryObj<typeof meta> = {
  args: {
    orientation: 'vertical',
  },
  render: ({ ...args }) => {
    return <ToggleButtonGroup {...args} isDisabled />;
  },
};

export const IndividualDisabled: StoryObj<typeof meta> = {
  args: {
    orientation: 'vertical',
    options: [
      { value: 'zoom-in', label: 'Zoom in', disabled: true },
      { value: 'zoom-out', label: 'Zoom out' },
      { value: 'zoom-to', label: 'Zoom to' },
    ],
  },
  render: ({ ...args }) => {
    return <ToggleButtonGroup {...args} orientation='vertical' />;
  },
};
