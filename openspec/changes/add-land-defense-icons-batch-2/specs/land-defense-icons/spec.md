# Spec Delta

## ADDED Requirements

### Requirement: Package publishes the batch-2 land and defense icons

`@accelint/icons` SHALL publish these 5 additional icons, each as a default-export subpath module and as a named root export: `air-defense-artillery` (`AirDefenseArtillery`), `communication-site` (`CommunicationSite`), `military-installation` (`MilitaryInstallation`), `troops` (`Troops`), `truck` (`Truck`). The package SHALL then contain 264 icons (259 + 5).

#### Scenario: Subpath and root imports resolve
- **GIVEN** the released package
- **WHEN** a consumer writes `import Truck from '@accelint/icons/truck'` and `import { Troops, CommunicationSite } from '@accelint/icons'`
- **THEN** each MUST be a React component that renders a single `<svg>`
- **AND** `@accelint/icons/truck` MUST resolve to `dist/truck.js`

#### Scenario: Every new icon is complete across layers
- **GIVEN** the built package
- **WHEN** `military-installation` is checked
- **THEN** `src/svg/military-installation.svg`, `src/icons/military-installation.tsx`, root export `MilitaryInstallation`, `exports["./military-installation"]`, `dist/military-installation.js` and `dist/military-installation.d.ts` MUST all exist
- **AND** counting each layer MUST give 264, with a missing `.d.ts` counted as a failure

#### Scenario: New names do not collide
- **GIVEN** the 259 existing root exports
- **WHEN** the 5 new names are added
- **THEN** the root MUST export 264 distinct icon names
- **AND** no file named `humvee.svg` MUST be created, replaced or edited by this change

### Requirement: Batch-2 sources meet the package icon contract

Each batch-2 source in `src/svg` SHALL have `viewBox="0 0 24 24"`, a single closed path filled `#898989` or `currentColor`, no stroke, no transform and no embedded raster, with artwork inside 0 to 24 on both axes. Supplied files that use another viewBox or fill (the zip uses 16 to 22px boxes and `#C3C5C7`) SHALL be normalized before generation, with the original shapes preserved.

#### Scenario: Zip file with a non-24 viewBox is normalized
- **GIVEN** `truck.svg` supplied with a 22x16 viewBox and fill `#C3C5C7`
- **WHEN** the source is prepared for the package
- **THEN** `src/svg/truck.svg` MUST have `viewBox="0 0 24 24"` and fill `#898989` or `currentColor`
- **AND** the drawn shape MUST be unscaled-equivalent to the supplied path (same shapes, centered in the frame)

#### Scenario: Generated component uses currentColor
- **GIVEN** `<span style={{ color: '#00A3E0' }}><Truck /></span>`
- **WHEN** the component renders
- **THEN** the path MUST use `fill="currentColor"`, the root `<svg>` MUST have `viewBox="0 0 24 24"`, `fill="none"` and no `width` or `height`
- **AND** no path MUST carry a `stroke`

#### Scenario: Unnormalized color is rejected
- **GIVEN** a generated `src/icons/<name>.tsx` containing the literal `#C3C5C7`
- **WHEN** the completeness check runs
- **THEN** the change MUST be treated as incomplete

### Requirement: Batch-2 icons keep the accessible title contract

Each batch-2 component SHALL accept optional `title` and `titleId` props, forward other SVG props, and SHALL NOT generate `aria-hidden`, `role` or interactive elements.

#### Scenario: Titled icon is exposed
- **GIVEN** `<Troops title="Troops" titleId="troops-title" />`
- **WHEN** it renders
- **THEN** the `<svg>` MUST contain `<title id="troops-title">Troops</title>` and `aria-labelledby="troops-title"`
- **AND** it MUST NOT have `aria-hidden`

#### Scenario: Untitled icon has no title
- **GIVEN** `<AirDefenseArtillery />`
- **WHEN** it renders
- **THEN** the `<svg>` MUST NOT contain `<title>`, and decorative marking MUST remain the consumer's choice

### Requirement: Batch-2 release is additive and minor

The change SHALL leave all 259 existing sources, generated modules, root exports and subpath keys unchanged, and SHALL ship as a `minor` bump of `@accelint/icons`.

#### Scenario: Regeneration only adds files
- **GIVEN** the committed icon files
- **WHEN** the package is regenerated
- **THEN** the only diffs MUST be 5 new `.svg` files, 5 new `.tsx` files, added lines in `src/icons/index.ts` and added `package.json` `exports` keys in code-point order with `./package.json` last
- **AND** root `src/index.ts` MUST be unchanged

#### Scenario: Changeset is minor
- **GIVEN** the added changeset
- **WHEN** the version is computed
- **THEN** `@accelint/icons` MUST receive `minor` and no package MUST receive `major`

### Requirement: Storybook catalog lists the batch-2 icons

The design-toolkit Storybook icon catalog SHALL list each batch-2 icon once, with its kebab-case name and component, in a map category chosen in design.md, without changing the design-toolkit build output.

#### Scenario: Each name appears once
- **GIVEN** the `Foundation/Icons` story
- **WHEN** the catalog renders
- **THEN** `air-defense-artillery`, `communication-site`, `military-installation`, `troops` and `truck` MUST each appear exactly once, rendering their components
- **AND** the existing `comms`, `convoy` and `humvee` entries MUST still render the existing icons

#### Scenario: Catalog is not shipped
- **GIVEN** `src/icons` is excluded from the design-toolkit build
- **WHEN** design-toolkit is built
- **THEN** its `dist` MUST NOT contain the catalog or the new icon names
