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

import { clsx } from '@accelint/design-foundation/lib/utils';
import { useEffect, useState } from 'react';
import { ProgressBar } from './';
import type { Meta, StoryObj } from '@storybook/react-vite';

/**
 * The `<ProgressBar>` component is a direct wrapper around the `ProgressBar` component from
 * `react-aria-components`.
 *
 * Please see the documentation for that component <a href="https://react-spectrum.adobe.com/react-aria/Popover.html">here</a>.
 */

const meta = {
  title: 'Components/ProgressBar',
  component: ProgressBar,
  args: {
    value: 50,
    variant: 'linear',
    format: 'percent',
    color: 'accent',
    disableAnimations: false,
    isIndeterminate: false,
    includeLabel: false,
    includeValueLabel: false,
    label: 'Loading...',
  },
  argTypes: {
    label: {
      control: 'text',
      table: { defaultValue: { summary: 'Loading...' } },
    },
    value: {
      control: 'number',
      table: { defaultValue: { summary: '50' } },
    },
    isIndeterminate: {
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    disableAnimations: {
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    format: {
      control: 'select',
      options: ['percent', 'unit', 'currency', 'decimal'],
      table: { defaultValue: { summary: 'percentage' } },
    },
  },
} satisfies Meta<typeof ProgressBar>;

export default meta;

export const Default: StoryObj<typeof meta> = {
  render: ({ ...args }) => <ProgressBar {...args} />,
};

export const CircularIndeterminate: StoryObj<typeof meta> = {
  render: ({ ...args }) => (
    <div className='size-48'>
      <ProgressBar {...args} variant='circular' isIndeterminate />
    </div>
  ),
};

export const CircularDeterminate: StoryObj<typeof meta> = {
  render: ({ ...args }) => {
    const [value, setValue] = useState(0);

    useEffect(() => {
      const interval = setInterval(() => {
        setValue((prevValue) => (prevValue >= 100 ? 0 : prevValue + 10));
      }, 1000);

      return () => clearInterval(interval);
    }, []);

    return (
      <div className='size-48'>
        <ProgressBar {...args} value={value} variant='circular' />
      </div>
    );
  },
};

export const LinearIndeterminate: StoryObj<typeof meta> = {
  render: ({ ...args }) => <ProgressBar {...args} isIndeterminate />,
};

export const Currency: StoryObj<typeof meta> = {
  render: ({ ...args }) => (
    <ProgressBar
      {...args}
      format='currency'
      disableAnimations
      value={50}
      minValue={0}
      maxValue={100}
      includeValueLabel
      includeLabel
      label='Budget'
    />
  ),
};

export const Unit: StoryObj<typeof meta> = {
  render: ({ ...args }) => (
    <ProgressBar
      {...args}
      format='unit'
      disableAnimations
      value={6}
      minValue={0}
      maxValue={12}
      label='Disk space'
      includeValueLabel
      includeLabel
      unit='megabyte'
    />
  ),
};

export const Decimal: StoryObj<typeof meta> = {
  render: ({ ...args }) => (
    <ProgressBar
      {...args}
      format='decimal'
      disableAnimations
      value={6}
      minValue={0}
      maxValue={12}
      includeLabel
      includeValueLabel
      label='Reading goal'
    />
  ),
};

export const Colors: StoryObj<typeof meta> = {
  render: ({ ...args }) => (
    <div
      className={clsx(
        'flex h-48 w-fit gap-m',
        args.variant === 'linear' && 'flex-col',
      )}
    >
      {['accent', 'critical', 'serious', 'advisory', 'info'].map((color) => (
        <ProgressBar
          key={color}
          {...args}
          value={50}
          color={
            color as 'accent' | 'critical' | 'serious' | 'advisory' | 'info'
          }
        />
      ))}
    </div>
  ),
};
