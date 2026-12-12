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

import { getSafeEnumValues, type SafeEnum } from '@accelint/core';
import type { DensityVariant } from '@/lib/types';

/** Sort direction options for table columns. */
export const SortDirection: Readonly<{
  readonly ASC: 'asc';
  readonly DESC: 'desc';
}> = Object.freeze({
  ASC: 'asc',
  DESC: 'desc',
} as const);

/** Special header column action types. */
export const HeaderColumnAction: Readonly<{
  readonly NUMERAL: 'numeral';
  readonly KEBAB: 'kebab';
  readonly SELECTION: 'selection';
}> = Object.freeze({
  NUMERAL: 'numeral',
  KEBAB: 'kebab',
  SELECTION: 'selection',
} as const);

/** Type representing a valid sort direction value. */
export type SortDirectionState = SafeEnum<typeof SortDirection>;

/** Array of valid sort direction values. */
export const sortDirectionValues: ReturnType<
  typeof getSafeEnumValues<typeof SortDirection>
> = getSafeEnumValues(SortDirection);

/** Type representing a valid header column action key. */
export type HeaderColumnActionKey = SafeEnum<typeof HeaderColumnAction>;

/** Array of valid header column action values. */
export const headerColumnActionValues: ReturnType<
  typeof getSafeEnumValues<typeof HeaderColumnAction>
> = getSafeEnumValues(HeaderColumnAction);

/**
 * Default density for the Table (`'cozy'`, 12px cell padding). Shared by the
 * root `variant` prop default and the default `TableContext` value so the two
 * can never diverge.
 */
export const DEFAULT_TABLE_VARIANT: DensityVariant = 'cozy';
