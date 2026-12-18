import Placeholder from '@accelint/icons/placeholder';
import { Button } from '../button';
import { ToggleButton } from '../button/toggle';
import { Icon } from '../icon';
import { ActionBar } from './index';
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
import type { Meta, StoryObj } from '@storybook/react-vite';

const meta = {
  title: 'Components/ActionBar',
  component: ActionBar,
  parameters: {
    layout: 'fullscreen',
  },
  args: {
    elevation: 'overlay',
    size: 'medium',
  },
  argTypes: {
    elevation: {
      control: 'select',
      options: ['flat', 'overlay', 'raised'],
    },
    size: {
      control: 'select',
      options: ['medium', 'small'],
    },
  },
} satisfies Meta<typeof ActionBar>;

export default meta;

export const Default: StoryObj<typeof meta> = {
  render: (args) => {
    return (
      <div className='relative h-[400px] bg-surface-overlay'>
        <ActionBar {...args} className='absolute top-s left-s'>
          <Button>
            <Icon>
              <Placeholder />
            </Icon>
          </Button>
          <Button>
            <Icon>
              <Placeholder />
            </Icon>
          </Button>
          <Button>
            <Icon>
              <Placeholder />
            </Icon>
          </Button>
        </ActionBar>
      </div>
    );
  },
};

export const Toggle: StoryObj<typeof meta> = {
  render: (args) => {
    return (
      <div className='relative h-[400px] bg-surface-overlay'>
        <ActionBar {...args} className='absolute top-s left-s'>
          <ToggleButton>
            <Icon>
              <Placeholder />
            </Icon>
          </ToggleButton>
          <ToggleButton>
            <Icon>
              <Placeholder />
            </Icon>
          </ToggleButton>
          <ToggleButton>
            <Icon>
              <Placeholder />
            </Icon>
          </ToggleButton>
        </ActionBar>
      </div>
    );
  },
};
