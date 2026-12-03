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
import { render, screen, within } from '@testing-library/react';
import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Tooltip } from './';
import { TooltipTrigger } from './trigger';
import type { TooltipTriggerComponentProps } from 'react-aria-components/Tooltip';

function setup({
  children = 'Foo',
  isOpen = true,
  ...rest
}: Partial<TooltipTriggerComponentProps> = {}) {
  render(
    <TooltipTrigger isOpen={isOpen}>
      <span className='fg-primary-bold'>{children}</span>
      <Tooltip>My tooltip</Tooltip>
    </TooltipTrigger>,
  );

  return {
    ...rest,
    children,
    isOpen,
  };
}

describe('Tooltip', () => {
  it('should render', () => {
    const { children } = setup();

    expect(screen.getByText(`${children}`)).toBeInTheDocument();
  });

  describe('overlay container', () => {
    function getOverlayContainers(spy: ReturnType<typeof vi.spyOn>) {
      return spy.mock.results
        .map((result) => result.value as HTMLElement)
        .filter((el) => el.getAttribute?.('class') === 'absolute');
    }

    it('should not create an overlay container without a parentRef', () => {
      const spy = vi.spyOn(document, 'createElement');

      setup();

      expect(getOverlayContainers(spy)).toHaveLength(0);
    });

    it('should attach an overlay container to the parentRef element', () => {
      function Wrapper() {
        const parentRef = useRef<HTMLDivElement>(null);

        return (
          <div ref={parentRef} data-testid='parent'>
            <TooltipTrigger isOpen>
              <span>Foo</span>
              <Tooltip parentRef={parentRef}>My tooltip</Tooltip>
            </TooltipTrigger>
          </div>
        );
      }

      render(<Wrapper />);

      const overlayContainer = screen
        .getByTestId('parent')
        .querySelector<HTMLElement>('div.absolute');

      expect(overlayContainer).not.toBeNull();
      expect(
        within(overlayContainer as HTMLElement).getByText('My tooltip'),
      ).toBeInTheDocument();
    });

    it('should not create an overlay container when the parentRef is never attached', () => {
      const spy = vi.spyOn(document, 'createElement');

      function Wrapper() {
        const parentRef = useRef<HTMLDivElement>(null);

        return (
          <TooltipTrigger isOpen>
            <span>Foo</span>
            <Tooltip parentRef={parentRef}>My tooltip</Tooltip>
          </TooltipTrigger>
        );
      }

      render(<Wrapper />);

      expect(getOverlayContainers(spy)).toHaveLength(0);
    });

    it('should keep the same overlay container when the parentRef object changes', () => {
      function Wrapper() {
        const [parent, setParent] = useState<HTMLDivElement | null>(null);

        return (
          <div ref={setParent} data-testid='parent'>
            <TooltipTrigger isOpen>
              <span>Foo</span>
              <Tooltip parentRef={{ current: parent }}>My tooltip</Tooltip>
            </TooltipTrigger>
          </div>
        );
      }

      const { rerender } = render(<Wrapper />);
      const parent = screen.getByTestId('parent');
      const initialContainer = parent.querySelector('div.absolute');

      rerender(<Wrapper />);

      expect(initialContainer).not.toBeNull();
      expect(parent.querySelector('div.absolute')).toBe(initialContainer);
    });
  });
});
