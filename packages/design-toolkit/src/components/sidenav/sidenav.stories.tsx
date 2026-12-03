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

import { useEmit } from '@accelint/bus/react';
import { uuid } from '@accelint/core';
import { ExpandLeftPanel, Placeholder } from '@accelint/icons';
import { type ComponentProps, Fragment, useEffect, useState } from 'react';
import { Heading } from 'react-aria-components/Heading';
import { Text } from 'react-aria-components/Text';
import { Avatar } from '../avatar';
import { Button } from '../button';
import { Divider } from '../divider';
import { DrawerLayout } from '../drawer/layout';
import { DrawerLayoutMain } from '../drawer/layout-main';
import { Icon } from '../icon';
import { SidenavAvatar } from './avatar';
import { SidenavContent } from './content';
import { SidenavEventTypes } from './events';
import { SidenavFooter } from './footer';
import { SidenavHeader } from './header';
import { Sidenav } from './index';
import { SidenavItem } from './item';
import { SidenavLink } from './link';
import { SidenavMenu } from './menu';
import { SidenavMenuItem } from './menu-item';
import { SidenavMenuLink } from './menu-link';
import { SidenavTrigger } from './trigger';
import type { UniqueId } from '@accelint/core';
import type { Meta, StoryObj } from '@storybook/react-vite';
import type { SidenavOpenEvent } from './types';

// TODO: more work is needed to clean up the types for easier adoption of Storybook patterns
// this story has a mix of controls from different components
type SidenavWithLayoutArgs = ComponentProps<typeof Sidenav> & {
  pushLayout?: boolean;
};

const meta: Meta<SidenavWithLayoutArgs> = {
  title: 'Components/Sidenav',
  component: Sidenav,
  args: {
    pushLayout: true,
    isHiddenWhenClosed: false,
  },
  parameters: {
    layout: 'fullscreen',
    docs: {
      subtitle: 'Collapsible side navigation for hierarchical navigation',
    },
  },
};

export default meta;
type Story = StoryObj<SidenavWithLayoutArgs>;

const sections = {
  'Title A': [
    {
      id: uuid(),
      text: 'Nav item',
      disabled: true,
    },
    {
      id: uuid(),
      text: 'Nav item',
      disabled: false,
    },
    {
      id: uuid(),
      text: 'Nav item',
      disabled: false,
    },
  ],
};

const id = uuid();

export const Default: Story = {
  render: ({ isHiddenWhenClosed, pushLayout }) => {
    const [activeItem, setActiveItem] = useState(
      sections['Title A'][2]?.id ?? null,
    );
    return (
      <div className='h-screen bg-surface-raised text-default-light'>
        <DrawerLayout push={pushLayout ? 'left' : undefined}>
          <DrawerLayoutMain>
            <nav className='flex items-center bg-surface-default p-m'>
              <SidenavTrigger for={id}>
                <Button variant='icon' size='large'>
                  <Icon>
                    <ExpandLeftPanel />
                  </Icon>
                </Button>
              </SidenavTrigger>
            </nav>
          </DrawerLayoutMain>
          <Sidenav id={id} isHiddenWhenClosed={isHiddenWhenClosed}>
            <SidenavHeader>
              <SidenavAvatar>
                <Icon>
                  <Placeholder />
                </Icon>
                <Heading>Application Header</Heading>
                <Text>Secondary Text</Text>
              </SidenavAvatar>
            </SidenavHeader>
            <SidenavContent>
              {Object.entries(sections).map(([section, items], i) => (
                <Fragment key={section}>
                  <Heading>{section}</Heading>
                  {items.map((item) => (
                    <SidenavItem
                      key={item.id}
                      id={item.id}
                      textValue={item.text}
                      isDisabled={item.disabled}
                      isSelected={activeItem === item.id}
                      onPress={() =>
                        setActiveItem(activeItem === item.id ? null : item.id)
                      }
                    >
                      <Icon>
                        <Placeholder />
                      </Icon>
                      <Text>{item.text}</Text>
                    </SidenavItem>
                  ))}
                  {i !== Object.entries(sections).length - 1 && <Divider />}
                </Fragment>
              ))}
              <Divider />
              <Heading>External</Heading>
              <SidenavLink href='#' textValue='Nav Link'>
                <Icon>
                  <Placeholder />
                </Icon>
                <Text>Nav Link</Text>
              </SidenavLink>
              <SidenavLink isDisabled href='#' textValue='Nav Link'>
                <Icon>
                  <Placeholder />
                </Icon>
                <Text>Nav Link</Text>
              </SidenavLink>
              <SidenavLink
                href='#'
                aria-current='page'
                textValue='Current Page Link'
              >
                <Icon>
                  <Placeholder />
                </Icon>
                <Text>Current Page Link</Text>
              </SidenavLink>
              <SidenavLink
                href='https://example.com'
                target='_blank'
                textValue='External Link'
              >
                <Icon>
                  <Placeholder />
                </Icon>
                <Text>External Link</Text>
              </SidenavLink>
              <SidenavLink
                hideArrow
                href='https://example.com'
                target='_blank'
                textValue='External Link, No Arrow'
              >
                <Icon>
                  <Placeholder />
                </Icon>
                <Text>External Link, No Arrow</Text>
              </SidenavLink>

              <Divider />
              <Heading>Menu</Heading>
              <SidenavMenu
                icon={
                  <Icon>
                    <Placeholder />
                  </Icon>
                }
                title='Nav Item'
              >
                <SidenavMenuItem>
                  <Text>Sub item</Text>
                </SidenavMenuItem>
                <SidenavMenuItem>
                  <Text>Sub item</Text>
                </SidenavMenuItem>
                <SidenavMenuItem isDisabled>
                  <Text>Sub item</Text>
                </SidenavMenuItem>
                <SidenavMenuLink href='#' textValue='Sub link'>
                  <Text>Sub link</Text>
                </SidenavMenuLink>
                <SidenavMenuLink
                  href='#'
                  aria-current='page'
                  textValue='Current sub link'
                >
                  <Text>Current sub link</Text>
                </SidenavMenuLink>
              </SidenavMenu>
            </SidenavContent>
            <SidenavFooter>
              <SidenavItem textValue='Application Footer'>
                <SidenavAvatar>
                  <Avatar
                    imageProps={{
                      alt: 'Dog',
                      src: 'https://placedog.net/100x100?id=144',
                    }}
                  />
                  <Heading>Application Footer</Heading>
                  <Text>Secondary Text</Text>
                </SidenavAvatar>
              </SidenavItem>
            </SidenavFooter>
          </Sidenav>
        </DrawerLayout>
      </div>
    );
  },
};

/** Emits `Sidenav:open` once on mount so the story renders expanded. */
function OpenOnMount({ for: id }: { for: UniqueId }) {
  const emit = useEmit<SidenavOpenEvent>(SidenavEventTypes.open);

  // biome-ignore lint/correctness/useExhaustiveDependencies: emit once on mount
  useEffect(() => {
    emit({ id });
  }, []);

  return null;
}

/**
 * Regression coverage for two Sidenav fixes:
 *
 * 1. **Heading case** — all headings (the `SidenavMenu` title "Menu Title", the
 *    "Navigation" section heading, and avatar headings) render verbatim instead
 *    of forced uppercase.
 * 2. **Collapsed transient icons** — collapse the rail (click the trigger in
 *    the top bar) and the `SidenavLink` external-link arrow and the
 *    `SidenavHeader` chevron disappear instead of leaking into the rail.
 *
 * Starts expanded so the title case is immediately visible; toggle closed to
 * verify the icons hide.
 */
export const TitleCaseAndCollapsedIcons: Story = {
  render: () => {
    const navId = uuid();

    return (
      <div className='h-screen bg-surface-raised text-default-light'>
        <DrawerLayout push='left'>
          <DrawerLayoutMain>
            <nav className='flex items-center bg-surface-default p-m'>
              <SidenavTrigger for={navId}>
                <Button variant='icon' size='large'>
                  <Icon>
                    <ExpandLeftPanel />
                  </Icon>
                </Button>
              </SidenavTrigger>
            </nav>
          </DrawerLayoutMain>
          <Sidenav id={navId}>
            <SidenavHeader>
              <SidenavAvatar>
                <Icon>
                  <Placeholder />
                </Icon>
                <Heading>Application Header</Heading>
                <Text>Secondary Text</Text>
              </SidenavAvatar>
            </SidenavHeader>
            <SidenavContent>
              <Heading>Navigation</Heading>
              <SidenavLink
                href='https://example.com'
                target='_blank'
                textValue='External Link'
              >
                <Icon>
                  <Placeholder />
                </Icon>
                <Text>External Link</Text>
              </SidenavLink>
              <Divider />
              <Heading>Menu</Heading>
              <SidenavMenu
                icon={
                  <Icon>
                    <Placeholder />
                  </Icon>
                }
                title='Menu Title'
              >
                <SidenavMenuItem>
                  <Text>Sub item</Text>
                </SidenavMenuItem>
                <SidenavMenuItem>
                  <Text>Sub item</Text>
                </SidenavMenuItem>
              </SidenavMenu>
            </SidenavContent>
          </Sidenav>
          <OpenOnMount for={navId} />
        </DrawerLayout>
      </div>
    );
  },
};
