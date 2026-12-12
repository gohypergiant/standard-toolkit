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

import { useGanttContext } from '@/components/gantt/context';

/**
 * Returns the client height of the Gantt root element, read during render.
 *
 * Must be used inside a `Gantt`.
 *
 * @returns Height in pixels, or 0 before the root element is mounted.
 *
 * @example
 * ```tsx
 * const rootElementHeight = useRootElementHeight();
 * const rowAreaHeight = rootElementHeight - GANTT_HEADER_HEIGHT_PX;
 * ```
 */
export function useRootElementHeight(): number {
  const { rootElement } = useGanttContext();

  const rootElementHeight = rootElement?.clientHeight ?? 0;

  return rootElementHeight;
}
