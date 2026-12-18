# Indexer

`indexer` generates a package's root barrel file (by default `src/index.ts`) from its source files. It re-exports every named export it finds, sorted and grouped by file, and formats the result before writing it.

## Install

Inside this repository the `indexer` bin is available to every workspace package after setup:

```bash
pnpm install
```

If `dist` was removed (for example by `pnpm clean:dist`), rebuild the bin:

```bash
pnpm run pre-build
```

Outside the repository, install the package and Biome (Biome is only needed for the default formatter):

```bash
pnpm add -D @accelint/indexer @biomejs/biome
```

## Usage

```bash
# Index the current directory
indexer

# Index another directory, in any path form
indexer packages/core
indexer ./packages/core/
indexer /abs/path/to/packages/core

# Choose the output, inputs and banner
indexer --output src/vanilla.ts --include "**/*.css.ts" --include "types.ts"
indexer --client --exclude "legacy/**"
```

`[dir]` is a literal directory, never a glob. A missing path, a file or something like `packages/*` exits 1 and writes nothing. The directory of the output file must already exist.

## Options

Every option is available as a flag and as a config key. Flags win over the config file, and the config file wins over defaults. A list given on the command line (`--include`, `--exclude`) replaces the config list, it does not extend it. The built-in excludes always apply.

| Flag                  | Config key  | Default                    | Description                                                                              |
| --------------------- | ----------- | -------------------------- | ---------------------------------------------------------------------------------------- |
| `--output <path>`     | `output`    | `src/index.ts`             | File to write, relative to the target directory.                                         |
| `--include <glob>`    | `include`   | `**/*.{ts,tsx,js,jsx}`     | Globs relative to the output file's directory. Repeatable. May reach `../shared/*.ts`.   |
| `--exclude <glob>`    | `exclude`   | none                       | Globs relative to the output file's directory. Repeatable. Added to the built-in excludes. |
| `--banner <text>`     | `banner`    | the generated-file notice  | Replaces the whole top-of-file text.                                                     |
| `--client`            | `client`    | `false`                    | Emit a `'use client';` directive first. A switch: `--client=false` is a usage error.     |
| `--barrels`           | `barrels`   | `false`                    | Collect names from `export { }` specifiers of index files. See [Barrels mode](#barrels-mode). |
| `--formatter <name>`  | `formatter` | `biome`                    | `biome` or `none`. A config file may also give a function.                               |
| `--config <path>`     | n/a         | search upward              | Load exactly this config file and skip the search.                                       |
| `--help`, `--version` | n/a         | n/a                        | Print usage or the version and exit 0.                                                   |

Built-in excludes: `**/node_modules`, `**/dist`, `**/__{fixtures,fixture,mocks,mock,tests,test}__`, `**/*.{bench,spec,test,test-d,stories}.*` and `**/examples.*`. The output file is never an input. For a `.js`, `.jsx` or `.mjs` output, type exports are omitted.

## Config file

The indexer looks for `indexer.config.mjs`, `indexer.config.js`, `indexer.config.mts` and `indexer.config.ts` (in that order) in the target directory, then in each parent up to the filesystem root. The first file found is used alone. Files are never merged, and finding none is not an error.

```js
import { defineConfig, generatedNotice } from '@accelint/indexer';

export default defineConfig({
  banner: `// my header\n\n${generatedNotice}`,
  exclude: ['legacy/**'],
  client: true,
});
```

`.ts` and `.mts` configs rely on Node's type stripping (Node 22.18 or newer). On older versions use `indexer.config.mjs`.

To write a second output from one package, give it its own config file and pass `--config`:

```bash
indexer --config vanilla.config.mjs
```

## Barrels mode

`--barrels` (or `barrels: true`) is for packages whose folders already have curated `index.ts` files. `include` defaults to `**/index.{ts,tsx,js,jsx}`, and the indexer collects names from each file's `export { }` specifiers instead of from inline declarations. Built-in excludes and `exclude` still apply, and an explicit `include` replaces the default.

```bash
# Run from the package directory
indexer --barrels --client
```

For a file with `export { Button, type ButtonProps } from './button'; export { a as b };` the output exports `Button` and `b` as values and `ButtonProps` as a type. Inline declarations, `export *` and `export default` contribute nothing. If index files exist but none yields an export, the output is rewritten with the banner only. If no index file exists, nothing is written.

## Duplicate exports

After extraction, every exported name is traced to its origin: the file that declares it. Re-exports with a relative specifier are followed (also into files that are not inputs), and a chain that leaves the repository ends at its specifier string (`zod`). Then, per name:

- **Same origin, several entries:** the name is emitted once, from the entry closest to the origin. Nested barrels that re-export each other no longer produce `TS2300`.
- **Different origins:** the run exits 1, writes nothing and leaves the existing output byte-identical. This applies to two values, two types, or one of each.
- **One origin exporting a value and a type of one name** (`export const Side` plus `export type Side`): emitted once as a value export, because `export { Side }` carries both meanings.

Error message:

```text
indexer: Conflicting exports named 'format': src/latlon/format.ts (format) and src/mgrs/format.ts (format). Exclude one of the files, or start it with // __private-exports to keep it out of the barrel.
```

To resolve a conflict, add one of the files to `exclude`, or make its first line exactly `// __private-exports`. The marker only silences the file that carries it. Every conflicting name is reported in one run.

## Formatters

- `biome` (default) runs the Biome installed for the target directory with the Biome config that applies to the output file, with linting off. If Biome cannot be found or fails, the run exits 1 and leaves the file unchanged.
- `none` writes the generator's text as is.
- A function in a config file receives `{ filePath, text, cwd }` (`filePath` is the absolute output path) and returns the text to write, synchronously or as a promise.

Example that wraps `oxfmt` (install it in your project first):

```js
import { format } from 'oxfmt';

export default {
  async formatter({ filePath, text }) {
    const { code } = await format(filePath, text);

    return code;
  },
};
```

## Exit codes

| Code | Meaning                                                                                                                                                     |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0    | The file was written, `--help` or `--version` ran, or no inputs remained (one notice is printed and nothing is written).                                    |
| 1    | Usage error, bad target or output directory, config load or shape error, source parse error, formatter failure or write failure. One diagnostic goes to stderr. |

A failed run never leaves a partial or unformatted output file.

## Migrating from `scripts/build-index.ts`

- `<runner> ../../scripts/build-index.ts packages/<dir> --barrels --client` becomes `indexer --barrels --client`, run from the package directory.
- `--js` is removed. Name the output instead: `indexer --output src/index.js`.
- The positional ignore list (`indexer packages/core "array/concat"`) is removed. Use `--exclude` (or the `exclude` config key).
