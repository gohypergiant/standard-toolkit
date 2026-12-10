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

/**
 * ProgressBar - A component for displaying progress information
 *
 * Provides accessible progress bar functionality with customizable appearance and behavior.
 * Ideal for indicating the completion status of an operation or the amount of work completed.
 *
 * @example
 * // Basic ProgressBar
 *  <ProgressBar
 *    label='Loading...'
 *    value={50}
 *   />
 *
 * @param props - {@link ProgressBarProps}
 * @param props.classNames - CSS class names for progress bar elements.
 * @param props.label - The label for the progress bar.
 * @param props.includeLabel - Whether to include the label in the progress bar. Defaults to true.
 * @param props.includePercentage - Whether to include the percentage in the progress bar. Defaults to true.
 * @param props.color - The color of the progress bar. Defaults to accent.
 * @param props.variant - The variant of the progress bar. Defaults to linear.
 * @param props.format - The format of the value of the progress bar. Defaults to percent.
 * @param props.unit - The unit tracked by the progress bar. i.e, inch, ft, etc. Necessary when format is unit.
 * @param props.disableAnimations - Whether to disable animations. Defaults to false. Ignored when isIndeterminate is true.
 * @returns The rendered ProgressBar component.
 */

import 'client-only';
import { clsx } from '@accelint/design-foundation/lib/utils';
import {
  ProgressBar as AriaProgressBar,
  type ProgressBarRenderProps,
} from 'react-aria-components/ProgressBar';
import styles from './styles.module.css';
import type { CircularProps, LinearProps, ProgressBarProps } from './types';

// SVG strokes are centered, so subtract half the stroke width from the radius to create an inner stroke.
const STROKE_WIDTH = 4;
const RADIUS = `calc(50% - ${STROKE_WIDTH / 2}px)`;

function LinearProgressBar({
  classNames,
  color,
  label,
  includeLabel,
  includeValueLabel,
  isIndeterminate,
  percentage,
  valueText,
  disableAnimations,
}: LinearProps) {
  return (
    <div className={clsx(styles.linear, classNames?.linear)}>
      <div className='flex justify-between gap-s'>
        {includeLabel && (
          <p className={clsx(styles.label, classNames?.label)}>{label}</p>
        )}
        {includeValueLabel && (
          <span className={clsx(styles.valueLabel, classNames?.valueLabel)}>
            {valueText}
          </span>
        )}
      </div>
      <div className={styles.linearFillContainer}>
        <div
          data-color={color}
          data-testid='progress-fill'
          className={clsx(
            styles.progressBarFill,
            !disableAnimations && styles.fill,
            isIndeterminate && styles.indeterminate,
          )}
          style={{
            width: `${isIndeterminate ? 100 : percentage}%`,
          }}
        />
      </div>
    </div>
  );
}

function CircularProgressBar({
  classNames,
  color,
  isIndeterminate,
  percentage,
}: CircularProps) {
  return (
    <svg
      fill='none'
      width='100%'
      height='100%'
      viewBox='0 0 32 32'
      className={classNames?.circular}
      aria-hidden={true}
    >
      <circle
        cx='50%'
        cy='50%'
        r={RADIUS}
        className={styles.circularProgressBar}
        strokeWidth={STROKE_WIDTH}
      />
      <circle
        cx='50%'
        cy='50%'
        r={RADIUS}
        data-color={color}
        className={styles.circularProgressBarFill}
        strokeWidth={STROKE_WIDTH}
        // Normalize the path length to 100 so we can easily set stroke-dashoffset to a percentage.
        pathLength='100'
        // Add extra gap between dashes so 0% works in Chrome.
        strokeDasharray='100 200'
        strokeDashoffset={
          100 - (isIndeterminate || percentage == null ? 25 : percentage)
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
  );
}

export function ProgressBar({
  classNames,
  label = 'Loading...',
  includeLabel = false,
  includeValueLabel = false,
  color = 'accent',
  variant = 'linear',
  format = 'percent',
  disableAnimations = false,
  unit,
  ...rest
}: ProgressBarProps) {
  return (
    <AriaProgressBar
      className={clsx(styles.progressBar, classNames?.progressBar)}
      aria-labelledby={label}
      name='progress-bar'
      data-color={color}
      formatOptions={{
        style: format,
        ...(format === 'unit' && { unit }),
        ...(format === 'currency' && { currency: 'USD' }),
      }}
      {...rest}
    >
      {({ percentage, valueText, isIndeterminate }: ProgressBarRenderProps) => (
        <>
          {variant === 'linear' ? (
            <LinearProgressBar
              classNames={classNames}
              color={color}
              isIndeterminate={isIndeterminate}
              percentage={percentage}
              valueText={valueText}
              label={label}
              includeLabel={includeLabel}
              includeValueLabel={includeValueLabel}
              variant={variant}
              disableAnimations={disableAnimations}
            />
          ) : (
            <CircularProgressBar
              classNames={classNames}
              color={color}
              isIndeterminate={isIndeterminate}
              percentage={percentage}
              variant={variant}
              value={percentage}
            />
          )}
        </>
      )}
    </AriaProgressBar>
  );
}
