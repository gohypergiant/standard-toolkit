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

/**
 * Global test setup that replaces `@loglayer/transport-simple-pretty-terminal`
 * with a lightweight no-op transport. The real module pulls in a large
 * dependency tree (chalk, terminal rendering, etc.) that is slow to import and
 * irrelevant to almost every test.
 *
 * The module's real path is resolved by the plugin in `no-dom.js` from the
 * consuming project (directly, or through `@accelint/logger`), because this
 * package does not depend on it and a bare specifier would not resolve here.
 *
 * Tests that need the real implementation can opt out:
 *
 * @example
 * ```ts
 * vi.unmock('@loglayer/transport-simple-pretty-terminal');
 * ```
 *
 * Note: plain functions are used instead of `vi.fn()` because the shared config
 * enables `mockReset`, which would wipe `vi.fn()` implementations between tests.
 */

// @ts-expect-error virtual module provided by the shared vitest config plugin
import { transportPath } from 'virtual:accelint-pretty-terminal-path';
import { vi } from 'vitest';

if (transportPath) {
  vi.doMock(transportPath, () => ({
    getSimplePrettyTerminal: (config: { level?: string } = {}) => ({
      id: 'simple-pretty-terminal-mock',
      enabled: true,
      level: config.level,
      // biome-ignore lint/style/useNamingConvention: mirrors the LoggerlessTransport API
      _sendToLogger: () => undefined,
      getLoggerInstance: () => undefined,
      shipToLogger: () => [],
    }),
  }));
}
