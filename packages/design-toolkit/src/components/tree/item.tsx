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
import { type ReactElement, useContext, useMemo } from 'react';
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import { TreeItem as AriaTreeItem } from 'react-aria-components/Tree';
import { TreeContext, TreeItemContext } from './context';
import styles from './styles.module.css';
import type { TreeItemProps } from './types';

/**
 * TreeItem - Individual node in the tree hierarchy
 *
 * @example
 * ```tsx
 * <Tree>
 *   <TreeItem id="root" textValue="Root">
 *     <TreeItemContent>
 *       <TreeItemLabel>Root Node</TreeItemLabel>
 *     </TreeItemContent>
 *     <TreeItem id="child" textValue="Child">
 *       <TreeItemContent>
 *         <TreeItemLabel>Child Node</TreeItemLabel>
 *       </TreeItemContent>
 *     </TreeItem>
 *   </TreeItem>
 * </Tree>
 * ```
 *
 * @param props - {@link TreeItemProps}
 * @param props.className - CSS class for the tree item.
 * @param props.id - Unique identifier for the tree item.
 * @returns The rendered TreeItem component.
 */
export function TreeItem({
  className,
  id,
  ...rest
}: TreeItemProps): ReactElement {
  const { visibilityComputedKeys, visibleKeys, isStatic } =
    useContext(TreeContext);
  const { ancestors } = useContext(TreeItemContext);
  const isViewable =
    visibilityComputedKeys?.has(id) ||
    (isStatic && ancestors.every((key) => visibleKeys?.has(key)));
  const isVisible = visibleKeys?.has(id);

  const contextValue = useMemo(
    () => ({
      isVisible,
      isViewable,
      ancestors: [...ancestors, id],
    }),
    [isVisible, isViewable, ancestors, id],
  );

  return (
    <TreeItemContext.Provider value={contextValue}>
      <AriaTreeItem
        {...rest}
        id={id}
        className={composeRenderProps(className, (className) =>
          clsx('group/tree-item', styles.item, className),
        )}
        data-viewable={isViewable || null}
        data-visible={isVisible || null}
      />
    </TreeItemContext.Provider>
  );
}
