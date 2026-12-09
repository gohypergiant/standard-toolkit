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
import { Check, Warning } from '@accelint/icons';
import { Icon } from '../icon';
import { ProgressBar } from '../progress-bar';
import styles from './styles.module.css';
import type { ComponentType } from 'react';
import type { SaveIndicatorProps, Status } from './types';

/**
 * SaveIndicator - A component for displaying save status information
 *
 * Provides accessible save indicator functionality with customizable appearance and behavior.
 * Ideal for indicating the completion status of a save operation.
 *
 * @example
 * // Basic SaveIndicator
 * <SaveIndicator
 *    status='pending'
 *   />
 *
 * @param props - {@link SaveIndicatorProps}
 * @param props.children - Content to render inside the progress bar.
 * @param props.classNames - CSS class names for progress bar elements.
 * @param props.status - The status for the save indicator. Can be "pending", "error", or "success".
 * @returns The rendered SaveIndicator component.
 */

function SavingView() {
  return (
    <span className={styles.saveIndicator}>
      <ProgressBar
        variant='circular'
        classNames={{ circular: 'h-24' }}
        isIndeterminate
      />
      <span className='fg-primary-muted'>Saving...</span>
    </span>
  );
}

function FailedView() {
  return (
    <span className={`${styles.saveIndicator} fg-critical-bold`}>
      <Icon size='small'>
        <Warning />
      </Icon>
      Failed
    </span>
  );
}

function SavedView() {
  return (
    <span
      className={`${styles.saveIndicator} fg-normal-bold ${styles.savedFade}`}
    >
      <Icon size='small'>
        <Check />
      </Icon>
      Saved
    </span>
  );
}

const STATE_VIEWS: Partial<Record<Status, ComponentType>> = {
  pending: SavingView,
  error: FailedView,
  success: SavedView,
};

/**
 * Per-row auto-save indicator displaying transient mutation status
 * ("Saving...", "Saved", "Failed"). The transient "Saved" tick is a
 * one-shot CSS animation (hold, then fade to transparent and stay there),
 * so React never has to schedule its disappearance. The faded element
 * stays in the layout (transparent, width intact) — render trailing row
 * content BEFORE this component or it strands past the invisible text.
 */
export function SaveIndicator({ status }: Readonly<SaveIndicatorProps>) {
  const View = status && STATE_VIEWS[status];

  if (!View) {
    return null;
  }

  return (
    <output aria-live='polite' className={styles.saveIndicator}>
      <View />
    </output>
  );
}
