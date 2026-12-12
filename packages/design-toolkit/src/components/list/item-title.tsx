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
import { useListItemVariant } from './context';
import styles from './styles.module.css';
import type { ReactElement } from 'react';
import type { ListItemTitleProps } from './types';

/**
 * ListItemTitle - Primary text label for list items
 *
 * Renders the main title text with appropriate typography based on the list variant.
 * Automatically adjusts font size for cozy (header-m) and compact (header-s) variants.
 *
 * @example
 * ```tsx
 * <ListItemTitle>John Doe</ListItemTitle>
 * ```
 *
 * @param props - {@link ListItemTitleProps}
 * @param props.children - Title text content.
 * @param props.className - Optional CSS class name.
 * @returns The rendered ListItemTitle component.
 */
export function ListItemTitle({
  children,
  className,
  ...rest
}: ListItemTitleProps): ReactElement {
  const variant = useListItemVariant();

  return (
    <div {...rest} className={clsx(styles.title, styles[variant], className)}>
      {children}
    </div>
  );
}
