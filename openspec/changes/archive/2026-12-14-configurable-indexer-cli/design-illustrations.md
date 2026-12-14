# Design illustrations

Review aid for `design.md`. Illustrates the design as written; it adds no requirements. If the two disagree, `design.md` wins.

## 1. What `index` runs for each package (Decisions 1, 4, 9)

```diff
 turbo run index        (cache: false, 16 packages in parallel, task graph unchanged)
   pnpm index           (script name unchanged)
-    pnpm zx ../../scripts/build-index.ts packages/core
-      zx argv (minimist) -> glob -> parse -> write raw file
-      node biome check src/index.ts --write
+    indexer            (bin from root devDependency @accelint/indexer, target = cwd)
+      commander -> config -> globby(cwd) -> parse -> format in memory -> write once
```

## 2. Write order and the failure it closes (Decision 6)

```diff
 on(run)
   parse sources, extract exports, assemble text
-  writeFile(src/index.ts, rawText)
-  biome check src/index.ts --write       # Biome fails -> raw barrel stays on disk, exit 1
+  formatted = await formatter({ filePath, text, cwd })
+                                          # formatter throws -> exit 1, existing barrel untouched
+  writeFile(src/index.ts, formatted)
```

## 3. Where the code and config live (Decisions 1, 5, 7, 8, 9)

```diff
 scripts/
-├── build-index.ts          # deleted after parity is proven
 ├── license.js              # stays: supplies getFormattedHeader('.ts') to the root config
 tooling/
+├── indexer/                # @accelint/indexer, bin: indexer
+│   ├── src/
+│   │   ├── main.ts         # shebang + commander
+│   │   ├── run.ts          # run(argv, io) -> exit code
+│   │   ├── config.ts       # discover, load, validate, merge, defineConfig
+│   │   ├── discover.ts     # globby (relative to the output dir) + output-file exclusion
+│   │   ├── extract.ts      # marker + hoisting + barrels mode (ported)
+│   │   ├── tree.ts         # compareNames, aggregateExports, specifiers (ported)
+│   │   ├── dedupe.ts       # origin resolution, duplicate collapse, conflicts
+│   │   ├── render.ts       # banner + directive + statements
+│   │   ├── formatters/     # biome (stdin), none
+│   │   └── index.ts        # hand-written: defineConfig + types
+│   └── *.test.ts           # co-located, real temp directories
 ├── smeegl/
 ├── constellation-tracker/
+indexer.config.mjs          # repo root: banner from scripts/license.js, one file for all 16 packages
 packages/*/package.json     # "index": "indexer"   (16 manifests)
```

## 4. How settings are resolved (Decision 5)

```mermaid
flowchart TD
    A["indexer [dir] --output p --include g --exclude g --banner t<br/>--client --barrels --formatter n --config p"] --> B{"--config given?"}
    B -- yes --> C["load that file"]
    B -- no --> D["search dir, then each parent:<br/>indexer.config .mjs / .js / .mts / .ts"]
    D -- "first hit wins, files are not merged" --> C
    D -- "none found" --> E["defaults"]
    C --> F["validate keys and types<br/>unknown key or bad shape -> exit 1, names the file"]
    F --> G["merge: CLI flags > config file > defaults"]
    E --> G
    G --> H["output, include, exclude, banner, client, barrels, formatter"]
```

## 5. How dedupe decides (Decision 11)

```text
collected export                       origin                result
components/index.ts         Button  -> button/button.tsx --+
components/button/index.ts  Button  -> button/button.tsx --+-- same origin: keep the button/index.ts entry,
                                                              skip the parent's re-export
a.ts  Foo (declared)                -> a.ts              --+
b.ts  Foo (declared)                -> b.ts              --+-- different origins: exit 1, names both files
c.ts  const X + type X              -> c.ts              ---- one origin: one `export { X }`
```
