---
related: [core-peer-range, dataset-lens-accessors]
last_touched_by: fix-dataset-type-schema-gaps
last_touched_on: 2026-12-17
---

# dataset-field-schema Specification

## Purpose

Defines which field types and option values a dataset field may declare, how
the runtime validator treats them, and how the published dataset types stay in
agreement with that validator, including the service version.

## Requirements

### Requirement: Option names accept string, number, or boolean
A field's `availableValues` entry SHALL accept a `name` that is a string, a finite number, or a boolean, and a `label` that is a string. The validator SHALL reject any other `name` kind and any entry without a string `label`.

#### Scenario: Numeric option on an integer field
- **GIVEN** a field `{ id: 'speed_kts', type: 'i32', availableValues: [{ name: 10, label: '10 kts' }] }`
- **WHEN** the dataset configuration is validated
- **THEN** validation succeeds

#### Scenario: Boolean option on a boolean field
- **GIVEN** a field `{ id: 'is_hostile', type: 'bool', availableValues: [{ name: true, label: 'Hostile' }] }`
- **WHEN** the dataset configuration is validated
- **THEN** validation succeeds

#### Scenario: Text option stays valid
- **GIVEN** a field `{ id: 'status', type: 'str', availableValues: [{ name: 'active', label: 'Active' }] }`
- **WHEN** the dataset configuration is validated
- **THEN** validation succeeds

#### Scenario: Unsupported name kinds are rejected
- **GIVEN** an option whose `name` is `null`, `{}`, `[]`, `NaN`, or `Infinity`
- **WHEN** the dataset configuration is validated
- **THEN** validation throws

#### Scenario: Label must stay text
- **GIVEN** an option `{ name: 10, label: 10 }` or `{ name: 10 }`
- **WHEN** the dataset configuration is validated
- **THEN** validation throws with a message that names the `label` path

### Requirement: Invalid option names report their path and accepted kinds
When an option `name` is rejected, the thrown message SHALL include the dotted path to that `name` (for example `fields.0.availableValues.2.name`) and SHALL state that a string, number, or boolean is expected.

#### Scenario: Null name in the third option of the first field
- **GIVEN** `fields[0].availableValues[2]` is `{ name: null, label: 'Unknown' }`
- **WHEN** the dataset configuration is validated
- **THEN** the thrown message starts with `Validation failed:`
- **AND** the message contains `fields.0.availableValues.2.name:` and the words string, number, and boolean

### Requirement: Option names are preserved and not tied to the field type
Validation SHALL return each option `name` with the same kind it was given (a number stays a number) and SHALL NOT coerce it. Validation SHALL NOT compare the `name` kind with the field's `type`.

#### Scenario: Numeric name round-trips as a number
- **GIVEN** a valid field with option `{ name: 10, label: '10 kts' }`
- **WHEN** the validated result is read
- **THEN** that option's `name` is the number `10`, not the string `'10'`

#### Scenario: Name kind differs from the field type
- **GIVEN** a field `{ type: 'str', availableValues: [{ name: 1, label: 'One' }] }`
- **WHEN** the dataset configuration is validated
- **THEN** validation succeeds

### Requirement: Field type set includes a generic geometry
A field `type` SHALL be one of: `bool`, `date`, `datetime`, `f32`, `f64`, `geometry`, `i32`, `i64`, `linestring`, `multilinestring`, `multipoint`, `multipolygon`, `point`, `polygon`, `str`, `time`. Any other string SHALL be rejected.

#### Scenario: Generic geometry type is accepted
- **GIVEN** a field with `type: 'geometry'`
- **WHEN** the dataset configuration is validated
- **THEN** validation succeeds

#### Scenario: Unknown type is rejected with its path
- **GIVEN** a field with `type: 'Point'`, `'str[]'`, or `'geom'`
- **WHEN** the dataset configuration is validated
- **THEN** validation throws a message containing `fields.0.type:` and the list of accepted types

#### Scenario: Geometry-kind field is not tied to the geometry property
- **GIVEN** `metadata.geometryProperty` is `'the_geom'` and `fields` holds only a `geometry` field with id `'shape'`
- **WHEN** the dataset configuration is validated
- **THEN** validation succeeds

### Requirement: Published field types agree with runtime validation
The exported `LayerDatasetField` type and the shape the validator accepts for a field SHALL be mutually assignable. The package's typecheck SHALL fail when they diverge.

#### Scenario: Field type added to one side only
- **GIVEN** `'geometry'` exists in the exported type union but not in the runtime list
- **WHEN** `pnpm typecheck` runs in `packages/dataset`
- **THEN** it exits non-zero with a type error in the agreement test

#### Scenario: Option name widened on one side only
- **GIVEN** the runtime accepts numeric option names but the exported type declares `name: string`
- **WHEN** `pnpm typecheck` runs in `packages/dataset`
- **THEN** it exits non-zero with a type error in the agreement test

### Requirement: Validated configuration is assignable to the dataset type
The value returned by `validateDatasetConfig` SHALL be assignable to `AnyDataset`, and `AnyDataset` SHALL be assignable to it. The package's typecheck SHALL fail when either direction breaks.

#### Scenario: Consumer assigns the validated result
- **GIVEN** `const dataset: AnyDataset = validateDatasetConfig(raw)`
- **WHEN** `pnpm typecheck` runs in `packages/dataset`
- **THEN** the assignment compiles without a cast

#### Scenario: Service version is typed as x.y.z text
- **GIVEN** a configuration with `metadata.serviceVersion: '2.0.0'`
- **WHEN** `validateDatasetConfig` returns
- **THEN** `metadata.serviceVersion` is typed `` `${string}.${string}.${string}` | undefined `` and its runtime value is `'2.0.0'`

### Requirement: Service version validation is unchanged
A `metadata.serviceVersion` that is not three dot-separated digit groups SHALL be rejected with the message `Invalid version: must be x.y.z` at path `metadata.serviceVersion`. Accepted and rejected inputs, issue codes, and generated JSON Schema SHALL match the behavior before this change.

#### Scenario: Two-part version
- **GIVEN** a configuration with `metadata.serviceVersion: '1.2'`
- **WHEN** the dataset configuration is validated
- **THEN** validation throws a message containing `metadata.serviceVersion: Invalid version: must be x.y.z`

#### Scenario: Non-numeric part
- **GIVEN** a configuration with `metadata.serviceVersion: '1.x.3'`
- **WHEN** the dataset configuration is validated
- **THEN** validation throws the same message

#### Scenario: Omitted version
- **GIVEN** a configuration with no `metadata.serviceVersion`
- **WHEN** the dataset configuration is validated
- **THEN** validation succeeds

## Related Specs

- [core-peer-range](../core-peer-range/spec.md) - Defines which versions of `@accelint/core` the published `@accelint/dataset`, `bus`, `hotkey-manager`, `predicates`, `design-toolkit`, and `map-toolkit` accept as a peer, how that range behaves across releases, and how the repository's dependency check treats it.
- [dataset-lens-accessors](../dataset-lens-accessors/spec.md) - Defines the compile-time and runtime contract of the accessors that read the id property and geometry property names from a dataset or its metadata, so callers can use the results without casts.
