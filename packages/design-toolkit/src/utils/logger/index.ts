// __private-exports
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

import { bootstrap } from '@accelint/logger/default/bootstrap';
import type { LogLevel } from '@accelint/logger';

// NOTE: we don't want to use the singleton variant getLogger to
// allow for an independent logging setup that can be controlled
// explicitly by the consumer. Treat this how you would enable
// logging with any third party dependency.
const logger: ReturnType<typeof bootstrap> = bootstrap({
  enabled: true,
  prefix: '[Design Toolkit]',
  level: 'error',
  pretty: true,
});

/**
 * Creates a child of the design-toolkit logger scoped to one component or
 * module, so its messages carry an extra prefix after `[Design Toolkit]`.
 * The base logger is independent of the `@accelint/logger` singleton, and its
 * shared transport only prints `'error'` and above. Every child inherits that
 * transport, so `level` can only make a child quieter: `'fatal'` hides errors,
 * while a lower level such as `'debug'` or `'warn'` still prints errors only.
 *
 * @param prefix - Label appended to the base prefix, e.g. `'[Video]'`.
 * @param level - Optional minimum log level for this child. Only levels above
 *   `'error'` (i.e. `'fatal'`) change what is printed.
 * @returns A prefixed child logger.
 *
 * @example
 * ```ts
 * const logger = createLoggerDomain('[Video]');
 *
 * logger.error('Failed to load media source');
 * ```
 */
export function createLoggerDomain(
  prefix: string,
  level?: LogLevel,
): typeof logger {
  const child = logger.withPrefix(prefix);

  if (level) {
    child.setLevel(level);
  }

  return child;
}
