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
import {
  Button,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerHeaderTitle,
  DrawerLayout,
  DrawerLayoutMain,
  type DrawerLayoutTracks,
  DrawerMenu,
  DrawerMenuItem,
  DrawerPanel,
  DrawerTrigger,
  DrawerView,
  Sidenav,
  ThemeProvider,
} from '@accelint/design-toolkit';
import { type ReactElement, useMemo } from 'react';
import { describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import {
  createVisualTestScenarios,
  insertModeInFilename,
  THEME_MODES,
} from '~/visual-regression/vitest';
import { type DrawerVariant, PROP_COMBOS } from './variants';

function DrawerVariantComponent({ variant }: { variant: DrawerVariant }) {
  const ids = useMemo(
    () => ({
      drawer: uuid(),
      viewA: uuid(),
      viewB: uuid(),
      viewC: uuid(),
    }),
    [],
  );
  return (
    <DrawerLayout className='bg-surface-muted relative min-h-[600px] min-w-[800px]'>
      <Drawer
        id={ids.drawer}
        placement={variant.placement}
        size='medium'
        defaultView={ids.viewA}
      >
        <DrawerMenu position={variant.menuPosition}>
          <DrawerMenuItem toggle for={ids.viewA} textValue='Item A'>
            A
          </DrawerMenuItem>
          <DrawerMenuItem toggle for={ids.viewB} textValue='Item B'>
            B
          </DrawerMenuItem>
          <DrawerMenuItem toggle for={ids.viewC} textValue='Item C'>
            C
          </DrawerMenuItem>
        </DrawerMenu>

        <DrawerPanel>
          <DrawerView id={ids.viewA}>
            <DrawerHeader>
              <DrawerHeaderTitle>
                {variant.placement} / {variant.menuPosition}
              </DrawerHeaderTitle>
              <DrawerClose for={ids.viewA} />
            </DrawerHeader>
            <DrawerContent>
              <p className='fg-primary'>
                Drawer placement: <strong>{variant.placement}</strong>
              </p>
              <p className='fg-primary'>
                Menu position: <strong>{variant.menuPosition}</strong>
              </p>
            </DrawerContent>
          </DrawerView>
          <DrawerView id={ids.viewB}>
            <DrawerHeader>
              <DrawerHeaderTitle>View B</DrawerHeaderTitle>
              <DrawerClose for={ids.viewB} />
            </DrawerHeader>
            <DrawerContent>
              <p className='fg-primary'>Content for View B</p>
            </DrawerContent>
          </DrawerView>
          <DrawerView id={ids.viewC}>
            <DrawerHeader>
              <DrawerHeaderTitle>View C</DrawerHeaderTitle>
              <DrawerClose for={ids.viewC} />
            </DrawerHeader>
            <DrawerContent>
              <p className='fg-primary'>Content for View C</p>
            </DrawerContent>
          </DrawerView>
        </DrawerPanel>
      </Drawer>

      <DrawerLayoutMain>
        <div className='flex h-full items-center justify-center'>
          Main Content Area
        </div>
      </DrawerLayoutMain>
    </DrawerLayout>
  );
}

type DrawerPlacement = keyof DrawerLayoutTracks;

const DRAWER_TRACK_CASES = [
  { placement: 'top', configured: '72px' },
  { placement: 'right', configured: '180px' },
  { placement: 'bottom', configured: '96px' },
  { placement: 'left', configured: '240px' },
] as const satisfies readonly {
  placement: DrawerPlacement;
  configured: string;
}[];

function DrawerTrackFixture({
  placement,
  tracks,
  isOpen = true,
  hasDuplicate = false,
  push,
  hasSidenav = false,
}: {
  placement: DrawerPlacement;
  tracks?: DrawerLayoutTracks;
  isOpen?: boolean;
  hasDuplicate?: boolean;
  push?: DrawerPlacement;
  hasSidenav?: boolean;
}): ReactElement {
  const ids = useMemo(
    () => ({
      drawer: uuid(),
      duplicate: uuid(),
      sidenav: uuid(),
      view: uuid(),
      duplicateView: uuid(),
    }),
    [],
  );

  return (
    <div style={{ height: '600px', width: '800px' }}>
      <DrawerLayout
        data-testid='drawer-track-layout'
        push={push}
        tracks={tracks}
      >
        <DrawerLayoutMain className='flex flex-col items-center justify-center gap-m bg-surface-overlay outline outline-interactive'>
          <p>Main content</p>
          <DrawerTrigger for={`open:${ids.view}`}>
            <Button>Open {placement}</Button>
          </DrawerTrigger>
        </DrawerLayoutMain>
        {hasSidenav ? (
          <Sidenav aria-label='Primary navigation' id={ids.sidenav} />
        ) : null}
        <Drawer
          id={ids.drawer}
          placement={placement}
          size='medium'
          defaultView={isOpen ? ids.view : undefined}
        >
          <DrawerPanel>
            <DrawerClose aria-label={`Close ${placement}`} for={ids.drawer} />
            <DrawerView id={ids.view}>Drawer content</DrawerView>
          </DrawerPanel>
        </Drawer>
        {hasDuplicate ? (
          <Drawer
            id={ids.duplicate}
            placement={placement}
            size='large'
            defaultView={ids.duplicateView}
          >
            <DrawerPanel>
              <DrawerView id={ids.duplicateView}>
                Duplicate drawer content
              </DrawerView>
            </DrawerPanel>
          </Drawer>
        ) : null}
      </DrawerLayout>
    </div>
  );
}

function getDrawerLayout(): Element {
  return page.getByTestId('drawer-track-layout').element();
}

function getMainGridColumns(): string {
  const styles = window.getComputedStyle(page.getByRole('main').element());

  return `${styles.gridColumnStart} / ${styles.gridColumnEnd}`;
}

/**
 * Reads the computed grid track for a placement. Top and left are the first
 * row/column track; right and bottom are the third.
 */
function getDrawerTrack(layout: Element, placement: DrawerPlacement): string {
  const styles = window.getComputedStyle(layout);
  const isRow = placement === 'top' || placement === 'bottom';
  const tracks = isRow ? styles.gridTemplateRows : styles.gridTemplateColumns;
  const trackIndex = placement === 'top' || placement === 'left' ? 0 : 2;

  return tracks.split(' ')[trackIndex] ?? '';
}

async function expectDrawerTrack(
  layout: Element,
  placement: DrawerPlacement,
  track: string,
): Promise<void> {
  await expect.poll(() => getDrawerTrack(layout, placement)).toBe(track);
}

async function closeAndReopen(
  layout: Element,
  placement: DrawerPlacement,
  configured: string,
): Promise<void> {
  await userEvent.click(page.getByLabelText(`Close ${placement}`));
  await expectDrawerTrack(layout, placement, '0px');

  await userEvent.click(
    page.getByRole('button', { name: `Open ${placement}` }),
  );
  await expectDrawerTrack(layout, placement, configured);
}

describe('DrawerLayout effective tracks', () => {
  test.each(DRAWER_TRACK_CASES)(
    'should resolve the configured $placement track in a fixed container',
    async ({ placement, configured }) => {
      await render(
        <DrawerTrackFixture
          tracks={{ [placement]: configured }}
          placement={placement}
        />,
      );

      await expectDrawerTrack(getDrawerLayout(), placement, configured);
    },
  );

  test.each(DRAWER_TRACK_CASES)(
    'should fall back to the semantic $placement track when it is not configured',
    async ({ placement }) => {
      await render(<DrawerTrackFixture placement={placement} />);

      await expectDrawerTrack(getDrawerLayout(), placement, '200px');
    },
  );

  test.each(DRAWER_TRACK_CASES)(
    'should keep the configured $placement track at zero with no open Drawer',
    async ({ placement, configured }) => {
      await render(
        <DrawerTrackFixture
          isOpen={false}
          placement={placement}
          tracks={{ [placement]: configured }}
        />,
      );

      await expectDrawerTrack(getDrawerLayout(), placement, '0px');
    },
  );

  test.each(DRAWER_TRACK_CASES)(
    'should resolve the configured $placement track after a settled close and reopen',
    async ({ placement, configured }) => {
      await render(
        <DrawerTrackFixture
          tracks={{ [placement]: configured }}
          placement={placement}
        />,
      );

      await closeAndReopen(getDrawerLayout(), placement, configured);
    },
  );

  test.each(DRAWER_TRACK_CASES)(
    'should use one configured $placement track for concurrent same-placement Drawers',
    async ({ placement, configured }) => {
      await render(
        <DrawerTrackFixture
          hasDuplicate
          placement={placement}
          tracks={{ [placement]: configured }}
        />,
      );

      await expectDrawerTrack(getDrawerLayout(), placement, configured);
    },
  );
});

describe('DrawerLayout push and overlay compatibility', () => {
  test.each([
    {
      name: 'configured push',
      push: 'right',
      track: '280px',
      tracks: { right: '280px' },
      expectedMainColumns: '1 / 3',
    },
    {
      name: 'configured overlay',
      track: '280px',
      tracks: { right: '280px' },
      expectedMainColumns: '1 / 4',
    },
    {
      name: 'semantic push',
      push: 'right',
      track: '200px',
      expectedMainColumns: '1 / 3',
    },
    { name: 'semantic overlay', track: '200px', expectedMainColumns: '1 / 4' },
  ] as const)(
    'should preserve $name effective track and main placement',
    async ({ push, track, tracks, expectedMainColumns }) => {
      await render(
        <DrawerTrackFixture placement='right' push={push} tracks={tracks} />,
      );

      await expectDrawerTrack(getDrawerLayout(), 'right', track);
      expect(getMainGridColumns()).toBe(expectedMainColumns);
    },
  );

  test('should retain configured Drawer accessible names, keyboard operation, and visibility', async () => {
    await render(
      <DrawerTrackFixture
        isOpen={false}
        placement='right'
        tracks={{ right: '280px' }}
      />,
    );

    const openButton = page.getByRole('button', { name: 'Open right' });
    const drawerContent = page.getByText('Drawer content');

    await expect.element(openButton).toBeVisible();
    await expect.element(drawerContent).not.toBeInTheDocument();

    await userEvent.tab();
    await expect.element(openButton).toHaveFocus();
    await userEvent.keyboard('{Enter}');

    const closeButton = page.getByRole('button', { name: 'Close right' });

    await expect.element(closeButton).toBeVisible();
    await expect.element(drawerContent).toBeVisible();

    await userEvent.tab();
    await expect.element(closeButton).toHaveFocus();
    await userEvent.keyboard('{Enter}');

    await expect.element(drawerContent).not.toBeInTheDocument();
  });

  test('should retain Sidenav reservation when a different configured Drawer is open', async () => {
    await render(
      <DrawerTrackFixture
        placement='right'
        hasSidenav
        tracks={{ right: '280px' }}
      />,
    );
    const layout = getDrawerLayout();

    await expectDrawerTrack(layout, 'left', '64px');
    await expectDrawerTrack(layout, 'right', '280px');
    expect(getMainGridColumns()).toBe('2 / 4');
    await expect
      .element(page.getByRole('navigation', { name: 'Primary navigation' }))
      .toBeVisible();
  });
});

const CONFIGURED_TRACK_VISUAL_CASES = [
  { name: 'push', push: 'right' },
  { name: 'overlay', push: undefined },
] as const;

describe('DrawerLayout configured track visual regression', () => {
  for (const scenario of CONFIGURED_TRACK_VISUAL_CASES) {
    for (const mode of THEME_MODES) {
      const filename = insertModeInFilename(
        `drawer-layout-configured-${scenario.name}-track.png`,
        mode,
      );

      test(`should capture the configured ${scenario.name} track after a settled close and reopen (${mode} mode)`, async () => {
        await render(
          <ThemeProvider defaultMode={mode}>
            <DrawerTrackFixture
              placement='right'
              push={scenario.push}
              tracks={{ right: '280px' }}
            />
          </ThemeProvider>,
        );
        const layout = getDrawerLayout();

        await expectDrawerTrack(layout, 'right', '280px');
        await closeAndReopen(layout, 'right', '280px');
        await expect
          .element(page.getByTestId('drawer-track-layout'))
          .toMatchScreenshot(filename);
      });
    }
  }
});

createVisualTestScenarios(
  'Drawer',
  PROP_COMBOS.map((variant) => ({
    name: `${variant.placement} placement, ${variant.menuPosition} menu`,
    render: () => <DrawerVariantComponent variant={variant} />,
    screenshotName: `drawer-${variant.placement}-menu-${variant.menuPosition}.png`,
    waitMs: 200,
  })),
);
