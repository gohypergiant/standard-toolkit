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

import type { ProgressBarProps as BaseProps } from 'react-aria-components/ProgressBar';

export type ProgressBarProps = Omit<BaseProps, 'children' | 'className'> & {
  /** CSS class names for progress bar elements. */
  classNames?: {
    /** Class name for the progress bar container. */
    progressBar?: string;
    /** Class name for the progress bar label. */
    label?: string;
    /** Class name for the progress bar percentage text. */
    percentage?: string;
    /** Class name for the base circular component. */
    circular?: string;
    /** Class name for the base linear component */
    linear?: string;
  };
  /** The label for the progress bar. */
  label?: string;
  /** Whether to include the label in the progress bar. Defaults to true. */
  includeLabel?: boolean;
  /** Whether to include the percentage in the progress bar. Defaults to true. */
  includePercentage?: boolean;
  /** The color of the progress bar. Defaults to accent. */
  color?: 'accent' | 'critical' | 'serious' | 'advisory' | 'info';
  /** The variant of the progress bar. Defaults to linear. */
  variant?: 'linear' | 'circular';
};
