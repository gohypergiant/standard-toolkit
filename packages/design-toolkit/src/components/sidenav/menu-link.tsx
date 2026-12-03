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
import { useRef } from 'react';
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import { Link } from 'react-aria-components/Link';
import { Tooltip } from '../tooltip';
import { TooltipTrigger } from '../tooltip/trigger';
import styles from './styles.module.css';
import type { SidenavMenuLinkProps } from './types';

/**
 * SidenavMenuLink - Link component for a sidenav menu
 *
 * Provides a link with a tooltip inside a sidenav menu. Use it in place of
 * `SidenavMenuItem` when the item navigates to a URL. Pass
 * `aria-current="page"` to highlight the link for the current page.
 *
 * @example
 * ```tsx
 * <SidenavMenu icon={<Icon><Settings /></Icon>} title="Settings">
 *   <SidenavMenuLink href="/settings/profile" aria-current="page" textValue="Profile">
 *     <Text>Profile</Text>
 *   </SidenavMenuLink>
 *   <SidenavMenuItem>Preferences</SidenavMenuItem>
 * </SidenavMenu>
 * ```
 *
 * @param props - {@link SidenavMenuLinkProps}
 * @param props.className - CSS class for the link.
 * @param props.children - Link content.
 * @param props.textValue - Text displayed in the tooltip.
 * @returns The rendered SidenavMenuLink component.
 */
export function SidenavMenuLink({
  className,
  children,
  textValue,
  ...rest
}: SidenavMenuLinkProps) {
  // Implement ref to place tooltip inside Link DOM to enable contextual styling
  const ref = useRef(null);

  return (
    <TooltipTrigger>
      <Link
        {...rest}
        ref={ref}
        className={composeRenderProps(className, (className) =>
          clsx(styles.item, className),
        )}
      >
        {children}
      </Link>
      <Tooltip parentRef={ref} placement='right' className={styles.tooltip}>
        {textValue}
      </Tooltip>
    </TooltipTrigger>
  );
}
