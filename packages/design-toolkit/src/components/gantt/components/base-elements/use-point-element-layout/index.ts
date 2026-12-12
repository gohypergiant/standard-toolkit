// __private-exports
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

import { useCallback, useMemo } from 'react';
import { TIMESCALE_MAPPING } from '@/components/gantt/constants';
import { useTemporalDataContext } from '@/components/gantt/context/temporal-data';
import { useLayoutSubscription } from '@/components/gantt/hooks/use-layout-subscription';
import { selectors } from '@/components/gantt/store';
import { derivePointElementLayout } from '@/components/gantt/utils/layout';

type UsePointElementLayoutProps = {
  element: HTMLDivElement | null;
  timeMs: number;
};

/**
 * Keeps a point element's horizontal position in sync with the timeline.
 *
 * Writes the element's offset to the `--translate-x` CSS custom property
 * whenever the rounded scroll position changes, bypassing React renders so
 * scrolling stays smooth. Must be used inside a `Gantt`.
 *
 * @param props - Layout inputs.
 * @param props.element - Element to position; no-op while `null`.
 * @param props.timeMs - Timestamp in epoch milliseconds the element represents.
 *
 * @example
 * ```tsx
 * const [element, setElement] = useState<HTMLDivElement | null>(null);
 *
 * usePointElementLayout({ element, timeMs });
 *
 * return <div ref={setElement} />;
 * ```
 */
export function usePointElementLayout({
  element,
  timeMs,
}: UsePointElementLayoutProps): void {
  const { renderedRegionBounds, msPerPx, timescale, totalBounds } =
    useTemporalDataContext();

  const applyLayout = useCallback(() => {
    if (!element) {
      return;
    }

    const { translateX } = derivePointElementLayout(
      renderedRegionBounds,
      timeMs,
      totalBounds,
      msPerPx,
    );

    element.style.setProperty('--translate-x', `${translateX}px`);
  }, [element, renderedRegionBounds, timeMs, totalBounds, msPerPx]);

  const selector = useMemo(
    () => selectors.roundedCurrentPositionMs(TIMESCALE_MAPPING[timescale]),
    [timescale],
  );

  useLayoutSubscription({
    callback: applyLayout,
    selector,
  });
}
