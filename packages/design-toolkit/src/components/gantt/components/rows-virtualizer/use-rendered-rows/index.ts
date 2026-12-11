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
  Children,
  cloneElement,
  type JSX,
  type PropsWithChildren,
  type ReactElement,
  useEffect,
  useMemo,
} from 'react';
import { useGanttContext } from '@/components/gantt/context';
import {
  useGanttStore,
  useGanttStoreApi,
} from '@/components/gantt/context/store';
import { useScrollbarHeight } from '@/components/gantt/hooks/use-scrollbar-height';
import { selectors } from '@/components/gantt/store';
import { deriveRenderedSlice } from '@/components/gantt/utils/layout';

type RowChild = ReactElement<JSX.IntrinsicElements['div']>;

const applyVirtualizedRowStyles =
  (startIndex: number, rowHeightPx: number) =>
  (element: RowChild, index: number) =>
    cloneElement(element, {
      style: {
        ...element.props.style,
        position: 'absolute',
        transform: `translateY(${rowHeightPx * (startIndex + index)}px)`,
        width: '100%',
      },
    });

type UseRenderedRowsValue = {
  height: number;
  renderedRows: ReactElement<JSX.IntrinsicElements['div']>[];
};

type UseRenderedRowsProps = {
  heightPx: number;
};

/**
 * Selects the slice of row children to render for the current vertical scroll position.
 *
 * Each rendered row is absolutely positioned at its true offset. The total
 * virtualized height (all rows plus the horizontal scrollbar) is returned and
 * also written to the store for overflow management. Must be used inside a `Gantt`.
 *
 * @param props - Hook inputs.
 * @param props.children - All row elements; each must accept a `style` prop.
 * @param props.heightPx - Height of the visible row area in pixels.
 * @returns The total virtualized `height` in pixels and the positioned `renderedRows`.
 *
 * @example
 * ```tsx
 * const { height, renderedRows } = useRenderedRows({
 *   children,
 *   heightPx: rootElementHeight - GANTT_HEADER_HEIGHT_PX,
 * });
 * ```
 */
export function useRenderedRows({
  children,
  heightPx,
}: PropsWithChildren<UseRenderedRowsProps>): UseRenderedRowsValue {
  const { rowHeightPx } = useGanttContext();
  const store = useGanttStoreApi();
  const roundedCurrentRowScrollPx = useGanttStore(
    selectors.roundedCurrentRowScrollPx,
  );
  const horizontalScrollbarHeight = useScrollbarHeight();

  const { start, end } = deriveRenderedSlice(
    roundedCurrentRowScrollPx,
    rowHeightPx,
    heightPx,
  );

  const allRows = useMemo(
    () => Children.toArray(children) as RowChild[],
    [children],
  );

  const renderedRows = useMemo(
    () =>
      Children.map(
        allRows.slice(start, end),
        applyVirtualizedRowStyles(start, rowHeightPx),
      ) ?? [],
    [allRows, start, end, rowHeightPx],
  );

  const virtualizedHeight = useMemo(
    () => Children.count(children) * rowHeightPx + horizontalScrollbarHeight,
    [children, rowHeightPx, horizontalScrollbarHeight],
  );

  // Sets the total virtualized height in store so that it can be used
  // for Gantt overflow management.
  useEffect(() => {
    store.setState({ virtualizedHeightPx: virtualizedHeight });
  }, [virtualizedHeight, store]);

  return {
    height: virtualizedHeight,
    renderedRows,
  };
}
