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

/** Namespace prefix for ViewStack events. */
export const ViewStackEventNamespace = 'ViewStack';

/** Event type constants for ViewStack navigation actions. */
export const ViewStackEventTypes: {
  readonly back: 'ViewStack:back';
  readonly clear: 'ViewStack:clear';
  readonly reset: 'ViewStack:reset';
  readonly push: 'ViewStack:push';
} = {
  back: `${ViewStackEventNamespace}:back`,
  clear: `${ViewStackEventNamespace}:clear`,
  reset: `${ViewStackEventNamespace}:reset`,
  push: `${ViewStackEventNamespace}:push`,
} as const;
