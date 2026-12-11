Snapshot: 2026-12-11T15:15:44Z @ f91bbbe3

# Research Questions

## Root Turbo configuration

1. In `/turbo.json`, what tasks are defined, and for each one what are its `dependsOn`, `inputs`, `outputs`, and `cache` settings? Which tasks declare no `inputs`?

2. Do any `turbo.json` files exist other than the root one, in `packages/*`, `tooling/*`, or `apps/*`? Does the root file use `extends`, `globalDependencies`, `globalEnv`, `futureFlags`, `envMode`, or `//#` root tasks? What is the pinned Turbo version, and which schema version does `$schema` reference?

3. Which scripts in the root `/package.json` invoke `turbo run`, and with which task names and filters? Which do not (`lint:fs`, `lint:deps`, `lint:rac`, `typecheck:scripts`, `format:deps`, `audit:docblocks`)? What does each of those run instead?

4. What does `pnpm turbo run build --filter=@accelint/ntds --dry=json` currently print? List each task id, its command, its dependencies, the number of input files, and its cache status. Which tasks in that output refer to `@accelint/smeegl`?

5. Which workspace packages define each of these scripts in their `package.json`: `index`, `license`, `format`, `format:check`, `check`, `build`, `pre-build`, `prepare`, `generate`, `postinstall`? For each of `index`, `license`, `check`, `format`, and `format:check`, which task does the root `turbo.json` entry make it depend on?

6. Which tasks in the root `turbo.json` have `cache: false`? What did commit `3318f8df` ("Order constellation-tracker tasks by workspace dependencies") change, and what problem did its message describe?

## smeegl

7. In `tooling/smeegl/package.json`, what do the `bin`, `pre-build`, `prepare`, `exports`, and `files` fields contain? What does `pnpm tsdown` produce into `dist/` from `tooling/smeegl/tsdown.config.ts`? Does smeegl define a `build` script?

8. Which source files in `tooling/smeegl/src` determine the contents of generated React component files (the React template, the string replacements, the index barrel) and of the spritesheet outputs (JSON, PNG, constants `.ts`)? Which of these are inlined in source and which are read from separate template files at run time?

9. When smeegl runs with `--target REACT`, what files does it write, and what does it do with files already in the output directory, such as icons that no longer exist in the input? When it runs with `--target SPRITESHEET`, what does it write and what temp directories does it use? Does any output contain timestamps, absolute paths, or other values that vary by machine or run?

10. How does smeegl report failure to its caller? Which code paths call `process.exit` or set `process.exitCode`? What exit code does it return when `spreet` is missing or fails, when the input directory is empty, or when the temp directory step fails?

11. How does smeegl find the `spreet` binary (PATH, the `--spreet` flag, anything else)? Which `spreet` version and flags are used, and does anything in the repo pin, install, or check that version? Does any workflow in `.github/workflows` install `spreet`? What do the upstream `spreet` docs say about whether its PNG and JSON output is deterministic across versions and platforms?

12. Which workspace packages and files reference `smeegl`: `package.json` dependency entries, scripts, docs, `.vscode/settings.json`, and the `apps/docs` smeegl pages? For each, is it declared as a dependency, and in which dependency field?

13. When `pnpm exec smeegl` runs inside `packages/ntds`, how is the `smeegl` binary found? `packages/ntds/package.json` does not list it. Check the root `node_modules/.bin`, pnpm's `pnpm exec` PATH handling, and the `linkWorkspacePackages: false` setting. What happens on a fresh install when `tooling/smeegl/dist/main.mjs` does not yet exist?

## Install lifecycle, pre-build, and CI

14. Which lifecycle scripts run during `pnpm install` in this workspace (`prepare`, `postinstall`, others), in which packages, and what do they run? What does `enablePrePostScripts: true` in `pnpm-workspace.yaml` change about which scripts run before or after another script?

15. In each workflow under `.github/workflows` that runs `pnpm install` or `pnpm run build` (`ci.yml`, `release.yml`, `release-beta.yml`, `publish-experimental.yml`, `visual-regression.yml`, `memlab.yml`), which steps run, in what order, and is `pnpm run pre-build` among them? How does each workflow configure the `.turbo` cache (path, key, restore-keys)? Is a Turbo remote cache (`TURBO_TOKEN`, `TURBO_TEAM`, or similar) configured anywhere in the repo?

16. In `.github/workflows/ci.yml`, what exactly runs for the formatting check, and what exit behavior does it have? What does the format-check command do in a package that runs `biome format .` without `--write`, and in a package that also runs `oxfmt --check`? Does any workflow or script inspect `git status` or `git diff` after a build?

## @accelint/ntds

17. In `packages/ntds/package.json`, what does each script run (`build`, `build:icons:color`, `build:icons:masked`, `license`, `format`, `format:check`, `check`, `index`, `dev`, `typecheck`), in what order does `build` run them, and which directories does each read and write? Which of them call `pnpm run` recursively?

18. Which files under `packages/ntds` are tracked by git and which are ignored? For the tracked ones (`src/core/*.tsx`, `src/core/index.ts`, `src/spritesheets/masked.{json,png,ts}`, `src/index.ts`, `src/constants.ts`, `package.json`), which are written by the current `build` chain and by which step?

19. How is `packages/ntds/src/index.ts` produced? Which files does `scripts/build-index.ts packages/ntds` read, including the generated `src/core` files and `src/core/index.ts`? Does it read or write any file that the icon-generation steps also write? What does the ordering of `index` and the `build` script chain mean when an icon is added to `icons/core`?

20. What are the entries, plugins, `clean`, and `exports` settings in `packages/ntds/tsdown.config.ts`? When `exports` is set, does tsdown rewrite the package's `package.json`, and does it do so deterministically? Do `packages/icons` and `packages/design-foundation` use the same option, and does it make their `build` write to `package.json`?

21. What do `packages/ntds/README.md`, `ARCHITECTURE.md`, and `AGENTS.md` currently say about regenerating outputs, running smeegl, CI behavior, and which commands to run after changing icons? What do the pages in `apps/docs/content/docs/packages/ntds` and the matching entries in `apps/docs/.index.json` cover?

22. Which workspace packages and apps consume `@accelint/ntds`, through which entry points (`.`, `./core/*`, `./spritesheets/masked`, the `.png` and `.json` assets), and are those consumers built or tested against `dist` or against `src`?

23. What do the archived changes `2026-10-19-add-land-defense-icons` and `2026-12-07-add-land-defense-icons-batch-2`, and their specs under `openspec/specs/land-defense-icons`, record about the commands run and files regenerated when icons were added to ntds?

## @accelint/icons

24. In `packages/icons/package.json`, what do `build`, `generate:icons`, `license`, `check`, `format`, and `format:check` run, in what order, and what does `pnpm run check --linter-enabled=false` write? Which directories does `svgr --config-file svgr.config.mjs -- src/svg` read and write, and does svgr delete output files for SVGs that no longer exist?

25. Which `packages/icons` files are tracked by git (`src/icons/*.tsx`, `src/index.ts`, `src/template.js`, `package.json`)? Which files do `svgr.config.mjs` and `src/template.js` feed into the generated output? Does the `icons` build rewrite `package.json` or `src/index.ts`?

26. What do `packages/icons/README.md` ("Build Process"), `ARCHITECTURE.md`, and `AGENTS.md` say about generating icon components and the order of generate, tsdown, license, and check?

## @accelint/design-foundation

27. In `packages/design-foundation/package.json`, what do `generate`, `gen:tokens`, `gen:variants`, `license`, `format`, `format:biome`, `format:css`, `check`, `format:check`, and `build` run, and in what order? Which files do `scripts/generate-tokens.mjs` and `scripts/generate-variants.mjs` read, and which do they write? Do any inputs and outputs live in the same directory (`src/tokens`, `src/variants`)?

28. Which modules does `packages/design-foundation/scripts/generate-tokens.mjs` import from other workspace packages (`@accelint/converters`, `@accelint/predicates`, `@accelint/constants`)? Does that resolve to those packages' `dist` output or to their source? Which tracked files under `src/tokens` and `src/variants` are generated, and is the content stable between runs (ordering, timestamps, formatting)?

29. Where do the Oxfmt config files live (`packages/design-foundation/oxfmt.config.ts`, `tooling/oxfmt-config/config.js`, any in `design-toolkit`)? Which packages run `oxfmt`? Does the `stylesheet: './src/theme.css'` option mean the formatter output depends on the contents of that file? What did the archived `2026-12-09-oxfmt-config-design-migration` change record about formatter config location and behavior?

30. Which packages and apps consume `@accelint/design-foundation` outputs (the `./styles` export, `dist/index.css`, token files), and through what build or runtime step?

## License headers, Biome, and formatting

31. In `scripts/license.mjs` and `scripts/license.js`, how are target files selected (glob, ignore list, extension list) when run without arguments from a package directory? What does the script write, what test decides whether a file already has a header, and where does the header year come from? Does `getBanner()` feed the tsdown output banner in each package's config?

32. How is Biome configured: root `biome.json`, `tooling/biome-config/{analyzer,formatter,linter}.json`, and each package's `biome.json` with `extends: "//"`? Which packages lack a package-level `biome.json`? What `files.includes`, `vcs`, and `ignoreUnknown` settings decide which files `biome format .` and `biome check --write .` touch in a package? Does the result depend on files outside the package directory?

33. Which Biome version is pinned in the root `package.json`, in `biome.json`'s `$schema`, and in the lockfile? Which Oxfmt version is pinned? Are there any other formatter inputs (such as `.editorconfig` or `.ls-lint.yml`)?

34. What do `lefthook.yml`'s pre-commit and pre-push jobs run for `index`, `license`, and `check`? Which of them call Turbo (for example `pnpm turbo run index --filter='[HEAD]'`) and which call scripts directly? How does this compare with the pre-commit description in `ARCHITECTURE.md` section 6?

35. In each package's `check`, `format`, `format:check`, and `license` scripts, what is the exact command? Which of them write files, and which only read?

36. When two packages run `license` or `format` at the same time under Turbo's default concurrency, which directories does each process read and write? Does any package's script glob or format files outside its own directory, such as the repo root, sibling packages, or `node_modules`?

## map-toolkit

37. In `packages/map-toolkit/package.json`, what does `build:icons` run, and what are its input directory (`.storybook/icons`) and output files (`src/deckgl/shapes/__fixtures__/atlas.{json,png,ts}`)? Are those outputs tracked? Which tests, stories, or fixtures import them, and does any Turbo task, script, or doc invoke `build:icons`?

## Turbo behavior (docs for the pinned version)

38. According to the Turbo docs for the pinned version, how is a task's hash computed? Cover default input files (tracked and untracked), `inputs` globs, `$TURBO_DEFAULT$`, `$TURBO_ROOT$`, gitignored files, the lockfile and external dependency hash, the global hash, `env` and `globalEnv`, and the hashes of dependency tasks. How does a dependency task with `cache: false` affect its dependents' hashes and cache hits?

39. According to the Turbo docs, how are `outputs` captured and restored from the local and remote cache? What happens on a cache hit when files at the output paths already exist, are modified, or are tracked by git? What do the docs say about a task whose `outputs` overlap its own `inputs`, or that rewrites files in its own package that the task hash covers?

40. According to the Turbo docs, which forms can `dependsOn` take (`task`, `^task`, `pkg#task`, `//#task`, `$TURBO_EXTENDS$`)? How does Turbo treat a `pkg#task` dependency on a package that is not in the dependent's `package.json` dependencies? Does `--filter=@accelint/ntds` pull that `pkg#task` dependency into the run? What is shown in `--dry` output for packages that have no script of a given name?

41. According to the Turbo docs, how do Package Configurations (`turbo.json` in a package with `extends`) behave? How are root tasks (`//#task`) declared and filtered, and how do they appear in the task graph? Are there documented limitations, or changes between 2.x versions, for either feature?

42. According to the Turbo docs, how does Turbo schedule tasks across packages (default concurrency, `--concurrency`, `--parallel`), and does it provide any serialization or locking between tasks that write to overlapping files? How do `--force`, `--cache`, `--affected`, and `--dry` change which tasks run?

43. What does Turbo's `inputs` handling do with a file path outside the package directory (for example the root `biome.json` or a sibling package's config), and what do the docs recommend for a task that depends on config files located elsewhere in the repo?

## Task execution and behavior on a clean tree

44. Starting from a clean git checkout with a `.turbo` cache and no `dist` directories, what do the repo's current scripts do on `pnpm run build`? Specifically, what does `git status` show afterward, and what does Turbo report for cache status when `pnpm run build` is run a second time? Which tracked files change, if any, and which tasks miss the cache?

45. What does the build do today when `tooling/smeegl/dist` is absent or older than `tooling/smeegl/src`? Which prerequisite creates `tooling/smeegl/dist` in each workflow and in local development?

## Release, changesets, and docs conventions

46. What does `.changeset/config.json` configure? Which packages and tooling packages publish, including `smeegl`, `biome-config`, `oxfmt-config`, `typescript-config`, and `constellation-tracker`? What does `documentation/workflows.md` say about when a changeset is required, and what do existing entries in `.changeset` (and the history of earlier tooling-only or build-only changes) show about when a changeset was or was not added?

47. Which published files for ntds, icons, and design-foundation come from the build (`dist/**`, `package.json` `exports`, `files`)? Is there any existing check or script that compares build output between two runs or two commits?

48. In `ARCHITECTURE.md`, which sections describe build orchestration, the Turbo task relationships, generated code, and git hooks (section 6 "Build orchestration", section 8 "Generated code")? What do `openspec/config.yaml` ("Build orchestration", "Build Tools"), `CONTRIBUTING.md`, `documentation/workflows.md`, and `documentation/getting-started.md` say about `pre-build`, `index`, `license`, `format`, and `check`?

49. What do `README.md`, `ARCHITECTURE.md`, and `AGENTS.md` for `packages/icons`, `packages/design-foundation`, and `tooling/smeegl` currently state about how their generated outputs are produced and in what order?

<!-- qrspi:complete -->
