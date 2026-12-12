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

import { clsx } from '@accelint/design-foundation/lib/utils';
import { type ReactElement, useContext } from 'react';
import { Text, type TextProps } from 'react-aria-components/Text';
import { TreeContext } from './context';
import styles from './styles.module.css';

/**
 * TreeItemDescription - Secondary descriptive text for a tree item
 *
 * @example
 * ```tsx
 * <TreeItemContent>
 *   <TreeItemLabel>Project Files</TreeItemLabel>
 *   <TreeItemDescription>Last modified 2 hours ago</TreeItemDescription>
 * </TreeItemContent>
 * ```
 *
 * @param props - TextProps from react-aria-components.
 * @param props.children - Description text content.
 * @param props.className - CSS class for the description.
 * @returns The rendered TreeItemDescription component, or null if variant is 'crammed'.
 */
export function TreeItemDescription({
  children,
  className,
}: TextProps): ReactElement | null {
  const { variant } = useContext(TreeContext);

  return variant === 'crammed' ? null : (
    <Text
      data-slot='description'
      className={clsx(styles.description, className)}
    >
      {children}
    </Text>
  );
}
