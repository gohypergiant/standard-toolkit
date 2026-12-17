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
import Check from '@accelint/icons/check';
import Warning from '@accelint/icons/warning';
import { Icon } from '../icon';
import { ProgressBar } from '../progress-bar';
import styles from './styles.module.css';
import type { ReactElement } from 'react';
import type { SaveIndicatorProps, Status } from './types';

/**
 * SaveIndicator - A component for displaying save status information
 *
 * Provides accessible save indicator functionality with customizable appearance and behavior.
 * Ideal for indicating the completion status of a save operation.
 *
 * @example
 * // Basic SaveIndicator
 * <SaveIndicator status='pending' />
 *
 * @param props - {@link SaveIndicatorProps}
 * @param props.status - The status for the save indicator. Can be "pending", "error", or "success".
 * @param props.successMessage - Custom message to show when the component is in a success state.
 * @param props.errorMessage - Custom message to show when the component is in an error state.
 * @param props.pendingMessage - Custom message to show when the component is in a pending state.
 * @param props.isIconOnly - Whether to display only the icon without the message.
 * @param props.classNames - CSS class names for progress bar elements.
 * @returns The rendered SaveIndicator component.
 */

const getIcon = (status: Status, pendingMessage: string) => {
  switch (status) {
    case 'success':
      return <Check title='success' />;
    case 'error':
      return <Warning title='error' />;
    default:
      return (
        <ProgressBar
          variant='circular'
          isIndeterminate
          label={pendingMessage}
        />
      );
  }
};

const getMessage = (
  status: Status,
  overrides: Record<Status, string | undefined>,
) => {
  if (overrides[status] != null) {
    return overrides[status];
  }

  switch (status) {
    case 'success':
      return 'Saved';
    case 'error':
      return 'Error';
    default:
      return 'Saving...';
  }
};

/**
 * Per-row auto-save indicator displaying transient mutation status
 * ("Saving...", "Saved", "Failed"). The transient "Saved" tick is a
 * one-shot CSS animation (hold, then fade to transparent and stay there),
 * so React never has to schedule its disappearance. The faded element
 * stays in the layout (transparent, width intact) — render trailing row
 * content BEFORE this component or it strands past the invisible text.
 */
export function SaveIndicator({
  status,
  successMessage = 'Saved',
  errorMessage = 'Error',
  pendingMessage = 'Saving...',
  classNames,
  isIconOnly = false,
}: Readonly<SaveIndicatorProps>): ReactElement | null {
  if (status === 'idle') {
    return null;
  }

  const defaultMessages = {
    success: successMessage,
    pending: pendingMessage,
    error: errorMessage,
    idle: undefined,
  };
  const StatusIcon = getIcon(status, pendingMessage);
  const message = getMessage(status, defaultMessages);

  return (
    <output
      aria-live='polite'
      className={clsx(
        styles.saveIndicator,
        classNames?.container,
        status === 'success' && styles.fade,
      )}
    >
      <Icon
        size='small'
        className={clsx(
          styles.icon,
          classNames?.icon,
          status === 'error' && styles.error,
          status === 'success' && styles.success,
        )}
      >
        {StatusIcon}
      </Icon>
      <p className={clsx(styles.label, classNames?.label)}>
        {!isIconOnly && message}
      </p>
    </output>
  );
}
