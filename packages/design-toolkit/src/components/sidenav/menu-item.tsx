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
import { ToggleButton } from 'react-aria-components/ToggleButton';
import { Tooltip } from '../tooltip';
import { TooltipTrigger } from '../tooltip/trigger';
import styles from './styles.module.css';
import type { SidenavMenuItemProps } from './types';

/**
 * SidenavMenuItem - Menu item component for sidenav
 *
 * Provides a selectable item within a sidenav menu. Passing `href` renders a
 * native anchor (with a tooltip, no external arrow) instead of a toggle button.
 *
 * @example
 * ```tsx
 * <SidenavMenu icon={<Settings />} title="Settings">
 *   <SidenavMenuItem isSelected={true}>Profile</SidenavMenuItem>
 *   <SidenavMenuItem>Preferences</SidenavMenuItem>
 * </SidenavMenu>
 * ```
 *
 * @param props - {@link SidenavMenuItemProps}
 * @param props.className - CSS class for the menu item.
 * @param props.children - Menu item content.
 * @param props.href - When set, renders a link instead of a toggle button.
 * @param props.textValue - Tooltip text for the link variant.
 * @returns The rendered SidenavMenuItem component.
 */
export function SidenavMenuItem(props: SidenavMenuItemProps) {
  // Ref places the tooltip inside the link DOM for contextual styling
  const ref = useRef(null);

  if (props.href !== undefined) {
    const { className, children, textValue, ...rest } = props;

    return (
      <TooltipTrigger>
        <Link
          {...rest}
          ref={ref}
          className={composeRenderProps(className, (className) =>
            clsx('group/link', styles.link, className),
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

  const { className, children, textValue: _textValue, ...rest } = props;

  return (
    <ToggleButton
      {...rest}
      className={composeRenderProps(className, (className) =>
        clsx(styles.item, className),
      )}
    >
      {children}
    </ToggleButton>
  );
}
