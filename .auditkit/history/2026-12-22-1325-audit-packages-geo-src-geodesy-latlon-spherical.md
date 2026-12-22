# Audit History: audit - packages/geo/src/geodesy/latlon-spherical.ts

**Date:** December 22, 2026 at 1:25 PM
**Last Updated:** December 22, 2026 at 1:25 PM
**Audit Type:** audit
**Target:** packages/geo/src/geodesy/latlon-spherical.ts
**Verification:** ✅ Verified (Step 7/7): cd packages/geo; pnpm build OK; pnpm typecheck OK; pnpm test 2089/2089 passed; pnpm lint clean; pnpm format:check clean

## Executive Summary

**Total Fixes:** 22 applied, 5 deferred

### Impact by Severity

- ⚠️ High: 5
- ⚡ Medium: 11
- ℹ️ Low: 11

### Impact by Category

- Testing: 10
- Best Practices: 8
- Performance: 4
- Documentation: 5

## Applied Fixes

### packages/geo/src/geodesy/latlon-spherical.test.ts

#### test-description-format (ℹ️ Low)

**Lines 41, 287, 354, 392, 463, 985, 1116:** Renamed 7 short test titles to “should ...” sentences; this was not a full rewrite of all test names

**Change:** 7 lines modified

---

#### untested-edge-case (⚡ Medium)

**Lines 254-260:** Test the describeArguments circular-object catch path and verify it reports the invalid-point error rather than a JSON serialization error

**Change:** 7 lines modified

---

#### untested-edge-case (⚡ Medium)

**Lines 398-406:** Reject invalid toString formats, including D, DMS, empty string, toString, and constructor, using test.each

**Change:** 9 lines modified

---

#### test-description-format (ℹ️ Low)

**Lines 875-881:** Test names start with a capital ('Clairaut ...'); lowercase them

**Change:** 7 lines modified

---

#### untested-edge-case (ℹ️ Low)

**Lines 975-981:** Pin that areaOf leaves an open polygon unmodified (agent's original proposal asserted length+1, which was wrong; replaced with an unchanged-array assertion)

**Change:** 7 lines modified

---

#### untested-edge-case (⚡ Medium)

**Lines 994-1007:** Verify closed and open polygon areas match, area scales with radius squared, and closed input is not mutated

**Change:** 14 lines modified

---

#### untested-edge-case (⚡ Medium)

**Lines 1009-1022:** Cover south-pole enclosure and confirm a closed pole ring has the same area as its open ring

**Change:** 14 lines modified

---

#### untested-edge-case (ℹ️ Low)

**Lines 1134-1201:** Verify rhumb dateline west-to-east distance symmetry and the east-to-west dateline midpoint

**Change:** 11 lines modified

---

#### untested-edge-case (⚡ Medium)

**Lines 1190-1198:** Verify rhumbDestinationPoint normalises latitude after travelling past the north pole

**Change:** 9 lines modified

---

### packages/geo/src/geodesy/latlon-spherical.ts

#### missing-param/missing-returns (⚠️ High)

**Lines 28-345:** Add JSDoc for 9 module helpers, POINT_FORMATS, parse helpers, and related types; document initialFinalBearings as the initial bearing in each direction

**Change:** 80 lines modified

---

#### ts-best-practices-error-handling (ℹ️ Low)

**Lines 114-118:** Guard JSON.stringify in describeArguments with try/catch so circular or otherwise unserializable values still produce the intended invalid-point error

**Change:** 5 lines modified

---

#### ts-best-practices-duplication (⚡ Medium)

**Lines 287-976:** Extract duplicated haversine, rhumb-line, and cross-track calculations into shared helpers; retain intersection's original asin haversine form because the atan2 helper changed the last digit of the clamped-phi3 result

**Change:** 55 lines modified

---

#### todo-marker (⚡ Medium)

**Lines 296-302:** Merge and clean the pole-enclosure TODOs, correct the “intermittant” typo, move two long end-of-line comments, and remove two duplicate anti-meridian comments

**Change:** 8 lines modified

---

#### incorrect-doc (⚠️ High)

**Lines 346-449:** Correct the constructor example import and fence, metresTo* getter member names, sexagesimal spelling, and latitude/longitude alias documentation

**Change:** 35 lines modified

---

#### incorrect-doc (⚠️ High)

**Lines 454-1053:** Correct parse parameter syntax and the fromLocale reference, the distanceTo sqrt(1-a) formula, the rhumbDistanceTo example method and units, and related method documentation

**Change:** 52 lines modified

---

#### example-no-code-fence (⚡ Medium)

**Lines 498-1327:** Add fenced TypeScript examples to the 16 remaining methods, correct LatLon/bool/Object types, and document throws, NaN/null/zero returns, and the areaOf non-mutation guarantee

**Change:** 171 lines modified

---

#### ts-best-practices-function-size (⚡ Medium)

**Lines 523-620:** Extract initialFinalBearings from intersection

**Change:** 98 lines modified

---

#### ts-best-practices-duplicate-branches (ℹ️ Low)

**Lines 583-588:** Merge the two intersection return-null branches while preserving their distinct infinite-intersection and ambiguous-intersection conditions

**Change:** 6 lines modified

---

#### ts-best-practices-parameter-mutation (⚠️ High)

**Lines 969-1013:** Stop mutating the caller's polygon in areaOf by working on a copied ring instead of pushing and popping the input array

**Change:** 45 lines modified

---

#### ts-best-practices-function-size (⚡ Medium)

**Lines 969-1038:** Hoist isPoleEnclosedBy to module scope and cache the first bearing and loop bound

**Change:** 70 lines modified

---

#### ts-performance-tan-reuse (⚡ Medium)

**Lines 987-1001:** Reuse tan(phi/2) for adjacent vertices in areaOf; benchmarking was noisy and showed no measurable gain

**Change:** 15 lines modified

---

#### ts-best-practices-to-string-format (ℹ️ Low)

**Lines 1090-1101:** Remove the redundant dp default, use the module-level format Set, and remove the duplicate comment in toString

**Change:** 12 lines modified

---

## Deferred Fixes

The following fixes were reviewed but declined during this audit:

### packages/geo/src/geodesy/latlon-spherical.test.ts

#### property-based-opportunity (⚡ Medium)

**Lines 443-495:** Add fast-check property tests for distance symmetry, destination round-trip, toString/parse round-trip

---

### packages/geo/src/geodesy/latlon-spherical.ts

#### ts-best-practices-input-validation (⚠️ High)

**Lines 523-620:** Apply assertNumeric consistently across eight methods; deferred because this changes behavior and awaits a decision

---

#### ts-performance-haversine-reuse (ℹ️ Low)

**Lines 287-620:** Reuse sine terms in distanceTo; superseded by the applied haversineAngle helper

---

#### ts-performance-bearing-helper (ℹ️ Low)

**Lines 114-136:** Add an optional raw-bearing helper for isPoleEnclosedBy

---

#### ts-performance-comma-parser (ℹ️ Low)

**Lines 1-20:** Replace split with indexOf in parseCommaSeparatedPoint; deferred as a performance trade-off

---

## Verification

**Status:** ✅ Verified (Step 7/7): cd packages/geo; pnpm build OK; pnpm typecheck OK; pnpm test 2089/2089 passed; pnpm lint clean; pnpm format:check clean
