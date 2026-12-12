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

import { type ReactElement, useCallback, useRef, useState } from 'react';
import { GANTT_CONTAINER_TOP_PX } from '@/components/gantt/constants';
import { useTemporalDataContext } from '@/components/gantt/context/temporal-data';
import { formatTimestampLabel } from '@/components/gantt/utils/formatting';
import { shouldRenderCurrentTime } from '@/components/gantt/utils/helpers';
import styles from './styles.module.css';
import { useCurrentTimeLayout } from './use-current-time-layout';

function CurrentTimeInner({ currentTimeMs }: { currentTimeMs: number }) {
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const indicatorElementRef = useRef<HTMLDivElement>(null);

  const { labelElementRef } = useCurrentTimeLayout({
    currentTimeElement: element,
    currentTimeMs,
    indicatorElement: indicatorElementRef.current,
  });

  const assignElementRef = useCallback((node: HTMLDivElement | null) => {
    setElement(node);
  }, []);

  return (
    <div
      ref={assignElementRef}
      className={styles['current-time-marker']}
      data-top={GANTT_CONTAINER_TOP_PX}
    >
      <div ref={labelElementRef} className={styles['current-time-label']}>
        <span>{formatTimestampLabel(currentTimeMs)}</span>
      </div>
      <div
        ref={indicatorElementRef}
        className={styles['current-time-indicator']}
      />
    </div>
  );
}

function useDisplayCurrentTime(currentTimeMs: number) {
  const { renderedRegionBounds } = useTemporalDataContext();

  return shouldRenderCurrentTime(currentTimeMs, renderedRegionBounds);
}

/**
 * Current-time indicator (label plus dashed line) shown in the timeline header.
 *
 * Renders only when `currentTimeMs` falls within the rendered region. It is a
 * separate component because its parent cannot read the temporal data context
 * needed for that check. Must be rendered inside a `Gantt`.
 *
 * @param props - Component props.
 * @param props.currentTimeMs - Current time in epoch milliseconds.
 * @returns The indicator, or `null` when the current time is outside the rendered region.
 *
 * @example
 * ```tsx
 * <ContentHeader>
 *   {currentTimeMs && <CurrentTime currentTimeMs={currentTimeMs} />}
 *   <Timeline />
 * </ContentHeader>
 * ```
 */
export function CurrentTime({
  currentTimeMs,
}: {
  currentTimeMs: number;
}): ReactElement | null {
  const shouldDisplayCurrentTime = useDisplayCurrentTime(currentTimeMs);

  return shouldDisplayCurrentTime ? (
    <CurrentTimeInner currentTimeMs={currentTimeMs} />
  ) : null;
}
