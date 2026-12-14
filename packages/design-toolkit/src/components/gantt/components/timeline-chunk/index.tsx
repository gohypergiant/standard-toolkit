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

import { TIMELINE_CHUNK_WIDTH_PX } from '../../constants';
import { formatTimestampLabel } from '../../utils/formatting';
import styles from '../styles.module.css';
import type { ReactElement } from 'react';

/**
 * Single tick mark drawn beneath a timeline chunk label.
 *
 * @example
 * ```tsx
 * <div className={styles['chunk-ticks-container']}>
 *   <Tick />
 *   <Tick />
 * </div>
 * ```
 */
export function Tick(): ReactElement {
  return (
    <div className={styles['chunk-tick-container']}>
      <span className={styles['chunk-tick']} />
    </div>
  );
}

type TimelineChunkProps = {
  timestampMs: number;
};

/**
 * One fixed-width interval of the timeline header, showing a formatted time label and tick marks.
 *
 * Exposes its timestamp via `data-timestamp`, which the resize observer uses
 * to locate chunks.
 *
 * @example
 * ```tsx
 * {timelineChunks.map((chunk) => (
 *   <TimelineChunk key={chunk.timestampMs} timestampMs={chunk.timestampMs} />
 * ))}
 * ```
 */
export function TimelineChunk({
  timestampMs,
}: TimelineChunkProps): ReactElement {
  return (
    <div
      className={styles.chunk}
      data-width={TIMELINE_CHUNK_WIDTH_PX}
      data-timestamp={timestampMs}
    >
      <div className={styles['chunk-label']}>
        {formatTimestampLabel(timestampMs)}
      </div>
      <div className={styles['chunk-ticks-container']}>
        <Tick />
        <Tick />
      </div>
    </div>
  );
}
