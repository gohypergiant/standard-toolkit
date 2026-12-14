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
import ChevronLeft from '@accelint/icons/chevron-left';
import { type ReactElement, useContext } from 'react';
import { Button } from '../button';
import { Icon } from '../icon';
import { ViewStackContext } from '../view-stack/context';
import { DrawerTrigger } from './trigger';

/**
 * DrawerBack - Back navigation button for nested drawer views.
 *
 * Only renders when the view stack has more than one view.
 * Triggers a 'back' action to pop the current view from the stack.
 *
 * @returns The rendered DrawerBack button, or null if at root view.
 *
 * @example
 * ```tsx
 * <DrawerView id={nestedViewId}>
 *   <DrawerHeader>
 *     <DrawerBack />
 *     <DrawerHeaderTitle>Nested View</DrawerHeaderTitle>
 *   </DrawerHeader>
 * </DrawerView>
 * ```
 */
export function DrawerBack(): ReactElement | null {
  const { stack } = useContext(ViewStackContext);

  return stack.length > 1 ? (
    <DrawerTrigger for='back'>
      <Button variant='icon'>
        <Icon>
          <ChevronLeft />
        </Icon>
      </Button>
    </DrawerTrigger>
  ) : null;
}
