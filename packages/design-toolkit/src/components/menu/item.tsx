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

import ChevronRight from '@accelint/icons/chevron-right';
import 'client-only';
import { clsx } from '@accelint/design-foundation/lib/utils';
import { type ReactElement, useContext } from 'react';
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import { KeyboardContext } from 'react-aria-components/Keyboard';
import { MenuItem as AriaMenuItem } from 'react-aria-components/Menu';
import { DEFAULT_SLOT, Provider } from 'react-aria-components/slots';
import { Text } from 'react-aria-components/Text';
import { isSlottedContextValue } from '../../lib/utils';
import { Icon } from '../icon';
import { IconContext } from '../icon/context';
import { MenuContext } from './context';
import styles from './styles.module.css';
import type { MenuItemProps } from './types';

/**
 * MenuItem - Individual selectable item within a Menu
 *
 * Supports labels, descriptions, icons, hotkeys, and submenu indicators.
 * String children are automatically wrapped in a Text label slot.
 *
 * @example
 * ```tsx
 * <MenuItem>
 *   <MenuItemLabel>Edit</MenuItemLabel>
 *   <MenuItemDescription>Modify the item</MenuItemDescription>
 * </MenuItem>
 * ```
 *
 * @param props - {@link MenuItemProps}
 * @param props.children - Content to render inside the menu item.
 * @param props.classNames - CSS class names for menu item elements.
 * @param props.color - Color variant for the menu item.
 * @returns The rendered MenuItem component.
 */
export function MenuItem({
  children,
  classNames,
  color = 'info',
  ...rest
}: MenuItemProps): ReactElement {
  const context = useContext(MenuContext);
  const variant =
    (isSlottedContextValue(context) ? undefined : context?.variant) ?? 'cozy';

  return (
    <AriaMenuItem
      {...rest}
      className={composeRenderProps(classNames?.item, (className) =>
        clsx('group/menu-item', styles.item, styles[variant], className),
      )}
      data-color={color}
    >
      {composeRenderProps(children, (children, { hasSubmenu }) => (
        <Provider
          values={[
            [
              KeyboardContext,
              { className: clsx(styles.hotkey, classNames?.hotkey) },
            ],
            [
              IconContext,
              {
                slots: {
                  [DEFAULT_SLOT]: {
                    className: clsx(styles.icon, classNames?.icon),
                  },
                  submenu: { className: clsx(styles.more, classNames?.more) },
                },
              },
            ],
          ]}
        >
          {typeof children === 'string' ? (
            <Text slot='label' className={classNames?.text}>
              {children}
            </Text>
          ) : (
            children
          )}
          {hasSubmenu && (
            <Icon slot='submenu'>
              <ChevronRight />
            </Icon>
          )}
        </Provider>
      ))}
    </AriaMenuItem>
  );
}
