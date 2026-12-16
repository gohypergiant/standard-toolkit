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
import Placeholder from '@accelint/icons/placeholder';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Heading } from 'react-aria-components/Heading';
import { Text } from 'react-aria-components/Text';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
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
import { SidenavMenuLink } from './menu-link';
import { SidenavTrigger } from './trigger';
import type { ReactNode } from 'react';
import type {
  SidenavLinkProps,
  SidenavMenuLinkProps,
  SidenavProps,
} from './types';

const id = uuid();

const TOOLTIP_DELAY_MS = 250;

/** Fake timers so the validation debounce can be advanced instead of awaited. */
function setupUser() {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  userEvent.setup({
    advanceTimers: vi.advanceTimersByTime,
  });
}

function flushTooltip() {
  return act(() => vi.advanceTimersByTimeAsync(TOOLTIP_DELAY_MS));
}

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
  // No leading icon, so the only svg a link can contain is the arrow.
  function renderLink(props: Partial<SidenavLinkProps> = {}) {
    return render(
      <SidenavLink href='/internal' textValue='Test link' {...props}>
        <Text>Test link</Text>
      </SidenavLink>,
    );
  }

  it('does not show the arrow for an internal link', () => {
    renderLink();

    expect(screen.getByRole('link').querySelector('svg')).toBeNull();
  });

  it('shows the arrow for target=_blank', () => {
    renderLink({ target: '_blank' });

    expect(screen.getByRole('link').querySelector('svg')).not.toBeNull();
  });

  it('shows the arrow for an off-origin href', () => {
    renderLink({ href: 'https://example.com/page' });

    expect(screen.getByRole('link').querySelector('svg')).not.toBeNull();
  });

  it('hides the arrow on an external link when hideArrow is set', () => {
    renderLink({ href: 'https://example.com/page', hideArrow: true });

    expect(screen.getByRole('link').querySelector('svg')).toBeNull();
  });

  it('shows the tooltip on hover while the nav is collapsed', async () => {
    render(
      <SidenavContext value={{ id, isOpen: false }}>
        <SidenavLink href='/internal' textValue='Test link'>
          <Text>Test link</Text>
        </SidenavLink>
      </SidenavContext>,
    );

    // Reset react-aria's global modality; an earlier keyboard test leaves it
    // on 'keyboard', which suppresses hover tooltips.
    await userEvent.click(document.body);
    await userEvent.hover(screen.getByRole('link'));

    expect(await screen.findByRole('tooltip')).toHaveTextContent('Test link');
  });

  it('does not show the tooltip while the nav is open', async () => {
    setupUser();
    render(
      <SidenavContext value={{ id, isOpen: true }}>
        <SidenavLink href='/internal' textValue='Test link'>
          <Text>Test link</Text>
        </SidenavLink>
      </SidenavContext>,
    );

    await userEvent.click(document.body);
    await userEvent.hover(screen.getByRole('link'));

    await flushTooltip();

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
  vi.useRealTimers();
});

describe('SidenavLink current state', () => {
  it('exposes the current state when aria-current is page', () => {
    render(
      <>
        <SidenavLink href='/here' aria-current='page' textValue='Here'>
          <Text>Here</Text>
        </SidenavLink>
        <SidenavLink href='/there' textValue='There'>
          <Text>There</Text>
        </SidenavLink>
      </>,
    );

    const current = screen.getByRole('link', { name: /Here/ });

    expect(current).toHaveAttribute('aria-current', 'page');
    expect(current).toHaveAttribute('data-current', 'true');
    expect(screen.getByRole('link', { name: /There/ })).not.toHaveAttribute(
      'data-current',
    );
  });
});

describe('SidenavLink server rendering', () => {
  it('hydrates a same-origin absolute URL without a mismatch', async () => {
    const element = (
      <SidenavLink
        href={`${window.location.origin}/same-origin`}
        textValue='Same origin'
      >
        <Text>Same origin</Text>
      </SidenavLink>
    );
    const container = document.createElement('div');

    // A real server has no window; hide it for the server render only.
    vi.stubGlobal('window', undefined);

    const serverHtml = renderToString(element);

    vi.unstubAllGlobals();

    container.innerHTML = serverHtml;
    document.body.appendChild(container);

    const onRecoverableError = vi.fn();
    let root: Root | undefined;

    await act(() => {
      root = hydrateRoot(container, element, { onRecoverableError });
    });

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(container.querySelector('svg')).toBeNull();

    // hydrateRoot mounts outside Testing Library, so its cleanup misses it.
    act(() => root?.unmount());
    container.remove();
  });
});

describe('SidenavMenuLink', () => {
  function renderMenuLink(props: Partial<SidenavMenuLinkProps> = {}) {
    return render(
      <SidenavMenuLink href='/target' {...props}>
        <Text>Item</Text>
      </SidenavMenuLink>,
    );
  }

  it('renders an anchor with the href and no arrow', () => {
    renderMenuLink();

    const link = screen.getByRole('link', { name: 'Item' });

    expect(link).toHaveAttribute('href', '/target');
    expect(link.tagName).toBe('A');
    expect(link.querySelector('svg')).toBeNull();
  });

  it('activates on Enter', async () => {
    const onPress = vi.fn();

    renderMenuLink({ href: '#target', onPress });

    await userEvent.tab();
    await userEvent.keyboard('{Enter}');

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('exposes the current state when aria-current is page', () => {
    render(
      <SidenavMenuLink href='/target' aria-current='page'>
        <Text>Item</Text>
      </SidenavMenuLink>,
    );

    const link = screen.getByRole('link', { name: 'Item' });

    expect(link).toHaveAttribute('aria-current', 'page');
    expect(link).toHaveAttribute('data-current', 'true');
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
          <SidenavMenuLink href='/target'>
            <Text>Item</Text>
          </SidenavMenuLink>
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
