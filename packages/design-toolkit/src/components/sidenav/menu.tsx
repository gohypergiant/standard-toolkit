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
import ChevronDown from '@accelint/icons/chevron-down';
import { type ReactElement, useContext, useRef } from 'react';
import { Button } from 'react-aria-components/Button';
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import { DialogTrigger } from 'react-aria-components/Dialog';
import { Disclosure, DisclosurePanel } from 'react-aria-components/Disclosure';
import { Heading } from 'react-aria-components/Heading';
import { Popover } from 'react-aria-components/Popover';
import { Icon } from '../icon';
import { Tooltip } from '../tooltip';
import { TooltipTrigger } from '../tooltip/trigger';
import { SidenavContext } from './context';
import styles from './styles.module.css';
import type { SidenavMenuProps } from './types';

/**
 * SidenavMenu - Menu component for sidenav
 *
 * Provides a collapsible menu with items for the sidenav
 *
 * @example
 * ```tsx
 * <SidenavMenu icon={<Icon><Settings /></Icon>} title="Settings">
 *   <SidenavMenuItem>Profile</SidenavMenuItem>
 *   <SidenavMenuItem>Preferences</SidenavMenuItem>
 *   <SidenavMenuItem>Security</SidenavMenuItem>
 * </SidenavMenu>
 * ```
 *
 * @param props - {@link SidenavMenuProps}
 * @param props.icon - Icon displayed before the menu title.
 * @param props.title - Menu title text.
 * @param props.classNames - Custom CSS class names for menu elements.
 * @param props.children - Menu items (SidenavMenuItem or SidenavMenuLink components).
 * @returns The rendered SidenavMenu component.
 */
export function SidenavMenu({
  icon,
  title,
  classNames,
  children,
  ...rest
}: SidenavMenuProps): ReactElement {
  const { isOpen } = useContext(SidenavContext);
  const ref = useRef(null);

  return isOpen ? (
    <Disclosure
      className={composeRenderProps(classNames?.menu, (className) =>
        clsx('group/menu', styles.menu, className),
      )}
    >
      <Button
        {...rest}
        slot='trigger'
        className={composeRenderProps(classNames?.button, (className) =>
          clsx(styles.trigger, className),
        )}
      >
        {icon}
        <Heading slot='menu'>{title}</Heading>
        <Icon className={clsx(styles.transient, classNames?.icon)}>
          <ChevronDown className={styles.triggerChevron} />
        </Icon>
      </Button>
      <DisclosurePanel
        className={composeRenderProps(
          classNames?.disclosurePanel,
          (className) => className ?? '',
        )}
      >
        <div className={clsx(styles.content, classNames?.panelContent)}>
          {children}
        </div>
      </DisclosurePanel>
    </Disclosure>
  ) : (
    <DialogTrigger>
      <TooltipTrigger isDisabled={isOpen}>
        <Button
          {...rest}
          ref={ref}
          className={composeRenderProps(classNames?.button, (className) =>
            clsx(styles.trigger, className),
          )}
        >
          {icon}
        </Button>
        <Tooltip parentRef={ref} placement='right' className={styles.tooltip}>
          {title}
        </Tooltip>
      </TooltipTrigger>
      <Popover
        className={composeRenderProps(classNames?.popoverPanel, (className) =>
          clsx(styles.panel, className),
        )}
        placement='right top'
        shouldFlip={false}
      >
        <Heading slot='panel'>{title}</Heading>
        <div className={clsx(styles.content, classNames?.panelContent)}>
          {children}
        </div>
      </Popover>
    </DialogTrigger>
  );
}
