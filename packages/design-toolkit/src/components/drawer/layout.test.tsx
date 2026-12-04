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

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DrawerLayout } from './layout';
import type { CSSProperties } from 'react';
import type { DrawerLayoutTracks } from './types';

const PLACEMENTS = ['top', 'right', 'bottom', 'left'] as const;

const TRACKS = {
  top: '72px',
  right: 'minmax(18rem, 30vw)',
  bottom: 'var(--bottom-track)',
  left: 'calc(12rem + 8px)',
} satisfies Required<DrawerLayoutTracks>;

function getConfiguredSize(placement: (typeof PLACEMENTS)[number]): string {
  return screen
    .getByTestId('layout')
    .style.getPropertyValue(`--drawer-${placement}-configured-size`);
}

describe('DrawerLayout', () => {
  it.each(PLACEMENTS)(
    'should serialize the configured %s track',
    (placement) => {
      render(<DrawerLayout data-testid='layout' tracks={TRACKS} />);

      expect(getConfiguredSize(placement)).toBe(TRACKS[placement]);
    },
  );

  it('should not forward the tracks prop as an attribute', () => {
    render(<DrawerLayout data-testid='layout' tracks={TRACKS} />);

    expect(screen.getByTestId('layout')).not.toHaveAttribute('tracks');
  });

  it.each(['top', 'right', 'bottom'] as const)(
    'should leave the omitted %s track unset',
    (placement) => {
      render(
        <DrawerLayout
          data-testid='layout'
          tracks={{ left: 'var(--navigation-width)' }}
        />,
      );

      expect(getConfiguredSize(placement)).toBe('');
    },
  );

  it('should preserve caller styles alongside tracks', () => {
    render(
      <DrawerLayout
        data-testid='layout'
        style={{ color: 'red' }}
        tracks={{ left: '256px' }}
      />,
    );

    expect(screen.getByTestId('layout').style.color).toBe('red');
    expect(getConfiguredSize('left')).toBe('256px');
  });

  it('should let a caller style override a configured track', () => {
    render(
      <DrawerLayout
        data-testid='layout'
        style={{ '--drawer-left-configured-size': '300px' } as CSSProperties}
        tracks={{ left: '256px' }}
      />,
    );

    expect(getConfiguredSize('left')).toBe('300px');
  });

  it('should keep a caller style track when that placement is omitted from tracks', () => {
    render(
      <DrawerLayout
        data-testid='layout'
        style={{ '--drawer-left-configured-size': '300px' } as CSSProperties}
        tracks={{ right: '280px' }}
      />,
    );

    expect(getConfiguredSize('left')).toBe('300px');
  });
});
