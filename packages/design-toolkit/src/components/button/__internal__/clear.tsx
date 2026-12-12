// __private-exports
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
import CancelFill from '@accelint/icons/cancel-fill';
import {
  type ButtonProps as AriaButtonProps,
  Button,
} from 'react-aria-components/Button';
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import { Icon } from '../../icon';
import styles from './styles.module.css';
import type { ReactElement } from 'react';

/**
 * ClearButton - Internal-only button for clearing input values
 *
 * A lightweight button component used internally by input
 * components to provide clear functionality. This component is not exported
 * from the design-toolkit package and should not be used directly by consumers.
 *
 * @internal
 */
export type ClearButtonProps = Readonly<
  Omit<AriaButtonProps, 'children' | 'size' | 'variant'>
>;

/**
 * Renders a small cancel icon button that input components place inside
 * their field to clear the current value. It is excluded from the tab order
 * and opts out of parent slot context (`slot={null}`), so the parent input
 * must supply `onPress` to perform the clear.
 *
 * @internal
 * @param props - React Aria button props, minus `children`, `size`, and `variant`.
 * @returns The clear button.
 *
 * @example
 * ```tsx
 * {isClearable && <ClearButton isDisabled={isDisabled} onPress={handleClear} />}
 * ```
 */
export function ClearButton({
  className,
  ...rest
}: ClearButtonProps): ReactElement {
  return (
    <Button
      {...rest}
      slot={null}
      excludeFromTabOrder
      className={composeRenderProps(className, (className) =>
        clsx(styles.clearButton, className),
      )}
    >
      <Icon size='small'>
        <CancelFill />
      </Icon>
    </Button>
  );
}
