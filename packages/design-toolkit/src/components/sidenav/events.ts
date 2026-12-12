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

/** Namespace for sidenav bus events. */
export const SidenavEventNamespace = 'Sidenav';

/** Event types for sidenav toggle, open, and close actions. */
export const SidenavEventTypes: {
  readonly toggle: 'Sidenav:toggle';
  readonly open: 'Sidenav:open';
  readonly close: 'Sidenav:close';
} = {
  toggle: `${SidenavEventNamespace}:toggle`,
  open: `${SidenavEventNamespace}:open`,
  close: `${SidenavEventNamespace}:close`,
} as const;
