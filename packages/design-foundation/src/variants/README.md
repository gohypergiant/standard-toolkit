# Custom Variants System

This directory contains the custom variants system that generates Tailwind custom variants from a single source of truth. Recreating [React Aria Components TailwindCSS Plugin](https://github.com/adobe/react-spectrum/blob/main/packages/tailwindcss-react-aria-components/src/index.js) without RAC selectors (:where([data-rac])) or prefix and combining with native selectors

## Overview

The custom variants system ensures selectors :

1. **Single Source of Truth**: All custom variants are defined in `variants.json`
2. **Automatic Generation**: Variants are consistenty handled in the case of changes to selectors or implementation
3. **Build Integration**: Turbo runs the `generate` task ahead of `build`, so variant generation completes before the package build.

## File Structure

```shell
scripts
├── generate-tokens.mjs # Token generator logic

src/variants/
├── variants.json   # Single source of truth for all tokens
│── variants.css    # Generated Tailwind custom variants
```

## Usage

### 1. Defining Variants

Edit `variants.json` to define your variants:

```json
{
  "placement-left": "[data-placement~=\"left\"]",
  "placement-right": "[data-placement~=\"right\"]",
  "placement-top": "[data-placement~=\"top\"]",
  "placement-bottom": "[data-placement~=\"bottom\"]",
}
```

_The order of implementation of these variants is critically important!_

The order is from **lowest to highest priority**, meaning that a variant further down the list will "win" in the case of a style conflict

### 2. Generating Variants

Turbo runs generation before `build`. To regenerate variants directly from the repository root, run:

```bash
pnpm --filter @accelint/design-foundation run generate
```

To regenerate only variants from this package directory, run:

```bash
pnpm gen:variants
```

This will create:

- `src/variants/variants.css` - Tailwind custom variants

Notes:
- For `@variant read-only`, we are not including `:read-only` because it's too broad of a definition. See https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:read-only
