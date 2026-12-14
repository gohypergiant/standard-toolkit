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
import type { TextAreaFieldProps } from './types';

/** Context for sharing props across TextAreaField components */
export const TextAreaFieldContext: Context<
  ContextValue<TextAreaFieldProps, HTMLDivElement>
> = createContext<ContextValue<TextAreaFieldProps, HTMLDivElement>>(null);

/**
 * Sets default props for all TextAreaField components within.
 *
 * @example
 * ```tsx
 * <TextAreaFieldProvider isRequired>
 *   <TextAreaField label="Bio">
 *     <TextArea placeholder="Tell us about yourself" />
 *   </TextAreaField>
 *   <TextAreaField label="Comments">
 *     <TextArea placeholder="Additional comments" />
 *   </TextAreaField>
 * </TextAreaFieldProvider>
 * ```
 *
 * @param props - ProviderProps with TextAreaFieldProps.
 * @param props.children - Child components that receive the context.
 * @returns The TextAreaFieldContext provider wrapping children.
 */
export function TextAreaFieldProvider({
  children,
  ...props
}: ProviderProps<TextAreaFieldProps>): ReactElement {
  return (
    <TextAreaFieldContext.Provider value={props}>
      {children}
    </TextAreaFieldContext.Provider>
  );
}
