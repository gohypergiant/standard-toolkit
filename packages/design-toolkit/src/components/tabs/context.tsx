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
import { type Context, createContext, type ReactElement } from 'react';
import type { ContextValue } from 'react-aria-components/slots';
import type { ProviderProps } from '@/lib/types';
import type { TabProps, TabsProps } from './types';

/** Context for sharing props across Tabs components */
export const TabsContext: Context<ContextValue<TabsProps, HTMLDivElement>> =
  createContext<ContextValue<TabsProps, HTMLDivElement>>(null);

/**
 * Sets default props for all Tabs components within.
 *
 * @example
 * ```tsx
 * <TabsProvider orientation="vertical">
 *   <Tabs>
 *     <TabList>
 *       <Tab>Profile</Tab>
 *       <Tab>Settings</Tab>
 *     </TabList>
 *   </Tabs>
 * </TabsProvider>
 * ```
 *
 * @param props - ProviderProps with TabsProps.
 * @param props.children - Child components that receive the context.
 * @returns The TabsContext provider wrapping children.
 */
export function TabsProvider({
  children,
  ...props
}: ProviderProps<TabsProps>): ReactElement {
  return <TabsContext.Provider value={props}>{children}</TabsContext.Provider>;
}

export const TabContext: Context<ContextValue<TabProps, Element>> =
  createContext<ContextValue<TabProps, Element>>(null);

/**
 * Sets default props for all Tab components within, such as alignment or
 * flex behavior, so individual tabs do not need to repeat them.
 *
 * @param props - ProviderProps with TabProps.
 * @param props.children - Child components that receive the context.
 * @returns The TabContext provider wrapping children.
 *
 * @example
 * ```tsx
 * <Tabs>
 *   <TabList>
 *     <TabProvider align="center" flex={false}>
 *       <Tab id="profile">Profile</Tab>
 *       <Tab id="settings">Settings</Tab>
 *     </TabProvider>
 *   </TabList>
 * </Tabs>
 * ```
 */
export function TabProvider({
  children,
  ...props
}: ProviderProps<TabProps>): ReactElement {
  return <TabContext.Provider value={props}>{children}</TabContext.Provider>;
}
