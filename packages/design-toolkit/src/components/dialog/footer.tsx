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
import { type ComponentProps, type ReactElement, useContext } from 'react';
import { OverlayTriggerStateContext } from 'react-aria-components/Dialog';
import { isSlottedContextValue } from '../../lib/utils';
import { ButtonContext } from '../button/context';
import { DialogContext } from './context';
import styles from './styles.module.css';

/**
 * DialogFooter - Container for dialog action buttons.
 *
 * Automatically sizes child Button components based on the dialog size
 * and wires up default close behavior on button press.
 *
 * @param props - The dialog footer props.
 * @param props.children - Action buttons to display in the footer.
 * @param props.className - Additional CSS class name.
 * @returns The dialog footer component.
 *
 * @example
 * ```tsx
 * <Dialog>
 *   <DialogTitle>Confirm</DialogTitle>
 *   <DialogContent>Are you sure?</DialogContent>
 *   <DialogFooter>
 *     <Button variant="flat">Cancel</Button>
 *     <Button>Confirm</Button>
 *   </DialogFooter>
 * </Dialog>
 * ```
 */
export function DialogFooter({
  children,
  className,
}: ComponentProps<'footer'>): ReactElement {
  const context = useContext(DialogContext);
  const size =
    (isSlottedContextValue(context) ? null : context?.size) ?? 'small';
  const state = useContext(OverlayTriggerStateContext);

  return (
    <footer className={clsx(styles.footer, className)}>
      <ButtonContext.Provider
        value={{
          size,
          onPress: state?.close ?? undefined,
        }}
      >
        {children}
      </ButtonContext.Provider>
    </footer>
  );
}
