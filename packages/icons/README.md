# `@accelint/icons`

An open-source icon library serving as part of the Accelint UX ecosystem. This package contains 266 optimized SVG icons converted to React components for seamless integration into React applications.

## Features

- **Tree-Shakeable**: Import only the icons you need
- **TypeScript Support**: Full type definitions included
- **Accessible**: Built-in title prop support for screen readers
- **Customizable**: Icons inherit color and can be sized via CSS
- **Optimized**: SVGs are processed with SVGO for minimal file size
- **Consistent**: All icons use a 24x24 viewBox for uniform sizing

## Installation

```bash
pnpm add @accelint/icons
```

## Usage

### Basic Import

Import icons using named imports for optimal tree-shaking:

```tsx
import { Add } from '@accelint/icons/add';
import { Search } from '@accelint/icons/search';
import { Settings } from '@accelint/icons/settings';

export function MyComponent() {
  return (
    <div>
      <Add />
      <Search />
      <Settings />
    </div>
  );
}
```

### With Accessibility

Use the `title` and `titleId` props for screen reader support:

```tsx
import { Alert } from '@accelint/icons/alert';

export function AlertMessage() {
  return (
    <Alert
      title="Warning notification"
      titleId="alert-icon"
      aria-labelledby="alert-icon"
    />
  );
}
```

### Styling Icons

Icons inherit the current text color and can be styled using CSS classes. For consistent sizing and styling, consider using the `<Icon>` component from `@accelint/design-toolkit`.

**Using CSS Classes:**

```tsx
import { Check } from '@accelint/icons/check';

export function SuccessIcon() {
  return <Check className="fg-normal-bold" />;
}
```

**Inheriting Parent Color:**

```tsx
export function SearchButton() {
  return (
    <button className="fg-accent-primary-bold">
      <Search />
      Search
    </button>
  );
}
```

**Using the Icon Component (Recommended):**

The `@accelint/design-toolkit` provides an `<Icon>` component with built-in size variants:

```tsx
import { Icon } from '@accelint/design-toolkit';
import { Alert } from '@accelint/icons/alert';

export function WarningIcon() {
  return (
    <Icon size="medium" className="fg-serious-bold">
      <Alert />
    </Icon>
  );
}
```

**Key Styling Properties:**
- **Color**: Icons use `currentColor` for fill, so they inherit the text color from their parent or can be styled directly
- **Size**: Control size using `width` and `height` via CSS classes or inline styles
- **Stroke**: Icons are designed with `fill="none"` by default; paths define the icon shape

### TypeScript Support

All icons are fully typed and accept standard SVG element props:

```tsx
import type { SVGProps } from 'react';
import { Dashboard } from '@accelint/icons/dashboard';

interface IconButtonProps {
  icon: React.ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
}

export function IconButton({ icon: IconSvg, label }: IconButtonProps) {
  return (
    <button>
      <IconSvg />
      <span>{label}</span>
    </button>
  );
}

// Usage
<IconButton icon={Dashboard} label="Dashboard" />
```

## Available Icons

This package includes 266 icons across various categories:

- **UI Controls**: Add, Remove, Edit, Delete, Settings, Search, Filter
- **Navigation**: Arrow (all directions), Chevron (all directions), Expand, Collapse
- **Media**: Play, Pause, Record, Stop
- **Communication**: Message, Phone, Bell, Share
- **Status**: Alert, Warning, Success, Information, Error
- **Files**: Import, Export, Attach, Copy, Paste
- **Domain-Specific**: Radar, Aircraft, Ships, Military symbols, Weather

For a complete list of available icons, see the [package exports](./package.json) or explore the [src/svg](./src/svg) directory.

### Icon Naming Convention

Icons use kebab-case naming:
- File: `arrow-left.svg` → Import: `@accelint/icons/arrow-left` → Component: `ArrowLeft`
- File: `add-fill.svg` → Import: `@accelint/icons/add-fill` → Component: `AddFill`

## Design Guidelines

### Icon Specifications

- **ViewBox**: All icons use a `24x24` viewBox
- **Grid**: Icons are designed on a 24x24 pixel grid
- **Stroke Width**: Consistent stroke widths across icon set
- **Color**: Monochrome design using `currentColor` (inherits text color)

### Best Practices

1. **Sizing**: Use the `<Icon>` component from `@accelint/design-toolkit` for consistent sizing with predefined variants (`xsmall`, `small`, `medium`, `large`)
2. **Spacing**: Maintain adequate padding around icons for touch targets
3. **Accessibility**: Always provide `title` prop for standalone icons
4. **Color Contrast**: Ensure sufficient contrast between icon color and background
5. **Loading**: Icons are lightweight, but consider lazy loading for pages with many icons

For more information about the Icon component and its size variants, see the [Icon component documentation](https://design-toolkit.accelint.io/?path=/docs/components-icon--playground#sizes).

## Contributing

### Adding New Icons

1. **Add SVG File**: Place your SVG file in `src/svg/` directory
2. **SVG Requirements**:
   - ViewBox must be `0 0 24 24`
   - Primary color should be `#898989` (will be converted to `currentColor`)
   - Remove unnecessary attributes (SVGR will optimize)
   - Ensure paths are properly closed

3. **Generate React Components**:
```bash
pnpm generate
```

This runs `pnpm generate:icons`, then `pnpm run license`, then
`pnpm run check --linter-enabled=false` to convert SVGs to React components
in `src/icons/` and leave generated files in their committed form.

4. **Build and Test**:
```bash
pnpm build
pnpm test  # If tests exist
```

When run from the repository root, `pnpm build` runs the package `generate`
task before the package build. The package `build` script runs `pnpm tsdown`
to bundle the generated components.

### SVGR Configuration

Icon generation is configured in [svgr.config.mjs](./svgr.config.mjs):

- **Optimization**: SVGO preset with custom overrides
- **Color Replacement**: `#898989` → `currentColor`
- **Props**: Expands props, includes title prop
- **Output**: TypeScript React components with JSX runtime

### Build Process

The build process follows these steps:

1. `pnpm generate` runs:
   - `pnpm generate:icons` - Converts SVG files to React components using SVGR
   - `pnpm run license` - Adds license headers to generated files
   - `pnpm run check --linter-enabled=false` - Applies Biome checks and formatting without linting
2. `pnpm build` runs `pnpm tsdown` - Bundles TypeScript to JavaScript with type definitions

## License

Apache-2.0

## Repository

[GitHub: gohypergiant/standard-toolkit](https://github.com/gohypergiant/standard-toolkit)
