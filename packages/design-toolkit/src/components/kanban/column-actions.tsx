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
import Add from '@accelint/icons/add';
import { Button } from '../button';
import { Icon } from '../icon';
import styles from './styles.module.css';
import type { ReactElement } from 'react';
import type { KanbanColContentActionProps } from './types';

/**
 * KanbanColumnActions - Action button for adding new cards
 *
 * @param props - {@link KanbanColContentActionProps}
 * @param props.className - Optional CSS class name.
 * @param props.onAddCard - Callback when add card button is pressed.
 * @returns The rendered KanbanColumnActions component.
 *
 * @example
 * ```tsx
 * <KanbanColumn column={column}>
 *   <KanbanColumnHeader>...</KanbanColumnHeader>
 *   <KanbanColumnContent column={column}>...</KanbanColumnContent>
 *   <KanbanColumnActions onAddCard={() => handleAddCard(column.id)} />
 * </KanbanColumn>
 * ```
 */
export function KanbanColumnActions({
  className,
  onAddCard,
  ...rest
}: KanbanColContentActionProps): ReactElement {
  return (
    <div {...rest} className={clsx(styles.columnHeader, className)}>
      <Button variant='flat' onPress={onAddCard} {...rest}>
        <Icon>
          <Add />
        </Icon>
        Add Card
      </Button>
    </div>
  );
}
