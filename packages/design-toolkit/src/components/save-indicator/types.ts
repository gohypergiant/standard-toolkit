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

export type Status = 'idle' | 'pending' | 'error' | 'success';

export type SaveIndicatorProps = {
  /** status to indicate which status message to show: Saving, Saved, Failed */
  status: Status;
  /** message to show when the component is in a success state */
  successMessage?: string;
  /** message to show when the component is in a error state */
  errorMessage?: string;
  /** message to show when the component is in a pending state */
  pendingMessage?: string;
  /** should the component display status messages */
  isIconOnly?: boolean;
  /** Custom CSS overrides */
  classNames?: {
    /** Custom CSS that applies to the base component */
    container: string;
    /** Custom CSS that applies to the icon component */
    icon: string;
    /** Custom CSS that applies to the label */
    label: string;
  };
};
