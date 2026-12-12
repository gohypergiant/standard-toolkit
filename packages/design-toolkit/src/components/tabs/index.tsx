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
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import { useContextProps } from 'react-aria-components/slots';
import { Tabs as AriaTabs } from 'react-aria-components/Tabs';
import { TabStyleDefaults } from './constants';
import { TabProvider, TabsContext } from './context';
import styles from './styles.module.css';
import type { ReactElement } from 'react';
import type { TabsProps } from './types';

/**
 * Tabs - Tab navigation for organizing content into multiple sections
 *
 * Supports horizontal and vertical orientations with text or icon tabs.
 *
 * @param props - {@link TabsProps}
 * @param props.ref - Ref to the tabs container element.
 * @param props.children - TabList and TabPanel components.
 * @param props.className - CSS class for the tabs container.
 * @param props.align - Justification alignment passed down to Tab components. (only applicable when orientation is horizontal)
 * @param props.flex - Boolean passed down to Tab components. (only applicable when orientation is horizontal)
 * @returns The rendered Tabs component.
 *
 * @example
 * ```tsx
 * <Tabs>
 *   <TabList>
 *     <Tab id="overview">Overview</Tab>
 *     <Tab id="settings">Settings</Tab>
 *   </TabList>
 *   <TabPanel id="overview">Overview content</TabPanel>
 *   <TabPanel id="settings">Settings content</TabPanel>
 * </Tabs>
 * ```
 */
export function Tabs({ ref, ...props }: TabsProps): ReactElement {
  [props, ref] = useContextProps(props, ref ?? null, TabsContext);

  const { children, className, align, flex, ...rest } = {
    ...TabStyleDefaults,
    ...props,
  };

  return (
    <TabProvider align={align} flex={flex}>
      <AriaTabs
        {...rest}
        ref={ref}
        className={composeRenderProps(className, (className) =>
          clsx('group/tabs', styles.tabs, className),
        )}
      >
        {children}
      </AriaTabs>
    </TabProvider>
  );
}
