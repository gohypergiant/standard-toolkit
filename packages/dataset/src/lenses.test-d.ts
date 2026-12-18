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

import { describe, expectTypeOf, it } from 'vitest';
import {
  datasetGeometryProperty,
  datasetIdProperty,
  metaDataGeometryProperty,
  metaDataIdProperty,
} from './lenses';
import type { AnyDataset, LayerDatasetMetadata } from './types/datasets';

declare const ds: AnyDataset;
declare const md: LayerDatasetMetadata;

type Feature = { gid: string; location: string };

describe('lens accessor types', () => {
  it('datasetGeometryProperty works without a type argument', () => {
    expectTypeOf(datasetGeometryProperty(ds)).toEqualTypeOf<string>();
  });

  it('datasetIdProperty works without a type argument', () => {
    expectTypeOf(datasetIdProperty(ds)).toEqualTypeOf<string | undefined>();
    // @ts-expect-error possibly undefined
    datasetIdProperty(ds).toUpperCase();
  });

  it('keeps keyof Feature with an explicit type argument', () => {
    expectTypeOf(datasetGeometryProperty<Feature>(ds)).toEqualTypeOf<
      'gid' | 'location'
    >();
    expectTypeOf(datasetIdProperty<Feature>(ds)).toEqualTypeOf<
      'gid' | 'location' | undefined
    >();
    // @ts-expect-error not a key of Feature
    const other: 'other' = datasetGeometryProperty<Feature>(ds);
    void other;
  });

  it('metadata accessors return string | undefined and take metadata', () => {
    expectTypeOf(metaDataIdProperty(md)).toEqualTypeOf<string | undefined>();
    expectTypeOf(metaDataGeometryProperty(md)).toEqualTypeOf<
      string | undefined
    >();
    // @ts-expect-error a dataset is not metadata
    metaDataGeometryProperty(ds);
  });
});
