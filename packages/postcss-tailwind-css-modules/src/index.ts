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

import parser, { type ClassName, type Root } from 'postcss-selector-parser';
import type { Plugin, Rule } from 'postcss';

const PROCESSED = Symbol('global-class-processed');

/**
 * Extended Rule interface with processed tracking.
 *
 * Adds a symbol-based property to track whether a rule has already been
 * processed by the plugin to prevent duplicate transformations.
 */
interface ProcessedRule extends Rule {
  [PROCESSED]?: boolean;
}

/**
 * PostCSS plugin that wraps Tailwind CSS `group/` and `peer/` classes in `:global()` pseudo-class.
 *
 * This plugin solves issues with Tailwind's parent state utilities (like `group/` and `peer/`)
 * when used with CSS Modules. Without this plugin, CSS Modules hashes these classes,
 * breaking Tailwind's parent state functionality.
 *
 * The plugin only processes files ending in `.module.css` and ensures each rule is
 * transformed only once using a symbol-based marker.
 *
 * @returns A PostCSS plugin instance configured to transform group and peer classes.
 *
 * @example
 * ```typescript
 * // postcss.config.js
 * export default {
 *   plugins: {
 *     '@tailwindcss/postcss': {},
 *     '@accelint/postcss-tailwind-css-modules': {},
 *   },
 * };
 * ```
 *
 * @example
 * ```typescript
 * // Transformation examples
 * // Input:  .group/sidebar { }
 * // Output: :global(.group/sidebar) { }
 * //
 * // Input:  .peer/checked { }
 * // Output: :global(.peer/checked) { }
 * ```
 */
const tailwindCssModulesPlugin: {
  (): Plugin;
  postcss: boolean;
} = (): Plugin => {
  const transform = parser((selectors: Root) => {
    selectors.walkClasses((currentClassNode: ClassName) => {
      if (
        !(
          currentClassNode.value.startsWith('group/') ||
          currentClassNode.value.startsWith('peer/')
        )
      ) {
        return;
      }

      const globalWrapped = parser
        .pseudo({
          value: ':global',
        })
        .append(
          parser.selector({ value: '' }).append(currentClassNode.clone()),
        );
      currentClassNode.replaceWith(globalWrapped);
    });
  });

  return {
    postcssPlugin: '@accelint/postcss-tailwind-css-modules',

    Rule(rule: ProcessedRule) {
      const filePath = rule.root().source?.input.file;
      if (
        // do not apply this transformation if file is not a css module
        !filePath?.endsWith('.module.css') ||
        // ensure we don't wrap in :global() more than once
        rule[PROCESSED]
      ) {
        return;
      }

      rule.selector = transform.processSync(rule.selector);
      rule[PROCESSED] = true;
    },
  };
};

tailwindCssModulesPlugin.postcss = true;

export default tailwindCssModulesPlugin;
