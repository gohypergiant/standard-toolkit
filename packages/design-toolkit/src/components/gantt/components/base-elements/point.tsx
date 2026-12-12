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
import { timestampWithinBounds } from '@/components/gantt/utils/helpers';
import { usePointElementLayout } from './use-point-element-layout';
import type { GanttRowElementColorProp } from '@/components/gantt/types';

/** Props for point-based Gantt elements (markers, brackets). */
export type PointProps = HTMLAttributes<HTMLDivElement> & {
  /** Timestamp in epoch milliseconds for the point position on the timeline. */
  timeMs: number;
  /** Visual color variant. @default 'accent' */
  color?: GanttRowElementColorProp;
};

function PointInner({
  children,
  timeMs,
  color = 'accent',
  ...rest
}: PropsWithChildren<PointProps>) {
  const [element, setElement] = useState<HTMLDivElement | null>(null);

  usePointElementLayout({
    element,
    timeMs,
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
 * Base building block for point-in-time Gantt elements such as markers and brackets.
 *
 * Positions itself on the timeline at `timeMs` and renders nothing when that
 * timestamp falls outside the currently rendered region, so off-screen points
 * cost no DOM. Must be rendered inside a `Gantt` content row.
 *
 * @param props - Point props; `children` render inside the positioned element.
 * @returns The positioned point element, or `null` when `timeMs` is outside the rendered region.
 *
 * @example
 * ```tsx
 * <Point timeMs={eventMs} color='serious' className={styles['marker-container']}>
 *   <div className={styles['marker-point']} />
 * </Point>
 * ```
 */
export function Point(
  props: PropsWithChildren<PointProps>,
): ReactElement | null {
  const { renderedRegionBounds } = useTemporalDataContext();

  if (!timestampWithinBounds(props.timeMs, renderedRegionBounds)) {
    return null;
  }

  return <PointInner {...props} />;
}
