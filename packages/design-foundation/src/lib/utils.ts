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

import { clsx as classNames } from 'clsx';

/**
 * We reexport this utility from the package of the same name to serve as the goto
 * usage point for consumers. This helps to guarantee a standard interface and approach
 * while providing an entrypoint if we ever need to customize the internal behavior
 */
export const clsx: typeof classNames = classNames;
