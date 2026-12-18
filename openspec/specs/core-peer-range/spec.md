---
related: [dataset-field-schema, dataset-lens-accessors]
last_touched_by: fix-dataset-type-schema-gaps
last_touched_on: 2026-12-17
---

# core-peer-range Specification

## Purpose

Defines which versions of `@accelint/core` the published `@accelint/dataset`, `bus`, `hotkey-manager`, `predicates`,
`design-toolkit`, and `map-toolkit` accept as a peer, how that range behaves across releases, and how the repository's
dependency check treats it.

## Requirements

### Requirement: Published core peer is a caret range
The packed manifest of each of `@accelint/dataset`, `@accelint/bus`, `@accelint/hotkey-manager`, `@accelint/predicates`, `@accelint/design-toolkit`, and `@accelint/map-toolkit` SHALL declare `peerDependencies["@accelint/core"]` as a caret range whose lower bound is the workspace `@accelint/core` version at pack time (for example `^0.6.1`). It SHALL NOT be an exact version.

#### Scenario: Packed manifests
- **GIVEN** the workspace `@accelint/core` is at `0.6.1`
- **WHEN** `pnpm pack` runs in each of the six packages and each packed `package.json` is read
- **THEN** every `peerDependencies["@accelint/core"]` is `^0.6.1`

#### Scenario: Consumer on a later core patch
- **GIVEN** a consumer installs `@accelint/bus` built against core `0.6.1` with `@accelint/core@0.6.2`
- **WHEN** the package manager resolves peers
- **THEN** the peer range is satisfied and no unmet-peer warning names `@accelint/core`

#### Scenario: Consumer on the next core minor
- **GIVEN** a consumer installs `@accelint/dataset` built against core `0.6.1` with `@accelint/core@0.7.0`
- **WHEN** the package manager resolves peers
- **THEN** the range is not satisfied, as expected for a 0.x breaking release

### Requirement: Other workspace specs stay as they are
Only the `peerDependencies["@accelint/core"]` entry of those six packages SHALL change. Every `devDependencies` entry, every `dependencies` entry, and every peer entry on another `@accelint/*` package SHALL stay `workspace:*`.

#### Scenario: Peer on another workspace package
- **GIVEN** `@accelint/design-toolkit` peers on `@accelint/bus`
- **WHEN** `pnpm pack` runs in `packages/design-toolkit`
- **THEN** its packed `@accelint/bus` peer is the exact workspace version, not a range

#### Scenario: Local development
- **GIVEN** the repository is installed with `pnpm install`
- **WHEN** `packages/dataset` is built and tested
- **THEN** `@accelint/core` resolves to `packages/core` in the workspace

### Requirement: Core patch releases do not force dependent releases
A patch release of `@accelint/core` SHALL NOT by itself cause Changesets to schedule a release of any package. A minor release of `@accelint/core` SHALL schedule a patch release of each of the six packages.

#### Scenario: Core patch
- **GIVEN** a changeset that bumps `@accelint/core` from `0.6.1` to `0.6.2` and nothing else
- **WHEN** the release plan is computed
- **THEN** the plan contains `@accelint/core` only

#### Scenario: Core minor
- **GIVEN** a changeset that bumps `@accelint/core` from `0.6.1` to `0.7.0`
- **WHEN** the release plan is computed
- **THEN** each of the six packages is scheduled for a patch release

### Requirement: Dependency lint allows only the core peer range
`pnpm run lint:deps` SHALL pass when every peer entry on `@accelint/core` is `workspace:^`. It SHALL report any peer on `@accelint/core` that is not `workspace:^`, and any other `@accelint/*` entry, in any dependency section, that is not `workspace:*`.

#### Scenario: Repository as changed
- **GIVEN** the six core peers are `workspace:^` and every other `@accelint/*` spec is `workspace:*`
- **WHEN** `pnpm run lint:deps` runs at the repo root
- **THEN** it exits 0 with no issues

#### Scenario: Old exact peer left behind
- **GIVEN** `packages/bus` still declares its core peer as `workspace:*`
- **WHEN** `pnpm run lint:deps` runs
- **THEN** it exits non-zero and reports `workspace:* -> workspace:^` for that peer

#### Scenario: Caret on another package or section
- **GIVEN** a package declares a peer on `@accelint/bus`, or a `dependencies` or `devDependencies` entry on `@accelint/core`, as `workspace:^`
- **WHEN** `pnpm run lint:deps` runs
- **THEN** it exits non-zero and reports that spec as differing from `workspace:*`

## Related Specs

- [dataset-field-schema](../dataset-field-schema/spec.md) - Defines which field types and option values a dataset field may declare, how the runtime validator treats them, and how the published dataset types stay in agreement with that validator, including the service version.
- [dataset-lens-accessors](../dataset-lens-accessors/spec.md) - Defines the compile-time and runtime contract of the accessors that read the id property and geometry property names from a dataset or its metadata, so callers can use the results without casts.
