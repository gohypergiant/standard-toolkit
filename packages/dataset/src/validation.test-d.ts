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
import { expectTypeOf, test } from 'vitest';
import type { z } from 'zod';
import type { AnyDataset, LayerDatasetField } from './types/datasets';
import type { anyDatasetSchema, validateDatasetConfig } from './validation';

type SchemaOut = z.output<typeof anyDatasetSchema>;

test('schema field output equals LayerDatasetField', () => {
  expectTypeOf<
    z.output<typeof anyDatasetSchema>['fields'][number]
  >().toEqualTypeOf<LayerDatasetField>();
});

test('schema output and AnyDataset are mutually assignable', () => {
  expectTypeOf<SchemaOut>().toExtend<AnyDataset>();
  expectTypeOf<AnyDataset>().toExtend<SchemaOut>();
});

test('validateDatasetConfig result is assignable to AnyDataset', () => {
  const raw: unknown = {};
  const validate: typeof validateDatasetConfig = (() => {
    throw new Error('type-only');
  }) as typeof validateDatasetConfig;
  const typed: AnyDataset = validate(raw);

  expectTypeOf(typed).toExtend<AnyDataset>();
});
