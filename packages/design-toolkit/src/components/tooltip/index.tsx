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
'use client';

import 'client-only';
import { clsx } from '@accelint/design-foundation/lib/utils';
import { type ReactElement, useEffect, useState } from 'react';
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import { Tooltip as AriaTooltip } from 'react-aria-components/Tooltip';
import { PortalProvider } from '@/providers/portal';
import styles from './styles.module.css';
import type { TooltipProps } from './types';

/**
 * Tooltip - Contextual popup for additional information
 *
 * Displays on hover or focus with automatic positioning and accessibility support.
 *
 * @param props - {@link TooltipProps}
 * @param props.children - Tooltip content.
 * @param props.parentRef - Element to render the tooltip into. Defaults to `document.body`; the element must be mounted when the tooltip mounts.
 * @param props.className - CSS class for the tooltip.
 * @param props.offset - Distance from the trigger element.
 * @param props.placement - Position relative to the trigger.
 * @returns The rendered Tooltip component.
 *
 * @example
 * ```tsx
 * <TooltipTrigger>
 *   <Button>Hover me</Button>
 *   <Tooltip>Additional information</Tooltip>
 * </TooltipTrigger>
 * ```
 */
export function Tooltip({
  children,
  parentRef,
  className,
  offset = 5,
  placement = 'bottom',
  ...props
}: TooltipProps): ReactElement {
  const [overlayContainer, setOverlayContainer] = useState<HTMLElement | null>(
    null,
  );

  useEffect(() => {
    // Only create a container once there is a parent element to attach it to;
    // an unattached container would be retained as a detached DOM node.
    if (!parentRef?.current) {
      setOverlayContainer(null);

      return;
    }

    if (!overlayContainer) {
      const div = document.createElement('div');

      div.setAttribute('class', 'absolute');

      setOverlayContainer(div);
    }
  }, [parentRef, overlayContainer]);

  return (
    <PortalProvider parentRef={parentRef} inject={overlayContainer}>
      <AriaTooltip
        {...props}
        className={composeRenderProps(className, (className) =>
          clsx(styles.tooltip, className),
        )}
        offset={offset}
        placement={placement}
      >
        {children}
      </AriaTooltip>
    </PortalProvider>
  );
}
