# Audit History: audit - tooling/indexer/src/extract.ts

**Date:** December 14, 2026 at 2:00 PM
**Audit Type:** audit
**Target:** tooling/indexer/src/extract.ts
**Verification:** ✅ Passed (269 tests, typecheck, lint, format:check)

## Executive Summary

**Total Fixes:** 6 applied, 5 declined/deferred (across 10 actionable findings; 2 scanner warnings dropped as false positives per audit)

### Impact by Category

- Testing: 4 applied (barrelFileEntries tests, toEntries tests, strict equality, edge cases)
- Documentation: 2 applied (FileExports JSDoc, outdated comment)
- Best Practices / Performance: 0 applied (1 declined, 0 performance findings)

## Applied Fixes

### tooling/indexer/src/extract.test.ts

- **Step 2, Medium** - Added direct `barrelFileEntries` tests (local, alias, source, `export type`, inline type specifier, string-literal export name, marked file).
- **Step 2, Medium** - Added direct `toEntries` tests (`toStrictEqual`).
- **Step 6, Medium** - `barrelFileEntries` table now uses `toStrictEqual` so `source: undefined` is distinguished from a missing key.
- **Step 6, Low** - Added edge-case tests: statement order with inline declarations skipped, and type-only export combined with alias.

### tooling/indexer/src/extract.ts

- **Step 6, High** - Added JSDoc to `FileExports`.
- **Step 6, Medium** - Rewrote the outdated comment in `getNamedExports`: it returns every `ExportNamedDeclaration` (declarations, lists, re-exports); only `export *` is excluded.

## Declined / Not Applied

- Step 2, Low - Direct `getDeclarationNames(null)` test (covered indirectly).
- Step 2, Low - Property-based test for sort ordering (belongs with `sortExports` in tree.test.ts).
- Step 4, Low - Extract shared `partitionExports` helper (duplication is about 5 lines).
- Step 6, Low - Syntax-error test for the barrel path.
- Step 6, High - `@param`/`@returns`/`@throws` tags on six functions (mostly restate signatures).

## Notes

- Audited in place, with no worktree or commit: tooling/indexer is staged but uncommitted, and AGENTS.md forbids commits.
- Performance audit: no actionable findings.
- No changeset needed: only tests and comments changed.
