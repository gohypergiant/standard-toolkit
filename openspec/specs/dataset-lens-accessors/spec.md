---
related: [core-peer-range, dataset-field-schema]
last_touched_by: fix-dataset-type-schema-gaps
last_touched_on: 2026-12-17
---

# dataset-lens-accessors Specification

## Purpose

Defines the compile-time and runtime contract of the accessors that read the
id property and geometry property names from a dataset or its metadata, so
callers can use the results without casts.

## Requirements

### Requirement: Property accessors work without a type argument
Calling the dataset-level id accessor or geometry accessor without a type argument SHALL produce a result whose type is usable as a string. The geometry result SHALL be `string`; the id result SHALL be `string | undefined`.

#### Scenario: Geometry accessor result used as text
- **GIVEN** a validated dataset whose `metadata.geometryProperty` is `'location'`
- **WHEN** a caller writes `datasetGeometryProperty(dataset).toUpperCase()` with no type argument
- **THEN** the code compiles under the package's strict settings
- **AND** the runtime result is `'LOCATION'`

#### Scenario: Id accessor result needs a guard
- **GIVEN** a validated dataset whose `metadata.idProperty` is `'station_id'`
- **WHEN** a caller writes `datasetIdProperty(dataset)?.toUpperCase()` with no type argument
- **THEN** the code compiles
- **AND** the runtime result is `'STATION_ID'`

#### Scenario: Unguarded id use is a compile error
- **GIVEN** the same dataset
- **WHEN** a caller writes `datasetIdProperty(dataset).toUpperCase()` with no type argument
- **THEN** the compiler reports the value as possibly `undefined`

### Requirement: Explicit type argument yields keys of that type
When a caller supplies a type argument `T`, the geometry accessor SHALL return `keyof T`, and the id accessor SHALL return `keyof T | undefined`.

#### Scenario: Geometry key indexes the feature type
- **GIVEN** `type Feature = { gid: string; location: string }` and a dataset with `geometryProperty: 'location'`
- **WHEN** a caller writes `datasetGeometryProperty<Feature>(dataset)`
- **THEN** the result is typed `'gid' | 'location'`
- **AND** its runtime value is `'location'`

#### Scenario: Result is not assignable to an unrelated key
- **GIVEN** the same `Feature`
- **WHEN** a caller assigns `datasetGeometryProperty<Feature>(dataset)` to a variable typed `'other'`
- **THEN** the compiler reports a type error

### Requirement: Id accessor reports an absent id as undefined
The id accessors SHALL return `undefined` when the dataset or metadata has no `idProperty`. The declared return type SHALL include `undefined`.

#### Scenario: Dataset without an id property
- **GIVEN** a valid dataset whose metadata omits `idProperty`
- **WHEN** `datasetIdProperty(dataset)` or `metaDataIdProperty(dataset.metadata)` is called
- **THEN** the result is `undefined`

### Requirement: Geometry accessor returns the configured geometry name
For a validated dataset, the geometry accessors SHALL return `metadata.geometryProperty` unchanged. Behavior for datasets that were not validated, including a missing `metadata`, SHALL stay as it is today.

#### Scenario: Validated dataset
- **GIVEN** a dataset that passed validation with `geometryProperty: 'geom'`
- **WHEN** `datasetGeometryProperty(dataset)` and `metaDataGeometryProperty(dataset.metadata)` are called
- **THEN** both return `'geom'`

#### Scenario: Dataset without metadata is not newly rejected
- **GIVEN** an unvalidated object with no `metadata`
- **WHEN** `datasetGeometryProperty(object)` or `datasetIdProperty(object)` is called
- **THEN** the call returns `undefined` and does not throw

### Requirement: Metadata-level accessors take metadata, not a dataset
`metaDataIdProperty` and `metaDataGeometryProperty` SHALL accept `LayerDatasetMetadata` and return `string | undefined`. Passing a whole dataset SHALL be a compile error.

#### Scenario: Dataset passed where metadata is expected
- **GIVEN** a value of type `AnyDataset`
- **WHEN** a caller writes `metaDataGeometryProperty(dataset)`
- **THEN** the compiler reports the argument as not assignable to `LayerDatasetMetadata`

#### Scenario: Metadata passed
- **GIVEN** a value of type `LayerDatasetMetadata` with `geometryProperty: 'geom'`
- **WHEN** a caller writes `metaDataGeometryProperty(metadata)`
- **THEN** the result is typed `string | undefined` and its runtime value is `'geom'`

## Related Specs

- [core-peer-range](../core-peer-range/spec.md) - Defines which versions of `@accelint/core` the published `@accelint/dataset`, `bus`, `hotkey-manager`, `predicates`, `design-toolkit`, and `map-toolkit` accept as a peer, how that range behaves across releases, and how the repository's dependency check treats it.
- [dataset-field-schema](../dataset-field-schema/spec.md) - Defines which field types and option values a dataset field may declare, how the runtime validator treats them, and how the published dataset types stay in agreement with that validator, including the service version.
