# @accelint/oxfmt-config

Shared Oxfmt configuration for Accelint projects.

## Installation

Install Oxfmt and the shared configuration in the package that formats CSS:

```bash
pnpm add -D oxfmt @accelint/oxfmt-config
```

`@accelint/oxfmt-config` provides configuration only. It does not include the `oxfmt` command.

## Usage

Create an `oxfmt.config.ts` file in an ESM package:

```ts
import { oxfmtConfig } from '@accelint/oxfmt-config/config';

export default {
  ...oxfmtConfig,
};
```

The package exports `oxfmtConfig` only from `@accelint/oxfmt-config/config`. Do not import from the package root.

## Included settings

`oxfmtConfig` sets these options:

| Option | Value | Effect |
| --- | --- | --- |
| `printWidth` | `80` | Formats lines at 80 columns. |
| `singleQuote` | `true` | Uses single quotes where Oxfmt supports them. |
| `sortPackageJson` | `false` | Does not reorder `package.json` fields. |
| `sortTailwindcss` | `{}` | Enables Tailwind CSS sorting. |

## Tailwind CSS configuration

Add local Tailwind settings by merging `sortTailwindcss`. The shared package cannot set these paths or names because they belong to each consuming package.

`stylesheet` is resolved relative to `oxfmt.config.ts`. The stylesheet and its imports must resolve before Oxfmt can sort project-specific utilities.

### Design foundation

The design foundation package uses its Tailwind-specific stylesheet:

```ts
import { oxfmtConfig } from '@accelint/oxfmt-config/config';

export default {
  ...oxfmtConfig,
  sortTailwindcss: {
    ...oxfmtConfig.sortTailwindcss,
    stylesheet: './src/theme.css',
    attributes: ['className', 'classNames'],
    functions: ['clsx'],
  },
};
```

Use `./src/theme.css`, not `./src/index.css`. `index.css` is the runtime stylesheet. `theme.css` contains the Tailwind directives, generated theme imports, and custom utility definitions that Oxfmt needs for class sorting.

### Design toolkit

The design toolkit package uses the design foundation stylesheet:

```ts
import { oxfmtConfig } from '@accelint/oxfmt-config/config';

export default {
  ...oxfmtConfig,
  sortTailwindcss: {
    ...oxfmtConfig.sortTailwindcss,
    stylesheet: '../design-foundation/src/theme.css',
    attributes: ['className', 'classNames'],
    functions: ['clsx'],
  },
};
```

### `stylesheet`

Set `stylesheet` to the Tailwind source stylesheet that defines the utilities used by the package.

Do not omit `stylesheet` when the package uses custom Tailwind utilities. Do not point it at generated build output or a full runtime stylesheet that prevents Oxfmt from loading the utility order.

### `attributes`

Use `attributes` for markup attribute names that contain Tailwind classes:

```ts
attributes: ['className', 'classNames'];
```

`attributes` does not control CSS at-rules. Native CSS `@apply` sorting works when Tailwind sorting is enabled, even if `attributes` does not include `@apply`.

### `functions`

Use `functions` for functions that receive Tailwind class strings:

```ts
functions: ['clsx'];
```

Use exact names. Regex entries are not supported.

## Format CSS with explicit globs

Oxfmt does not support Prettier's `requirePragma` behavior. Do not rely on a pragma to select files.

Pass explicit CSS globs so Oxfmt formats only CSS and does not overlap with another formatter:

```json
{
  "scripts": {
    "format:css": "oxfmt --write \"./src/**/*.css\"",
    "format:css:check": "oxfmt --check \"./src/**/*.css\""
  }
}
```

Run the checks with:

```bash
pnpm format:css:check
```

Run the formatter with:

```bash
pnpm format:css
```

Do not run `oxfmt` without a file path. Without an explicit path, Oxfmt formats the current directory.

## VS Code

Install the Oxfmt VS Code extension:

```text
oxc.oxc-vscode
```

Set it as the formatter for CSS files:

```json
{
  "[css]": {
    "editor.defaultFormatter": "oxc.oxc-vscode"
  },
  "editor.formatOnSave": true
}
```

The extension uses the locally installed `oxfmt` command and discovers the nearest Oxfmt config by default.

Direct support for VS Code's `tailwindcss` language ID is not verified. Do not claim that the extension formats that language ID until it has been tested.

## License

Apache-2.0
