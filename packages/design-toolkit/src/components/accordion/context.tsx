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
import { type Context, createContext } from 'react';
import type { ContextValue } from 'react-aria-components/slots';
import type { AccordionProps } from './types';

/**
 * React context for sharing accordion configuration across components.
 *
 * Provides variant and disabled state to nested accordion components
 * (header, trigger, panel) without explicit prop drilling.
 */
export const AccordionContext: Context<
  ContextValue<AccordionProps, HTMLDivElement>
> = createContext<ContextValue<AccordionProps, HTMLDivElement>>(null);
