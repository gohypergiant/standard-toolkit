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

import { generatedNotice } from './index';

/** Options for assembling the text of a generated output file. */
export type RenderOptions = {
  /** Replaces the whole top-of-file text. Default is the generated notice */
  banner?: string;
  /** Emit a `'use client';` directive first */
  client?: boolean;
  /** Lines of code placed after the banner, joined with newlines */
  statements: string[];
};

/** The React client directive. Its trailing newline leaves a blank line before the banner. */
const CLIENT_DIRECTIVE = `'use client';\n`;

/**
 * Assembles the text of the output file, before formatting.
 *
 * @param options - Render options.
 * @param options.banner - Replaces the generated notice at the top of the file.
 * @param options.client - Whether to emit a `'use client';` directive first.
 * @param options.statements - Lines of code placed after the banner.
 * @returns The unformatted file text: optional directive, banner, then statements, newline-joined.
 *
 * @example
 * ```typescript
 * const text = render({
 *   client: true,
 *   statements: ["export * from './button';"],
 * });
 * // 'use client';
 * //
 * // <generated notice>
 * // export * from './button';
 * ```
 */
export function render(options: RenderOptions): string {
  const { banner = generatedNotice, client = false, statements } = options;

  return (client ? [CLIENT_DIRECTIVE] : [])
    .concat([banner, ...statements])
    .join('\n');
}
