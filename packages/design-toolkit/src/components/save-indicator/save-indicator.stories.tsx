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

import { useEffect, useState } from 'react';
import { SaveIndicator } from './';
import type { Meta, StoryObj } from '@storybook/react-vite';

const meta = {
  title: 'Components/SaveIndicator',
  component: SaveIndicator,
  args: {
    status: 'pending',
    successMessage: 'Saved',
    pendingMessage: 'Saving...',
    errorMessage: 'Error',
    isIconOnly: false,
  },
  argTypes: {
    status: {
      control: 'select',
      options: ['idle', 'pending', 'error', 'success'],
      table: { defaultValue: { summary: 'pending' } },
    },
    successMessage: {
      control: 'text',
      table: { defaultValue: { summary: 'Saved' } },
    },
    pendingMessage: {
      control: 'text',
      table: { defaultValue: { summary: 'Saving...' } },
    },
    errorMessage: {
      control: 'text',
      table: { defaultValue: { summary: 'Error' } },
    },
    isIconOnly: {
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
  },
} satisfies Meta<typeof SaveIndicator>;

export default meta;

export const Default: StoryObj<typeof meta> = {
  render: ({ ...args }) => {
    const [status, setStatus] = useState(args.status);

    useEffect(() => {
      setStatus(args.status);
    }, [args.status]);

    return <SaveIndicator {...args} status={status} />;
  },
};

export const IconOnly: StoryObj<typeof meta> = {
  render: ({ ...args }) => {
    const [status, setStatus] = useState(args.status);

    useEffect(() => {
      setStatus(args.status);
    }, [args.status]);

    return <SaveIndicator {...args} status={status} isIconOnly />;
  },
};
