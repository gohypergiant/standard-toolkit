# Audit History: audit - tooling/indexer/src/discover.ts

**Date:** December 14, 2026 at 1:18 PM
**Last Updated:** December 14, 2026 at 1:40 PM
**Audit Type:** audit
**Target:** tooling/indexer/src/discover.ts
**Verification:** ✅ Passed (258 tests, typecheck, lint, format:check)

## Executive Summary

**Total Fixes:** 13 applied, 0 deferred

### Impact by Severity

- 🛑 Critical: 3
- ⚠️ High: 3
- ⚡ Medium: 2
- ℹ️ Low: 5

### Impact by Category

- Testing: 5
- Best Practices: 2
- Documentation: 6

## Applied Fixes

### tooling/indexer/src/discover.test.ts

#### ts-testing-duplicated-arrange (ℹ️ Low)

**Lines 37-50:** Add optional outputFile builder to discover() helper and reuse it in output-file tests

**Change:** 14 lines modified

---

#### ts-testing-missing-test-branch (⚡ Medium)

**Lines 89-98:** Add test for relative outputFile resolved against process cwd

**Change:** 8 lines modified

---

#### ts-testing-weak-test-property (ℹ️ Low)

**Lines 118-122:** Cover dotfiles as well as dot directories

**Change:** 8 lines modified

---

#### ts-testing-computed-expectation (ℹ️ Low)

**Lines 147-156:** Use explicit [input, expected] table instead of path.replace in look-alike test

**Change:** 10 lines modified

---

### tooling/indexer/src/discover.ts

#### ts-testing-untested-public-exports (⚡ Medium)

**Lines 17-55:** Add co-located discover.test.ts with direct tests for discoverInputs and include/exclude behavior (real temp dirs, no mocks; constants-only block dropped per user)

**Change:** 39 lines modified

---

#### ts-best-practices-mutable-exported-constant (ℹ️ Low)

**Lines 17:** Make exported BUILT_IN_EXCLUDES readonly

**Change:**
```

export const BUILT_IN_EXCLUDES: string[] = [ -> export const BUILT_IN_EXCLUDES: readonly string[] = [

```

---

#### ts-documentation-missing-jsdoc (🛑 Critical)

**Lines 25:** Add JSDoc for DEFAULT_INCLUDE

**Change:**
```

export const DEFAULT_INCLUDE = '**/*.{ts,tsx,js,jsx}'; -> /** Include glob used when none is configured... */ export const DEFAULT_INCLUDE = '**/*.{ts,tsx,js,jsx}';

```

---

#### ts-documentation-missing-jsdoc (🛑 Critical)

**Lines 26:** Add JSDoc for BARRELS_INCLUDE

**Change:**
```

export const BARRELS_INCLUDE = '**/index.{ts,tsx,js,jsx}'; -> /** Include glob used in barrels mode... */ export const BARRELS_INCLUDE = '**/index.{ts,tsx,js,jsx}';

```

---

#### ts-documentation-missing-jsdoc (🛑 Critical)

**Lines 28:** Add type-level JSDoc for DiscoverOptions

**Change:**
```

export type DiscoverOptions = { -> /** Inputs for {@link discoverInputs}. */ export type DiscoverOptions = {

```

---

#### ts-documentation-inaccurate-comment (⚠️ High)

**Lines 29-30:** Correct outputFile doc: relative paths resolve against the current working directory

**Change:** 2 lines modified

---

#### ts-documentation-missing-param (⚠️ High)

**Lines 37-40:** Add @param options to discoverInputs

**Change:** 4 lines modified

---

#### ts-documentation-missing-returns (⚠️ High)

**Lines 37-40:** Add @returns to discoverInputs

**Change:** 4 lines modified

---

#### ts-best-practices-path-normalisation-assumption (ℹ️ Low)

**Lines 44-54:** Normalise outputFile with resolve() and use dirname() before the output-file self-exclusion comparison; add test for non-normalised path

**Change:** 11 lines modified

---

## Deferred Fixes

None - all proposed fixes were accepted.

## Verification

**Status:** ✅ Passed (258 tests, typecheck, lint, format:check)
