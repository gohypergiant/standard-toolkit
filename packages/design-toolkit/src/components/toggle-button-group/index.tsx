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
import { ToggleButton as BaseToggleButton } from 'react-aria-components/ToggleButton';
import { ToggleButtonGroup as BaseToggleButtonGroup } from 'react-aria-components/ToggleButtonGroup';
import { Icon } from '../icon';
import styles from './styles.module.css';
import type { ReactElement } from 'react';
import type { ToggleButtonGroupProps } from './types';

/**
 * ToggleButtonGroup - A component for displaying save status information
 *
 * Provides accessible save indicator functionality with customizable appearance and behavior.
 * Ideal for indicating the completion status of a save operation.
 *
 * @example
 * // Basic ToggleButtonGroup
 * <ToggleButtonGroup status='pending' />
 *
 * @param props - {@link ToggleButtonGroupProps}
 * @param props.options - The options for the toggle button group, each with a value and label.
 * @param props.size - The size of the toggle button group. Can be "xsmall", "small", "medium", or "large".
 * @param props.orientation - The orientation of the toggle button group. Can be "horizontal" or "vertical".
 * @param props.selectionMode - The selection mode of the toggle button group. Can be "single" or "multiple".
 * @param props.onSelectionChange - Callback function invoked when the selection changes.
 * @param props.isIconOnly - Whether to display only the icon without the label.
 * @param props.classNames - CSS class names for toggle button group elements.
 * @returns The rendered ToggleButtonGroup component.
 */

export function ToggleButtonGroup({
  ref,
  options,
  size = 'medium',
  classNames,
  onSelectionChange,
  orientation = 'horizontal',
  selectionMode = 'single',
  isIconOnly = false,
  ...rest
}: Readonly<ToggleButtonGroupProps>): ReactElement {
  return (
    <BaseToggleButtonGroup
      ref={ref}
      aria-label='button-group'
      data-orientation={orientation}
      data-size={size}
      orientation={orientation}
      className={clsx(styles.container, classNames?.container)}
      onSelectionChange={onSelectionChange}
      selectionMode={selectionMode}
      {...rest}
    >
      {options.map(({ value, label, icon, disabled }) => (
        <BaseToggleButton
          id={value}
          isDisabled={disabled}
          key={value}
          aria-label={label}
          data-size={size}
          className={clsx(styles.button, classNames?.button)}
        >
          {!isIconOnly &&
            (icon ? (
              <span className='flex gap-xs'>
                <Icon
                  size={size}
                  className={clsx(styles.icon, classNames?.icon)}
                >
                  {icon}
                </Icon>
                {label}
              </span>
            ) : (
              label
            ))}
          {isIconOnly && icon && <Icon size={size}>{icon}</Icon>}
        </BaseToggleButton>
      ))}
    </BaseToggleButtonGroup>
  );
}
