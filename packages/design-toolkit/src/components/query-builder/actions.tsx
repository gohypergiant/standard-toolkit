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

import Delete from '@accelint/icons/delete';
import Duplicate from '@accelint/icons/duplicate';
import LockFill from '@accelint/icons/lock-fill';
import { Button } from '../button';
import { Icon } from '../icon';
import type { ReactElement } from 'react';
import type { ActionProps } from 'react-querybuilder';

/**
 * Delete button for removing rules or groups
 *
 * @example
 * ```tsx
 * <RemoveRuleAction handleOnClick={() => console.log('remove')} />
 * ```
 *
 * @param props - ActionProps from react-querybuilder.
 * @returns The rendered RemoveRuleAction button.
 */
export function RemoveRuleAction({
  handleOnClick,
  className,
  ...rest
}: ActionProps): ReactElement {
  return (
    <Button
      size='small'
      variant='icon'
      onPress={() => handleOnClick()}
      className={className}
      {...rest}
    >
      <Icon>
        <Delete />
      </Icon>
    </Button>
  );
}

/**
 * Lock/unlock toggle button for rules or groups
 *
 * @example
 * ```tsx
 * <LockAction handleOnClick={() => console.log('lock toggled')} />
 * ```
 *
 * @param props - ActionProps from react-querybuilder.
 * @returns The rendered LockAction button.
 */
export function LockAction({
  handleOnClick,
  className,
  ...rest
}: ActionProps): ReactElement {
  return (
    <Button
      size='small'
      variant='icon'
      onPress={() => handleOnClick()}
      className={className}
      {...rest}
    >
      <Icon>
        <LockFill />
      </Icon>
    </Button>
  );
}

/**
 * Duplicate button for cloning rules or groups
 *
 * @example
 * ```tsx
 * <CloneAction handleOnClick={() => console.log('clone')} />
 * ```
 *
 * @param props - ActionProps from react-querybuilder.
 * @returns The rendered CloneAction button.
 */
export function CloneAction({
  handleOnClick,
  className,
  ...rest
}: ActionProps): ReactElement {
  return (
    <Button
      size='small'
      variant='icon'
      onPress={() => handleOnClick()}
      className={className}
      {...rest}
    >
      <Icon>
        <Duplicate />
      </Icon>
    </Button>
  );
}
