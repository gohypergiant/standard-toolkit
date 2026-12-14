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
import type { SwitchProps } from './types';

/** Context for sharing props across Switch components */
export const SwitchContext: Context<
  ContextValue<SwitchProps, HTMLLabelElement>
> = createContext<ContextValue<SwitchProps, HTMLLabelElement>>(null);

/**
 * Sets default props for all Switch components within.
 *
 * @example
 * ```tsx
 * <SwitchProvider isDisabled={true}>
 *   <Switch>Option 1</Switch>
 *   <Switch>Option 2</Switch>
 * </SwitchProvider>
 * ```
 *
 * @param props - ProviderProps with SwitchProps.
 * @param props.children - Child components that receive the context.
 * @returns The SwitchContext provider wrapping children.
 */
export function SwitchProvider({
  children,
  ...props
}: ProviderProps<SwitchProps>): ReactElement {
  return (
    <SwitchContext.Provider value={props}>{children}</SwitchContext.Provider>
  );
}
