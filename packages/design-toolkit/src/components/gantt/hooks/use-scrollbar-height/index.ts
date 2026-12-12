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

import { useEffect, useState } from 'react';
import { useGanttContext } from '../../context';

/**
 * Measures the height of the content container's horizontal scrollbar.
 *
 * Re-measures when the container resizes, so virtualized height accounts for
 * the scrollbar. Must be used inside a `Gantt`.
 *
 * @returns Scrollbar height in pixels, or 0 before the content element is mounted.
 *
 * @example
 * ```tsx
 * const horizontalScrollbarHeight = useScrollbarHeight();
 * const totalHeight = rowCount * rowHeightPx + horizontalScrollbarHeight;
 * ```
 */
export function useScrollbarHeight(): number {
  const { ganttContentElement } = useGanttContext();
  const [scrollbarHeight, setScrollbarHeight] = useState<number>(0);

  useEffect(() => {
    if (!ganttContentElement) {
      return;
    }

    const calculateScrollbarHeight = () => {
      const height =
        ganttContentElement.offsetHeight - ganttContentElement.clientHeight;
      setScrollbarHeight(height);
    };

    // Calculate on mount
    calculateScrollbarHeight();

    // Set up ResizeObserver to recalculate when dimensions change. This is
    // needed because the height of ganttContentElement can change following
    // a re-render. This hook does not access any of the values from
    // TemporalDataProvider which would affect the height of ganttContentElement,
    // so a ResizeObserver is used to detect changes.
    const resizeObserver = new ResizeObserver(() => {
      calculateScrollbarHeight();
    });

    resizeObserver.observe(ganttContentElement);

    // Clean up observer on unmount
    return () => {
      resizeObserver.disconnect();
    };
  }, [ganttContentElement]);

  return scrollbarHeight;
}
