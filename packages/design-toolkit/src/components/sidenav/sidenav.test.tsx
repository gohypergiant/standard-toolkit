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
import { Placeholder } from '@accelint/icons';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Heading } from 'react-aria-components/Heading';
import { Text } from 'react-aria-components/Text';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../button';
import { Divider } from '../divider';
import { Icon } from '../icon';
import { Sidenav } from './';
import { SidenavAvatar } from './avatar';
import { SidenavContent } from './content';
import { SidenavContext } from './context';
import { SidenavFooter } from './footer';
import { SidenavHeader } from './header';
import { SidenavItem } from './item';
import { SidenavLink } from './link';
import { SidenavMenu } from './menu';
import { SidenavMenuItem } from './menu-item';
import { SidenavTrigger } from './trigger';
import type { ReactNode } from 'react';
import type {
  SidenavLinkProps,
  SidenavMenuItemProps,
  SidenavProps,
} from './types';

const id = uuid();

function setup(
  {
    children = (
      <>
        <SidenavHeader>
          <SidenavAvatar>
            <Icon data-testid='logo'>
              <Placeholder />
            </Icon>
            <Heading>Application Header</Heading>
            <Text>subheader</Text>
          </SidenavAvatar>
        </SidenavHeader>
        <SidenavContent>
          <Heading>Title</Heading>
          <SidenavItem>
            <Icon>
              <Placeholder />
            </Icon>
            <Text>Nav item</Text>
          </SidenavItem>
          <Divider />
          <Heading>External</Heading>
          <SidenavLink href='https://example.com' textValue='Link item'>
            <Icon>
              <Placeholder />
            </Icon>
            <Text>Link item</Text>
          </SidenavLink>
          <Divider />
          <Heading>Menu</Heading>
          <SidenavMenu
            data-testid='menu'
            icon={
              <Icon>
                <Placeholder />
              </Icon>
            }
            title='Settings'
          >
            <SidenavMenuItem>
              <Text>Menu Item</Text>
            </SidenavMenuItem>
            <SidenavMenuItem>
              <Text>Menu Item 2</Text>
            </SidenavMenuItem>
          </SidenavMenu>
        </SidenavContent>
        <SidenavFooter>
          <SidenavAvatar>
            <Icon data-testid='avatar'>
              <Placeholder />
            </Icon>
            <Heading>FullName</Heading>
            <Text>test@example.com</Text>
          </SidenavAvatar>
        </SidenavFooter>
      </>
    ),
    ...rest
  }: Partial<SidenavProps> = {},
  outside: ReactNode = (
    <SidenavTrigger for={id}>
      <Button>Open</Button>
    </SidenavTrigger>
  ),
) {
  return {
    ...render(
      <>
        <Sidenav {...rest} id={id} data-testid='nav'>
          {children}
        </Sidenav>
        {outside}
      </>,
    ),
    ...rest,
    children,
  };
}

describe('Sidenav', () => {
  it('should not render expanded content', async () => {
    setup();
    screen.debug();
    expect(
      screen.getByText('Application Header').classList.toString(),
    ).includes('transient');
    expect(screen.getByText('subheader').classList.toString()).includes(
      'transient',
    );
    expect(screen.getByText('Title').classList.toString()).includes(
      'transient',
    );
    expect(screen.getByText('Nav item').classList.toString()).includes(
      'transient',
    );
    expect(screen.getByText('External').classList.toString()).includes(
      'transient',
    );
    expect(screen.getByText('Link item').classList.toString()).includes(
      'transient',
    );
    expect(screen.getByTestId('menu')).toBeInTheDocument();
    expect(screen.getByText('FullName').classList.toString()).includes(
      'transient',
    );
    expect(screen.getByText('test@example.com').classList.toString()).includes(
      'transient',
    );

    expect(screen.queryByText('Settings')).not.toBeInTheDocument();
    expect(screen.queryByText('Menu Item')).not.toBeInTheDocument();
    expect(screen.queryByText('Menu Item 2')).not.toBeInTheDocument();

    await userEvent.click(screen.getByTestId('menu'));

    expect(screen.getByText('Settings')).toBeInTheDocument();
    expect(screen.getByText('Menu Item')).toBeInTheDocument();
    expect(screen.getByText('Menu Item 2')).toBeInTheDocument();
  });

  it('wires the external-link arrow as a transient icon so it hides when collapsed', () => {
    // Structural contract for the collapsed-state hide. The trailing arrow is
    // an <Icon> (which sets its own `display: block`), so it must carry the
    // `transient` class for `.transient`'s collapsed `display: none!` to reach
    // it; without the class the arrow leaks into the collapsed rail. jsdom does
    // not evaluate the Tailwind CSS module, so the pixel outcome is covered by
    // the `sidenav-collapsed` visual-regression baseline.
    setup();

    const link = screen.getByRole('link', { name: /Link item/i });
    const icons = link.querySelectorAll('[class*="icon"]');
    const arrow = icons[icons.length - 1];

    // First icon is the main icon (not transient); the trailing arrow is.
    expect(icons[0]?.className).not.includes('transient');
    expect(arrow?.className).includes('transient');
  });

  it('should open externally', async () => {
    setup();

    await userEvent.click(screen.getByText('Open'));

    expect(screen.getByTestId('nav')).toHaveAttribute('data-open', 'true');
  });

  it('should close externally', async () => {
    setup();

    await userEvent.click(screen.getByText('Open'));

    expect(screen.getByTestId('nav')).toHaveAttribute('data-open', 'true');

    await userEvent.click(screen.getByText('Open'));

    expect(screen.getByTestId('nav')).not.toHaveAttribute('data-open');
  });

  it('should open internally', async () => {
    setup();

    await userEvent.click(screen.getByTestId('logo'));

    expect(screen.getByTestId('nav')).toHaveAttribute('data-open', 'true');
  });

  it('should close internally', async () => {
    setup();

    await userEvent.click(screen.getByTestId('logo'));

    expect(screen.getByTestId('nav')).toHaveAttribute('data-open', 'true');

    await userEvent.click(screen.getByTestId('logo'));

    expect(screen.getByTestId('nav')).not.toHaveAttribute('data-open');
  });
});

describe('SidenavLink arrow and tooltip', () => {
  function renderLink(props: Partial<SidenavLinkProps> = {}) {
    return render(
      <SidenavContext value={{ id, isOpen: true }}>
        <SidenavLink href='/internal' textValue='Test link' {...props}>
          <Icon>
            <Placeholder />
          </Icon>
          <Text>Test link</Text>
        </SidenavLink>
      </SidenavContext>,
    );
  }

  // One svg is the leading Placeholder icon; any more is the arrow.
  const arrowCount = () =>
    screen.getByRole('link').querySelectorAll('svg').length - 1;

  it('does not show the arrow for an internal link', () => {
    renderLink();
    expect(arrowCount()).toBe(0);
  });

  it('shows the arrow for target=_blank', () => {
    renderLink({ target: '_blank' });
    expect(arrowCount()).toBe(1);
  });

  it('shows the arrow for an off-origin href', () => {
    renderLink({ href: 'https://example.com/page' });
    expect(arrowCount()).toBe(1);
  });

  it('hides the arrow on an external link when hideArrow is set', () => {
    renderLink({ href: 'https://example.com/page', hideArrow: true });
    expect(arrowCount()).toBe(0);
  });

  it('shows the tooltip on hover while the nav is open', async () => {
    renderLink();
    await userEvent.click(document.body);
    await userEvent.hover(screen.getByRole('link'));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Test link');
  });
});

describe('SidenavLink current state', () => {
  it('exposes the current state when aria-current is page', () => {
    render(
      <SidenavContext value={{ id, isOpen: true }}>
        <SidenavLink href='/here' aria-current='page' textValue='Here'>
          <Text>Here</Text>
        </SidenavLink>
        <SidenavLink href='/there' textValue='There'>
          <Text>There</Text>
        </SidenavLink>
      </SidenavContext>,
    );

    const current = screen.getByRole('link', { name: /Here/ });
    expect(current).toHaveAttribute('aria-current', 'page');
    expect(current).toHaveAttribute('data-current', 'true');
    expect(screen.getByRole('link', { name: /There/ })).not.toHaveAttribute(
      'data-current',
    );
  });
});

describe('SidenavMenuItem href', () => {
  function renderMenuItem(props: Partial<SidenavMenuItemProps> = {}) {
    return render(
      <SidenavContext value={{ id, isOpen: true }}>
        <SidenavMenuItem {...(props as SidenavMenuItemProps)}>
          <Text>Item</Text>
        </SidenavMenuItem>
      </SidenavContext>,
    );
  }

  it('renders an anchor with the href and no arrow', () => {
    renderMenuItem({ href: '/target', textValue: 'Item tip' });

    const link = screen.getByRole('link', { name: 'Item' });
    expect(link).toHaveAttribute('href', '/target');
    expect(link.tagName).toBe('A');
    expect(link.querySelectorAll('svg')).toHaveLength(0);
  });

  it('shows the tooltip on hover while the nav is open', async () => {
    renderMenuItem({ href: '/target', textValue: 'Item tip' });

    // Reset react-aria's global modality; an earlier keyboard test leaves it
    // on 'keyboard', which suppresses hover tooltips.
    await userEvent.click(document.body);
    await userEvent.hover(screen.getByRole('link'));

    expect(await screen.findByRole('tooltip')).toHaveTextContent('Item tip');
  });

  it('activates on Enter', async () => {
    const onPress = vi.fn();
    renderMenuItem({ href: '#target', textValue: 'Item tip', onPress });

    await userEvent.tab();
    await userEvent.keyboard('{Enter}');

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('keeps rendering a toggle button without href', () => {
    renderMenuItem();

    expect(screen.getByRole('button', { name: 'Item' })).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('renders a link inside the collapsed popover', async () => {
    render(
      <SidenavContext value={{ id, isOpen: false }}>
        <SidenavMenu
          icon={
            <Icon>
              <Placeholder />
            </Icon>
          }
          title='Settings'
        >
          <SidenavMenuItem href='/target' textValue='Item tip'>
            <Text>Item</Text>
          </SidenavMenuItem>
        </SidenavMenu>
      </SidenavContext>,
    );

    await userEvent.click(screen.getByRole('button'));

    expect(await screen.findByRole('link', { name: 'Item' })).toHaveAttribute(
      'href',
      '/target',
    );
  });
});
