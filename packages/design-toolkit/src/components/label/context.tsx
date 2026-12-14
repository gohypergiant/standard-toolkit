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
import type { LabelProps } from './types';

/**
 * Context for sharing Label props across component tree.
 */
export const LabelContext: Context<ContextValue<LabelProps, HTMLLabelElement>> =
  createContext<ContextValue<LabelProps, HTMLLabelElement>>(null);

/**
 * LabelProvider - Context provider for setting default Label props.
 *
 * Use this to configure shared isRequired and isDisabled states
 * across multiple Label components.
 *
 * @param props - ProviderProps<LabelProps>
 * @param props.children - Child components to receive context.
 * @returns The rendered LabelProvider component.
 *
 * @example
 * ```tsx
 * <LabelProvider isRequired>
 *   <Label>First Name</Label>
 *   <Label>Last Name</Label>
 * </LabelProvider>
 * ```
 */
export function LabelProvider({
  children,
  ...props
}: ProviderProps<LabelProps>): ReactElement {
  return (
    <LabelContext.Provider value={props}>{children}</LabelContext.Provider>
  );
}
