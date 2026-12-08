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
import { ProgressBar as AriaProgressBar } from 'react-aria-components/ProgressBar';
import { Label } from '../label';
import styles from './styles.module.css';
import type { ProgressBarProps } from './types';

/**
 * ProgressBar - A component for displaying progress information
 *
 * Provides accessible progress bar functionality with customizable appearance and behavior.
 * Ideal for indicating the completion status of an operation or the amount of work completed.
 *
 * @example
 * // Basic ProgressBar
 * <ProgressBar
 *    label='Loading...'
 *    value={50}
 *   />
 *
 * @param props - {@link ProgressBarProps}
 * @param props.children - Content to render inside the progress bar.
 * @param props.classNames - CSS class names for progress bar elements.
 * @param props.label - The label for the progress bar.
 * @param props.includeLabel - Whether to include the label in the progress bar. Defaults to true.
 * @param props.includePercentage - Whether to include the percentage in the progress bar. Defaults to true.
 * @param props.color - The color of the progress bar. Defaults to accent.
 * @param props.thickness - the thickness of the progress bar, can be a number (pixels) or a string (percentage, em, rem, etc.)
 * @param props.variant - The variant of the progress bar. Defaults to linear.
 * @returns The rendered ProgressBar component.
 */

export function ProgressBar({
  classNames,
  label,
  includeLabel = true,
  includePercentage = true,
  color = 'accent',
  thickness = '100%',
  variant = 'linear',
  ...rest
}: ProgressBarProps) {
  return (
    <AriaProgressBar
      {...rest}
      className={clsx(styles.progressBar, classNames?.progressBar)}
    >
      {({ percentage, valueText, isIndeterminate }) => (
        <>
          <div className='fg-disabled flex justify-between gap-s'>
            {includeLabel && (
              <Label
                isRequired
                className={clsx(styles.label, classNames?.label)}
              >
                {label}
              </Label>
            )}
            {includePercentage && <span className='text-sm'>{valueText}</span>}
          </div>
          <div className='relative h-xs max-w-full overflow-hidden rounded-full bg-surface-muted'>
            <div
              data-color={color}
              className={clsx(
                styles.progressBarFill,
                // TODO: needs tailwindcss-animate: left-full animate-in duration-1000 slide-in-from-left-[20rem] repeat-infinite ease-out
                isIndeterminate && 'animate-pulse opacity-10',
              )}
              style={{ width: `${isIndeterminate ? 100 : percentage}%` }}
            />
          </div>
        </>
      )}
    </AriaProgressBar>
  );
}
