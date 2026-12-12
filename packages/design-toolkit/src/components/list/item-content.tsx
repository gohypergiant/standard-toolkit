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
import styles from './styles.module.css';
import type { ReactElement } from 'react';
import type { ListItemContentProps } from './types';

/**
 * ListItemContent - Container for list item title and description
 *
 * Provides consistent spacing and layout for text content within list items.
 * Should contain ListItemTitle and optionally ListItemDescription components.
 *
 * @example
 * ```tsx
 * <ListItemContent>
 *   <ListItemTitle>Item Title</ListItemTitle>
 *   <ListItemDescription>Optional description text</ListItemDescription>
 * </ListItemContent>
 * ```
 *
 * @param props - {@link ListItemContentProps}
 * @param props.className - Optional CSS class name.
 * @returns The rendered ListItemContent component.
 */
export function ListItemContent({
  className,
  ...rest
}: ListItemContentProps): ReactElement {
  return <div {...rest} className={clsx(styles.content, className)} />;
}
