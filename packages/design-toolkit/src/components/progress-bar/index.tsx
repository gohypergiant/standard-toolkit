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
import {
  ProgressBar as AriaProgressBar,
  type ProgressBarProps as BaseProgressBarProps,
} from 'react-aria-components/ProgressBar';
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
 * @param props.variant - The variant of the progress bar. Defaults to linear.
 * @returns The rendered ProgressBar component.
 */

export function ProgressBar({
  classNames,
  label = 'Loading...',
  includeLabel = false,
  includePercentage = false,
  color = 'accent',
  variant = 'linear',
  ...rest
}: ProgressBarProps) {
  // SVG strokes are centered, so subtract half the stroke width from the radius to create an inner stroke.
  const strokeWidth = 4;
  const radius = `calc(50% - ${strokeWidth / 2}px)`;

  return (
    <AriaProgressBar
      {...rest}
      className={clsx(styles.progressBar, classNames?.progressBar)}
    >
      {({ percentage, valueText, isIndeterminate }: BaseProgressBarProps) => (
        <>
          {variant === 'linear' ? (
            <div className='w-200 max-w-full'>
              <div className='fg-disabled flex justify-between gap-s'>
                {includeLabel && (
                  <Label
                    isRequired
                    className={clsx(styles.label, classNames?.label)}
                  >
                    {label}
                  </Label>
                )}
                {includePercentage && (
                  <span className='text-sm'>{valueText}</span>
                )}
              </div>
              <div className='relative h-xs max-w-full overflow-hidden rounded-full bg-surface-muted'>
                <div
                  data-color={color}
                  className={clsx(
                    styles.progressBarFill,
                    isIndeterminate && styles.indeterminate,
                  )}
                  style={{
                    width: `${isIndeterminate ? 100 : percentage}%`,
                  }}
                />
              </div>
            </div>
          ) : (
            <svg
              fill='none'
              width='100%'
              height='100%'
              viewBox='0 0 32 32'
              className={classNames?.svg}
            >
              <title>{`Loading at ${valueText}`}</title>
              <circle
                cx='50%'
                cy='50%'
                r={radius}
                className={clsx(styles.circularProgressBar)}
                strokeWidth={strokeWidth}
              />
              <circle
                cx='50%'
                cy='50%'
                r={radius}
                data-color={color}
                className={clsx(styles.circularProgressBarFill)}
                strokeWidth={strokeWidth}
                // Normalize the path length to 100 so we can easily set stroke-dashoffset to a percentage.
                pathLength='100'
                // Add extra gap between dashes so 0% works in Chrome.
                strokeDasharray='100 200'
                strokeDashoffset={
                  100 -
                  (isIndeterminate || percentage == null ? 25 : percentage)
                }
                strokeLinecap='round'
                style={{
                  rotate: '-90deg',
                  transformOrigin: 'center center',
                }}
              >
                {isIndeterminate && (
                  <animateTransform
                    attributeName='transform'
                    type='rotate'
                    dur='0.75s'
                    values='0;360'
                    repeatCount='indefinite'
                  />
                )}
              </circle>
            </svg>
          )}
        </>
      )}
    </AriaProgressBar>
  );
}
