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

import type { ProviderProps } from '@/lib/types';
import 'client-only';
import { type Context, createContext, type ReactElement } from 'react';
import type { ContextValue } from 'react-aria-components/slots';
import type { HotkeyProps } from './types';

/**
 * Context for sharing Hotkey props across component tree.
 */
export const HotkeyContext: Context<ContextValue<HotkeyProps, HTMLElement>> =
  createContext<ContextValue<HotkeyProps, HTMLElement>>(null);

/**
 * HotkeyProvider - Context provider for setting default Hotkey props.
 *
 * Use this to configure shared variant across multiple Hotkey components.
 *
 * @param props - ProviderProps<HotkeyProps>
 * @param props.children - Child components to receive context.
 * @returns The rendered HotkeyProvider component.
 *
 * @example
 * ```tsx
 * <HotkeyProvider variant="flat">
 *   <Hotkey>Ctrl</Hotkey>
 *   <Hotkey>C</Hotkey>
 * </HotkeyProvider>
 * ```
 */
export function HotkeyProvider({
  children,
  ...props
}: ProviderProps<HotkeyProps>): ReactElement {
  return (
    <HotkeyContext.Provider value={props}>{children}</HotkeyContext.Provider>
  );
}
