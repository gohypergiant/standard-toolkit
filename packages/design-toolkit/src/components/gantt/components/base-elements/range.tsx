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

import {
  type HTMLAttributes,
  type PropsWithChildren,
  type ReactElement,
  useCallback,
  useState,
} from 'react';
import { useTemporalDataContext } from '@/components/gantt/context/temporal-data';
import { shouldRenderRangeElement } from '@/components/gantt/utils/helpers';
import { useRangeElementLayout } from './use-range-element-layout';
import type { GanttRowElementColorProp } from '@/components/gantt/types';

/** Props for range-based Gantt elements (blocks, spacers). */
export type RangeProps = HTMLAttributes<HTMLDivElement> & {
  /** Start timestamp in epoch milliseconds for the range element. */
  startTimeMs: number;
  /** End timestamp in epoch milliseconds for the range element. */
  endTimeMs: number;
  /** Visual color variant. @default 'accent' */
  color?: GanttRowElementColorProp;
};

function RangeInner({
  children,
  startTimeMs,
  endTimeMs,
  color = 'accent',
  ...rest
}: PropsWithChildren<RangeProps>) {
  const [element, setElement] = useState<HTMLDivElement | null>(null);

  useRangeElementLayout({
    element,
    timeBounds: {
      startMs: startTimeMs,
      endMs: endTimeMs,
    },
  });

  const assignElementRef = useCallback((node: HTMLDivElement | null) => {
    setElement(node);
  }, []);

  return (
    <div ref={assignElementRef} data-color={color} {...rest}>
      {children}
    </div>
  );
}

/**
 * Base building block for time-range Gantt elements such as blocks and spacers.
 *
 * Sizes and positions itself between `startTimeMs` and `endTimeMs`, clipped to
 * the currently rendered region, and renders nothing when the range does not
 * overlap that region. Must be rendered inside a `Gantt` content row.
 *
 * @param props - Range props; `children` render inside the sized element.
 * @returns The positioned range element, or `null` when the range is outside the rendered region.
 *
 * @example
 * ```tsx
 * <Range startTimeMs={task.startMs} endTimeMs={task.endMs} className={styles['row-block']}>
 *   {task.name}
 * </Range>
 * ```
 */
export function Range(
  props: PropsWithChildren<RangeProps>,
): ReactElement | null {
  const { renderedRegionBounds } = useTemporalDataContext();
  const { startTimeMs, endTimeMs } = props;

  if (
    !shouldRenderRangeElement(renderedRegionBounds, {
      startMs: startTimeMs,
      endMs: endTimeMs,
    })
  ) {
    return null;
  }

  return <RangeInner {...props} />;
}
