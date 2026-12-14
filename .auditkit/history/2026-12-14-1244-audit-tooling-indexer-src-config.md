# Audit History: audit - tooling/indexer/src/config.ts

**Date:** December 14, 2026 at 12:44 PM
**Audit Type:** audit
**Target:** tooling/indexer/src/config.ts
**Verification:** ✅ Passed (198 tests, typecheck, lint, format:check, pre-build)

## Executive Summary

**Total Fixes:** 15 applied, 2 deferred

### Impact by Severity

- 🛑 Critical: 4
- ⚠️ High: 5
- ⚡ Medium: 3
- ℹ️ Low: 3

### Impact by Category

- Testing: 7
- Documentation: 8

## Applied Fixes

### tooling/indexer/src/config.test.ts

#### untested-public-export (⚠️ High)

**Lines 45-48:** defineConfig had no test (only uncovered line in config.ts). Added a defineConfig identity test (finding reported against config.ts 45-48; fix is in the test file).

**Change:** 9 lines modified

---

#### untested-validation-branches (⚡ Medium)

**Lines 58-90:** Only `client` and `formatter` were ever rejected. Added reject cases for every validateConfig key, accept cases for string/array include, empty exclude and function formatter, and a "Known keys" message test.

**Change:** 33 lines modified

---

#### weak-assertion (⚡ Medium)

**Lines 100-127:** Replaced toMatchObject plus typeof check with an exact toEqual on the other keys and a real call to the loaded formatter.

**Change:** 13 lines modified

---

#### missing-edge-cases (⚡ Medium)

**Lines 176-205:** Added direct validateConfig tests for array, null and string default exports, prototype-name keys, keys set to undefined, and the 'biome' and 'none' formatters.

**Change:** 33 lines modified

---

#### weak-assertion-incomplete-result (ℹ️ Low)

**Lines 181-217:** The explicit-path and relative-path tests only asserted `config`. Both now also assert `loaded.file`.

**Change:** 2 lines modified

---

#### weak-negative-coverage (ℹ️ Low)

**Lines 207-216:** The .mjs load-failure test now asserts the type-stripping hint is absent and that `cause` is set.

**Change:** 9 lines modified

---

#### missing-edge-case-and-weak-assertion (ℹ️ Low)

**Lines 259-280:** Added a missing-default-export test. The .ts hint test is now parameterized over .ts and .mts and asserts the hint wording.

**Change:** 26 lines modified

---

### tooling/indexer/src/config.ts

#### missing-jsdoc (🛑 Critical)

**Lines 17-24:** Exported type FormatterInput had no JSDoc.

**Change:**

```
export type FormatterInput = { -> /** Argument passed to a custom formatter function */
```

---

#### missing-jsdoc (🛑 Critical)

**Lines 26:** Exported type Formatter had no JSDoc.

**Change:**

```
export type Formatter = ( -> /** Custom formatter. Receives the generated text and returns the text to write */
```

---

#### missing-jsdoc (🛑 Critical)

**Lines 28-43:** Exported type IndexerConfig had no JSDoc.

**Change:**

```
export type IndexerConfig = { -> /** Options accepted from an `indexer.config.*` file. Every key is optional */
```

---

#### missing-param, missing-returns, missing-example (⚠️ High)

**Lines 45-48:** defineConfig had no @param, @returns or @example.

**Change:** 12 lines modified

---

#### missing-jsdoc (🛑 Critical)

**Lines 50-54:** Exported type LoadedConfig had no JSDoc.

**Change:**

```
export type LoadedConfig = { -> /** Result of `loadConfig`: the validated config and the file it came from */
```

---

#### missing-param, missing-returns (⚠️ High)

**Lines 104-108:** findConfigFile had no @param or @returns, and the `undefined` result was undocumented.

**Change:** 2 lines modified

---

#### missing-param, missing-returns, missing-throws (⚠️ High)

**Lines 132-133:** validateConfig had a one-line JSDoc with no tags and did not document that it throws.

**Change:** 8 lines modified

---

#### missing-param, missing-returns, missing-throws, missing-example (⚠️ High)

**Lines 180-184:** loadConfig had no option, return or throws documentation and no example.

**Change:** 11 lines modified

---

## Deferred Fixes

The following fixes were reviewed but declined during this audit:

### tooling/indexer/src/config.test.ts

#### environment-dependent-test (ℹ️ Low)

**Lines 93-98:** "returns an empty config when no file is found" depends on the ancestor directories of os.tmpdir(). The proposed fix made the assertion conditional, so it was declined.

---

### tooling/indexer/src/config.ts

#### sequential-awaits (ℹ️ Low)

**Lines 113-129:** Parallelize the up-to-4 access() checks per directory in findConfigFile. Declined: negligible gain for a once-per-run CLI loader, and it adds syscalls on the common match path.

---

## Verification

**Status:** ✅ Passed (198 tests, typecheck, lint, format:check, pre-build)

Run in the audit worktree, then re-run in the main checkout after the changes were copied over. Commands, from `tooling/indexer`:

- `pnpm vitest --dir=src run`: 198 tests passed. config.ts at 100% statements and lines, 96.87% branches.
- `pnpm typecheck`
- `pnpm lint`
- `pnpm format:check`
- `pnpm pre-build`

Notes:

- This record was backfilled after the audit ended, because the tracking and history agents were skipped during the run.
- Rule IDs are the pattern names from the sub-agent reports, not CLI rule IDs.
- Severities are as reported by the tools. The four missing-JSDoc findings were rated Critical by the tool and judged Medium by the orchestrator.
- Line ranges are pre-edit line numbers from the audit reports.
- Line counts for changes are approximate.
