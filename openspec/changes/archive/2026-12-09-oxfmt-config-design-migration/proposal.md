# Proposal

## Why

`@accelint/design-toolkit` and `@accelint/design-foundation` use Prettier only for CSS (about 69 files; Biome's CSS formatter is off in both). Prettier plus `prettier-plugin-tailwindcss` sorts classes inside `@apply` using the design-foundation stylesheet so custom tokens (`fg-*`, `bg-*`, spacing) sort with built-in utilities. This costs three Prettier dependencies per package, a publicly hoisted plugin in `pnpm-workspace.yaml`, and a published `@accelint/prettier-config` that no other package uses. oxfmt (Rust, MIT, built-in Tailwind sorting) can replace the whole setup with one native tool. Research on oxfmt 0.82.0 showed zero diff against all 69 existing CSS files when the stylesheet's `@import` dependencies resolve, so the migration looks feasible.

Driving requirement: ticket `tickets/oxfmt-config-and-design-migration.md` (PATH-NNN, medium priority).

## What Changes

- Add a new public package `tooling/oxfmt-config` (`@accelint/oxfmt-config`) holding shared oxfmt defaults: Tailwind sorting on, `singleQuote: true`, and an explicit `printWidth` (80, matching today's resolved Prettier value; oxfmt would default to 100).
- Keep `packages/design-foundation/src/index.css` as the runtime Tailwind compilation entry, containing required font imports, the wildcard theme reset, and runtime/base CSS. Import `src/theme.css` after the wildcard reset. `theme.css` owns the shared Tailwind directives, generated imports, custom utility vocabulary, and shared inline sources so Oxfmt resolves custom class order from the same context the runtime compiles. `index.css` declares only the entry-level `@source inline('relative')`. Per-package `oxfmt.config.ts` files import the base and set their `stylesheet` to `theme.css`, plus markup `attributes` (`className`, `classNames`) and `functions` (`clsx`). Native CSS `@apply` sorting is enabled by `sortTailwindcss` itself. Stylesheet paths point at foundation source, never `dist`.
- Replace `format:prettier` and `format:prettier:check` scripts with oxfmt equivalents in both packages. `check`, `format`, `format:check` keep their names and gating role; Biome keeps TS/TSX/JSON.
- Replace the missing-pragma mechanism with file selection: oxfmt ignores `requirePragma`, so oxfmt runs only on `./src/**/*.css` (plus ignore rules so it never touches non-CSS files, notably `package.json`, which oxfmt sorts by default).
- Remove `prettier`, `prettier-plugin-tailwindcss`, `@accelint/prettier-config` and both `prettier.config.js` files from the two packages; add `oxfmt` and `@accelint/oxfmt-config`.
- Update VS Code settings and recommended extensions (`oxc.oxc-vscode` for `[css]` and `[tailwindcss]`) and the lefthook flow if needed. Retain the `prettier-plugin-tailwindcss` public-hoist pattern because unchanged `@accelint/prettier-config` still requires it; oxfmt needs no `allowBuilds` entry.
- Docs: new docs page and `apps/docs/.index.json` entry for oxfmt-config (check the existing prettier-config path mismatch), package README, and updates to root and package `ARCHITECTURE.md` plus `openspec/config.yaml` so none says CSS uses Prettier.
- Changesets: minor for the new package's initial release; patch for the design packages only if shipped CSS source text changes.
- No breaking changes to any published API. The migration is gated by a spike first (see design).

## Capabilities

### New Capabilities
None. This is tooling and docs; no runtime spec-level behavior changes. The change sets `skip_specs: true` in `.openspec.yaml`.

### Modified Capabilities
None. The `api-doc-generation` and `docs-content-structure` specs only list tooling pages and do not need requirement changes.

## Scope

In scope: the items above.

Out of scope:
- Deprecating, re-versioning or unpublishing `@accelint/prettier-config` (follow-up ticket PATH-NNN+1; it stays published and its docs page is not marked deprecated).
- Moving TS, TSX or JSON formatting off Biome, or changing Biome's `useSortedClasses`.
- `packages/icons` (its Prettier devDependency is for SVGR and unrelated).
- Changing component styles, tokens or compiled CSS meaning.

## Impact

- New package: `tooling/oxfmt-config` (new `@accelint/oxfmt-config`; no existing dependents).
- Touched packages: `@accelint/design-toolkit`, `@accelint/design-foundation` (devDependencies, scripts, config, catalog-info). Downstream dependents of these packages see no runtime change; shipped CSS differs at most by whitespace and `@apply` order.
- Root/shared files (need approval before editing per AGENTS.md): `pnpm-workspace.yaml`, `.vscode/*`, lockfile, `lefthook.yml` only if required.
- Docs: `apps/docs/.index.json`, `apps/docs/content/docs/tooling/`, root and package `ARCHITECTURE.md`, `openspec/config.yaml`.
- New dependency `oxfmt` (MIT, 0.x with roughly weekly releases, platform-specific optional binaries): requires approval; install under pnpm 12 `allowBuilds` is unverified.
- Changesets: `@accelint/oxfmt-config` minor (initial release); `@accelint/design-foundation` and `@accelint/design-toolkit` patch only if CSS source text changes, otherwise state why none is needed.
