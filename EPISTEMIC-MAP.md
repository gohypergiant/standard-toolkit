# Epistemic Map

_Last updated: 2026-12-20 · 146 facts · 51 open questions · 280 assumptions · 19 risks · 5 resolved since tracking began_

This repository is currently **Assumption-Heavy**: 146 validated facts against 350 unresolved questions, assumptions, and risks. Most of what matters here is still unvalidated — treat this as the priority list before scaling.

## Facts (Known Known)

### EM-003 · Dependabot security alerts are enabled on the repository, but no...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
History (2026-12-03): known-unknown -> known-known — answered in the builder interview as alerts only
Evidence: `ARCHITECTURE.md:line 190 (section 7)`, `builder-interview:2026-12-03 dependency bot question` (2 refs)

Dependabot security alerts are enabled on the repository, but no automated dependency update pull requests are opened; the repo contains no Dependabot or Renovate config.

**Why it matters:** Alerts surface vulnerable dependencies, but nothing opens upgrade pull requests, so someone has to own triage and manual upgrades.

**Evidence notes:**
- `ARCHITECTURE.md:line 190 (section 7)` -- No Dependabot/Renovate config in the repo (Dependabot may be enabled in GitHub settings; security.yml skips Semgrep for dependabot[bot])
- `builder-interview:2026-12-03 dependency bot question` -- Answer was Alerts only

### EM-004 · The NPM_TOKEN used by the publish workflows is an organization...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `builder-interview:2026-12-03 npm token question` (1 ref)

The NPM_TOKEN used by the publish workflows is an organization automation token that organization admins can rotate, not a personal token.

**Why it matters:** Publishing does not depend on one person's npm account, but the new team still needs org admin contacts and a written rotation procedure.

**Evidence notes:**
- `builder-interview:2026-12-03 npm token question` -- Answer was Org automation token; the value was neither asked for nor recorded

### EM-005 · ARCHITECTURE.md and openspec/config.yaml say the package manager is...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Status: resolved — Resolved pending CI (2026-12-15): ARCHITECTURE.md, openspec/config.yaml and per-package ARCHITECTURE.md now defer to the root packageManager field; published packages no longer declare engines.pnpm (.changeset/drop-engines-pnpm.md); root enforces pnpm >=12 via devEngines.packageManager.
Evidence: `ARCHITECTURE.md:line 198`, `openspec/config.yaml:line 21`, `package.json:lines 29-34`, `pnpm-workspace.yaml:lines 6-25`, `.npmrc:lines 1-3`, `documentation/getting-started.md:step 2`, `packages/geo/package.json:line 21` (7 refs)

ARCHITECTURE.md and openspec/config.yaml say the package manager is pnpm 10.25, but package.json pins packageManager pnpm@12.21.0 with engines pnpm >=12 (after the chore/pnpm-11 and chore/pnpm-12 merges); the real pnpm settings (build-script allowlist, geodesy patch, overrides, linkWorkspacePackages, 16 GiB node heap) now live in pnpm-workspace.yaml and .npmrc holds only registry and fund. config.yaml is injected into every AI-generated OpenSpec artifact, so the stale version propagates into generated work, and the published packages still declare engines pnpm >=10.

**Why it matters:** A new team following the two canonical docs will target the wrong pnpm major and never learn that workspace-level pnpm settings (including the build-script allowlist) are in pnpm-workspace.yaml.

**Evidence notes:**
- `ARCHITECTURE.md:line 198` -- Local Setup says pnpm 10.25 (see packageManager)
- `openspec/config.yaml:line 21` -- Package manager: pnpm 10.25
- `package.json:lines 29-34` -- engines node >=24 and pnpm >=12; packageManager pnpm@12.21.0
- `pnpm-workspace.yaml:lines 6-25` -- overrides, patchedDependencies, linkWorkspacePackages, nodeOptions, allowBuilds (moved here from .npmrc and the package.json pnpm field in commit 21f1c0e7)
- `.npmrc:lines 1-3` -- only registry and fund=false remain
- `documentation/getting-started.md:step 2` -- says the repo pins pnpm in package.json packageManager and warns about stale corepack shims
- `packages/geo/package.json:line 21` -- engines pnpm >=10 (same in the other published packages)

### EM-006 · ARCHITECTURE.md says the Node version for all workflows comes from...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Status: resolved — Resolved pending CI (2026-12-15): all eight install workflows run actions/setup-node with node-version-file .nvmrc (24) before pnpm/setup, and ci.yml has a node-22-floor job running pnpm run test on Node 22.
Evidence: `ARCHITECTURE.md:line 180`, `.github/workflows/ci.yml:lines 29-34`, `.github/workflows/release.yml:lines 29-36`, `.nvmrc:line 1`, `package.json:line 30`, `packages/core/package.json:lines 16-19` (6 refs)

ARCHITECTURE.md says the Node version for all workflows comes from .nvmrc, but no workflow references .nvmrc, setup-node or a node-version (commit 28677ca1 replaced pnpm/action-setup plus setup-node with node-version-file .nvmrc by a single pnpm/setup@v3 step), so the Node version CI actually runs is not pinned in this repo; CI is a single ubuntu-latest job with no matrix, so the engines node >=22 that 21 workspace packages (published libraries and tooling) declare is never exercised.

**Why it matters:** Neither the Node 24 development floor nor the Node 22 consumer floor is provably tested by CI, so a Node-specific break in either direction would reach npm unnoticed.

**Evidence notes:**
- `ARCHITECTURE.md:line 180` -- Node version for all workflows comes from .nvmrc
- `.github/workflows/ci.yml:lines 29-34` -- only pnpm/setup@v3 with install false; no node-version or setup-node anywhere in .github/workflows
- `.github/workflows/release.yml:lines 29-36` -- same pnpm/setup@v3 step before publish
- `.nvmrc:line 1` -- contains 24
- `package.json:line 30` -- engines node >=24
- `packages/core/package.json:lines 16-19` -- published packages declare engines node >=22 and pnpm >=10

### EM-011 · The experimental time-box is stated inconsistently and enforced...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `.github/workflows/publish-experimental.yml:line 146`, `.github/workflows/experimental-age-tracker.yml:lines 76 and 86-89`, `.github/workflows/experimental-age-tracker.yml:lines 155-158`, `documentation/EXPERIMENTAL_RELEASE.md:lines 161-169`, `.github/PULL_REQUEST_TEMPLATE/experimental.md:line 9`, `documentation/EXPERIMENTAL_RELEASE.md:lines 112-116 and 234`, `.github/workflows/experimental-age-tracker.yml:lines 44-52 and 76-98` (7 refs)

The experimental time-box is stated inconsistently and enforced nowhere: the PR comment posted by publish-experimental.yml says a 2-week shelf life, while the age tracker sets a 28-day deadline and docs and the PR template say 1 month; the tracker only edits PR comments (per-PR errors are caught and ignored, so the job stays green) and no workflow deprecates or removes expired snapshot versions or dist-tags.

**Why it matters:** Consumers who read the 2-week warning and maintainers who rely on the 1-month rule disagree, and abandoned experimental snapshots stay installable from npm indefinitely.

**Evidence notes:**
- `.github/workflows/publish-experimental.yml:line 146` -- This is a proof-of-concept release with a 2-week shelf life
- `.github/workflows/experimental-age-tracker.yml:lines 76 and 86-89` -- deadline is publish date plus 28 days; overdue when age exceeds 27 days
- `.github/workflows/experimental-age-tracker.yml:lines 155-158` -- errors per PR are logged and the loop continues
- `documentation/EXPERIMENTAL_RELEASE.md:lines 161-169` -- 1 month maximum, 28 days, warns at 2, 3 and 4 weeks
- `.github/PULL_REQUEST_TEMPLATE/experimental.md:line 9` -- Time-box 1 month maximum
- `documentation/EXPERIMENTAL_RELEASE.md:lines 112-116 and 234` -- Days 0-13 / 14-20 / 21-27 / 28+ tiers; 'Extracts publish date from bot comment'
- `.github/workflows/experimental-age-tracker.yml:lines 44-52 and 76-98` -- Uses listWorkflowRuns for publish-experimental.yml; deadline 28 days; thresholds ageInDays > 27, >= 20, >= 13

### EM-016 · The geodesy@2.4.0 pnpm patch (wider UTM northing bounds and a...

Confidence: CONFIRMED
Category: product-user
Severity: high
First seen: 2026-12-03
Evidence: `patches/geodesy@2.4.0.patch:hunks in mgrs.js and utm.js`, `pnpm-workspace.yaml:lines 15-16`, `packages/geo/package.json:lines 7-10`, `packages/geo/tsdown.config.ts:line 27`, `packages/geo/CHANGELOG.md:line 36`, `packages/geo/src/coordinates/utm/parts.ts:lines 14-28`, `packages/geo/CHANGELOG.md:0.7.0 Patch Changes, line 36`, `packages/geo/src/coordinates/utm/parts.ts:lines 147-151`, `packages/geo/src/index.test.ts:lines 67-84` (9 refs)

The geodesy@2.4.0 pnpm patch (wider UTM northing bounds and a toFixed(12) latitude-band fix so 84N and 80S work) is a workspace-only patch that does not ship: @accelint/geo depends on geodesy ^2.4.0 and its tsdown build is unbundled, so consumers install an unpatched geodesy; geo compensates by returning ok false instead of throwing, which means in-repo tests and Storybook (patched) and consumer apps (unpatched) behave differently at the grid-edge latitudes.

**Why it matters:** Coordinate output at 84N and 80S that looks correct in this repo degrades to the placeholder for real consumers, and any new geodesy bump must keep the exact-version patch key in sync.

**Evidence notes:**
- `patches/geodesy@2.4.0.patch:hunks in mgrs.js and utm.js` -- latitude band uses lat.toFixed(12); northing limits changed from 9328094 and 1118414 to 9331738 and 1116914
- `pnpm-workspace.yaml:lines 15-16` -- patchedDependencies geodesy@2.4.0 applies only to this workspace install
- `packages/geo/package.json:lines 7-10` -- geodesy ^2.4.0 is a runtime dependency
- `packages/geo/tsdown.config.ts:line 27` -- unbundle true, so geodesy stays an external import
- `packages/geo/CHANGELOG.md:line 36` -- records that the patch is workspace-only and does not ship in the published package
- `packages/geo/src/coordinates/utm/parts.ts:lines 14-28` -- GRID_LATITUDE_MIN and MAX comments say they match the patched geodesy valid range
- `packages/geo/CHANGELOG.md:0.7.0 Patch Changes, line 36` -- patches/geodesy@2.4.0.patch, a workspace-only pnpm patch that does not ship in the published package
- `packages/geo/src/coordinates/utm/parts.ts:lines 147-151` -- catch comment says an unpatched geodesy at 84N throws, so the parts result is mapped to ok false
- `packages/geo/src/index.test.ts:lines 67-84` -- tests assert 84N and 80S convert without throwing, which only holds with the patch applied

### EM-025 · The documented beta exit sequence cannot work as written: after 'pnpm...

Confidence: CONFLICTING
Category: team-process
Severity: high
First seen: 2026-12-03
Evidence: `documentation/BETA_RELEASE.md:lines 112-127`, `.github/workflows/release-beta.yml:lines 30-35`, `documentation/BETA_RELEASE.md:lines 249-253`, `package.json:line 43`, `documentation/BETA_RELEASE.md:lines 112-126`, `documentation/BETA_RELEASE.md:line 249`, `documentation/BETA_RELEASE.md:line 134`, `documentation/workflows.md:line 7` (8 refs)

The documented beta exit sequence cannot work as written: after 'pnpm beta:exit' sets .changeset/pre.json to mode 'exit' and the branch is pushed, the Beta Release workflow's first gate fails any run whose mode is not 'pre' with tag 'beta', so the 'final version PR that removes -beta.N suffixes' that the guide tells the operator to wait for is never created by that workflow.

**Why it matters:** A TSC member following the runbook stalls at promotion and has to improvise (skip step 3 and let the main-branch release workflow do the versioning) with no documented fallback.

**Evidence notes:**
- `documentation/BETA_RELEASE.md:lines 112-127` -- Exit sets pre.json mode to exit, commit and push, then 'Wait for version PR to be created and merged'
- `.github/workflows/release-beta.yml:lines 30-35` -- Verify step exits 1 if MODE is not pre or TAG is not beta, and the workflow triggers on every push to beta/**
- `documentation/BETA_RELEASE.md:lines 249-253` -- Troubleshooting lists "Prerelease mode is 'exit'" as an error state, contradicting step 3 of the exit sequence
- `package.json:line 43` -- beta:exit is pnpm changeset pre exit
- `documentation/BETA_RELEASE.md:lines 112-126` -- beta:exit sets mode exit, then step 3 expects the beta workflow to create a final version PR
- `documentation/BETA_RELEASE.md:line 249` -- troubleshooting treats Prerelease mode is exit, expected pre as an already-exited state
- `documentation/BETA_RELEASE.md:line 134` -- git push origin main
- `documentation/workflows.md:line 7` -- Changes are NEVER done directly on main

### EM-026 · Beta promotion tells the operator to merge the beta branch into main...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `documentation/BETA_RELEASE.md:lines 129-146`, `documentation/workflows.md:lines 7-9`, `.github/workflows/release.yml:lines 3-5`, `builder-interview:2026-12-03 branch protection question` (4 refs)

Beta promotion tells the operator to merge the beta branch into main locally and run 'git push origin main', which contradicts the workflow rule that changes are never made directly on main; the merge also carries .changeset/pre.json (mode 'exit') onto main, where release.yml then versions and publishes @latest, and although the repo does not record branch protection, the builder interview states that direct pushes to main are blocked, so the step would fail as written unless the operator has a bypass.

**Why it matters:** The only documented path from beta to stable depends on a direct push to main that either violates the stated process or fails under branch protection nobody has written down.

**Evidence notes:**
- `documentation/BETA_RELEASE.md:lines 129-146` -- git checkout main, git merge beta/v10.0, git push origin main; 'Stable versions are ALWAYS published from the main branch'
- `documentation/workflows.md:lines 7-9` -- Changes are NEVER done directly on main; branch off and get peer review
- `.github/workflows/release.yml:lines 3-5` -- Release workflow fires on every push to main and runs changesets/action with NPM_TOKEN
- `builder-interview:2026-12-03 branch protection question` -- Answer was Fully enforced, including blocked direct pushes

### EM-028 · The experimental guide says 'No Changesets Required' and that...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `documentation/EXPERIMENTAL_RELEASE.md:lines 171-176 and 178-184`, `.github/workflows/publish-experimental.yml:lines 45-54 and 87-101`, `openspec/changes/beta-experimental-releases/specs/experimental-workflow/spec.md:lines 56-61`, `documentation/EXPERIMENTAL_RELEASE.md:lines 171-176`, `.github/workflows/publish-experimental.yml:lines 45-54`, `documentation/EXPERIMENTAL_RELEASE.md:lines 47-49`, `documentation/EXPERIMENTAL_RELEASE.md:lines 8 and 198-203`, `.github/workflows/publish-experimental.yml:lines 72-76 and 87-90`, `.changeset/config.json:lines 1-15`, `ARCHITECTURE.md:line 173` (10 refs)

The experimental guide says 'No Changesets Required' and that snapshots are version-by-main-plus-timestamp, but the publish workflow aborts when no .changeset/*.md file exists (its own comment says changesets v3 exits 1 when nothing is versioned) and publishes only packages that have a pending changeset, which on a branch cut from main includes unrelated pending changesets, not just the 1-3 packages the guide says to focus on.

**Why it matters:** Operators following the guide hit a failing workflow, and once they add a changeset the blast radius (which packages get published to npm) is set by whatever changesets are pending, not by their intent.

**Evidence notes:**
- `documentation/EXPERIMENTAL_RELEASE.md:lines 171-176 and 178-184` -- No .changeset/*.md files needed; keep experiments to 1-3 packages
- `.github/workflows/publish-experimental.yml:lines 45-54 and 87-101` -- Verify changesets exist step fails with 'no changesets found'; changeset version --snapshot then changeset publish
- `openspec/changes/beta-experimental-releases/specs/experimental-workflow/spec.md:lines 56-61` -- Requirement: No changesets required; publishes with no .changeset/*.md files
- `documentation/EXPERIMENTAL_RELEASE.md:lines 171-176` -- No Changesets Required: No .changeset/*.md files needed
- `.github/workflows/publish-experimental.yml:lines 45-54` -- fails with 'no changesets found in .changeset/' and tells the user to run pnpm changeset
- `documentation/EXPERIMENTAL_RELEASE.md:lines 47-49` -- quality gates must pass include Types pass (no TypeScript errors)
- `documentation/EXPERIMENTAL_RELEASE.md:lines 8 and 198-203` -- version format X.Y.Z-experimental-feature-timestamp
- `.github/workflows/publish-experimental.yml:lines 72-76 and 87-90` -- build and lint only, then changeset version --snapshot with the feature name
- `.changeset/config.json:lines 1-15` -- no snapshot or prereleaseTemplate settings
- `ARCHITECTURE.md:line 173` -- agrees with the workflow that missing changesets are guarded

### EM-029 · Experimental quality gates are documented as 'build + types + lint',...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `documentation/EXPERIMENTAL_RELEASE.md:lines 47-50 and 79`, `.github/workflows/publish-experimental.yml:lines 72-76`, `.github/workflows/ci.yml:lines 42-57`, `AGENTS.md:line 64` (4 refs)

Experimental quality gates are documented as 'build + types + lint', but the publish workflow runs only 'pnpm run build' and 'pnpm run lint'; no type-check step exists, and for design-toolkit and map-toolkit the build (tsdown) does not type-check, so an experimental snapshot of those packages can publish with type errors. The main CI workflow also runs no per-package tsc.

**Why it matters:** The stated minimum bar for experimental and review gating on types is not what actually runs, so type regressions in the two flagship packages can reach npm unnoticed.

**Evidence notes:**
- `documentation/EXPERIMENTAL_RELEASE.md:lines 47-50 and 79` -- Types pass (no TypeScript errors) listed as a must-pass gate; workflow described as build + types + lint
- `.github/workflows/publish-experimental.yml:lines 72-76` -- Only Build all packages and Lint steps before publish
- `.github/workflows/ci.yml:lines 42-57` -- Steps are build, format:check, lint, lint:fs, lint:deps, lint:rac, lint:package, typecheck:scripts, test; no tsc over packages
- `AGENTS.md:line 64` -- pnpm run build is not a type gate for design-toolkit or map-toolkit

### EM-030 · The experimental version format documented as...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `documentation/EXPERIMENTAL_RELEASE.md:lines 8, 80, 195 and 206`, `.changeset/config.json:lines 1-15`, `.github/workflows/publish-experimental.yml:lines 87-94` (3 refs)

The experimental version format documented as X.Y.Z-experimental-<feature>-<timestamp> (derived from the current main version) is not configured anywhere: .changeset/config.json has no snapshot options and the workflow just runs 'changeset version --snapshot <feature>', which by changesets default produces 0.0.0-<feature>-<timestamp> (changesets default behavior from outside knowledge, not executed here), so the install and 'grep experimental-<feature>' instructions in the guide would not match.

**Why it matters:** Consumers and tooling relying on the documented version string or semver-style ranges for experimental builds would be wrong.

**Evidence notes:**
- `documentation/EXPERIMENTAL_RELEASE.md:lines 8, 80, 195 and 206` -- Version format and base-version claims, plus npm view ... | grep experimental-<feature>
- `.changeset/config.json:lines 1-15` -- No snapshot or useCalculatedVersion key
- `.github/workflows/publish-experimental.yml:lines 87-94` -- pnpm changeset version --snapshot with only the feature name

### EM-031 · Several process documents carry stale or broken references:...

Confidence: CONFLICTING
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `documentation/workflows.md:line 17`, `documentation/getting-started.md:lines 4 and 12-15`, `.github/PULL_REQUEST_TEMPLATE/experimental.md:lines 10 and 106`, `documentation/BETA_RELEASE.md:line 226`, `package.json:line 51` (5 refs)

Several process documents carry stale or broken references: workflows.md links ../.github/CODEOWNERS.md (the file is .github/CODEOWNERS), getting-started.md links [engine version](package.json) relative to documentation/, the experimental PR template points to docs/EXPERIMENTAL_RELEASE.md (the folder is documentation/) and is only reachable with a ?template= query string the guide never mentions, getting-started tells people to set commit.template to ~/.gitmessage although the template lives at .github/.gitmessage, and the beta guide names a non-existent script changeset:publish-beta (the script is changeset:release-beta).

**Why it matters:** New contributors and agents following links or commands hit dead ends, and the beta and experimental PR template is likely never applied.

**Evidence notes:**
- `documentation/workflows.md:line 17` -- Link to ../.github/CODEOWNERS.md
- `documentation/getting-started.md:lines 4 and 12-15` -- Relative link to package.json and git config --global commit.template ~/.gitmessage
- `.github/PULL_REQUEST_TEMPLATE/experimental.md:lines 10 and 106` -- Refers to docs/EXPERIMENTAL_RELEASE.md and ../docs/EXPERIMENTAL_RELEASE.md
- `documentation/BETA_RELEASE.md:line 226` -- Publish packages: changeset:publish-beta
- `package.json:line 51` -- Actual script is changeset:release-beta

### EM-034 · Code ownership is a single catch-all rule assigning three individual...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `.github/CODEOWNERS:lines 4-7`, `CONTRIBUTING.md:lines 23-31`, `documentation/workflows.md:line 17`, `.github/CODEOWNERS:git history and shortlog` (4 refs)

Code ownership is a single catch-all rule assigning three individual users (brandonjpierce, belsrc, devindavies) to every file, with no teams and no per-package owners, while CONTRIBUTING names a five-person Technical Steering Committee that overlaps by only two logins (three TSC members, ArrayKnight, switzerb and shadyendless, are not owners; devindavies is an owner but not on the TSC); the file's own comment says 'Starting off simple and broad', and workflows.md still implies that 'some areas' have specific owners.

**Why it matters:** Review routing, governance authority and the real knowledge holders are three different, only partly overlapping sets of people, so a taking-over team cannot tell who must approve changes to which package.

**Evidence notes:**
- `.github/CODEOWNERS:lines 4-7` -- Starting off simple and broad; * @brandonjpierce @belsrc @devindavies
- `CONTRIBUTING.md:lines 23-31` -- TSC members: ArrayKnight, belsrc, switzerb, shadyendless, brandonjpierce
- `documentation/workflows.md:line 17` -- Some areas might have code owners assigned requiring specific people to review
- `.github/CODEOWNERS:git history and shortlog` -- git shortlog for the last 6 months shows the top committers are mostly not listed as owners or TSC members (only a few commits from the TSC listed in CONTRIBUTING)

### EM-035 · Branch protection on main is enforced with required reviews and...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
History (2026-12-03): unknown-known -> known-known — the builder interview answered that main protection is fully enforced
Evidence: `documentation/workflows.md:lines 7-17`, `.github/CODEOWNERS:line 7`, `documentation/BETA_RELEASE.md:lines 129-135`, `builder-interview:2026-12-03 branch protection question` (4 refs)

Branch protection on main is enforced with required reviews and required status checks, and direct pushes are blocked, according to the builder interview; no file in the repo records these settings.

**Why it matters:** The documented review rules hold for main, but a new team must read the GitHub settings to learn which checks are required, and the interview did not cover beta or experimental branches.

**Evidence notes:**
- `documentation/workflows.md:lines 7-17` -- Never directly on main; another contributor must approve; code owners may be required
- `.github/CODEOWNERS:line 7` -- Ownership rule exists but required-review settings are outside the repo
- `documentation/BETA_RELEASE.md:lines 129-135` -- Procedure pushes directly to main, so protection is either absent or bypassed by the TSC
- `builder-interview:2026-12-03 branch protection question` -- Answer was Fully enforced

### EM-037 · workflows.md lists 'Testing coverage thresholds' as a quality gate,...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `documentation/workflows.md:lines 10-14`, `tooling/vitest-config/no-dom.js:lines 19-30`, `tooling/vitest-config/README.md:lines 160-176` (3 refs)

workflows.md lists 'Testing coverage thresholds' as a quality gate, but no coverage thresholds are configured: the shared vitest config enables istanbul coverage with passWithNoTests true and no thresholds block, and the 80 percent thresholds appear only as an example in the vitest-config README.

**Why it matters:** Coverage can fall or tests can be absent without failing CI, contrary to what contributors are told.

**Evidence notes:**
- `documentation/workflows.md:lines 10-14` -- Quality gates include testing coverage thresholds
- `tooling/vitest-config/no-dom.js:lines 19-30` -- coverage enabled with reporters only; passWithNoTests true; no thresholds
- `tooling/vitest-config/README.md:lines 160-176` -- thresholds of 80 shown only as a consumer example

### EM-038 · The bug report issue form requires choosing affected packages from a...

Confidence: CONFLICTING
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `.github/ISSUE_TEMPLATE/bug_report.yml:lines 82-100`, `pnpm-workspace.yaml:lines 1-4` (2 refs)

The bug report issue form requires choosing affected packages from a hard-coded list of 11 packages (constants, converters, core, formatters, geo, math, ntds, predicates, temporal, web-worker, websocket) while the workspace has 22 published packages, so reports against design-toolkit, map-toolkit, design-foundation, icons, bus, logger, stream, dataset, hotkey-manager and others can only be filed as 'Don't known / other'.

**Why it matters:** Issue triage loses the package signal for the two flagship UI packages, which are the ones consumers file most bugs against.

**Evidence notes:**
- `.github/ISSUE_TEMPLATE/bug_report.yml:lines 82-100` -- required multi-select dropdown with 11 packages plus Don't known / other
- `pnpm-workspace.yaml:lines 1-4` -- Workspace includes packages/* (22 package directories under packages/)

### EM-039 · Stable publishing is fully automatic and bot-driven: every push to...

Confidence: INFERRED
Category: team-process
Severity: high
First seen: 2026-12-03
Evidence: `.github/workflows/release.yml:lines 3-5 and 37-54`, `package.json:lines 50-52`, `documentation/workflows.md:lines 53-55`, `.changeset/config.json:lines 7-14` (4 refs)

Stable publishing is fully automatic and bot-driven: every push to main runs changesets/action, which opens or updates a 'Changeset Action: Version Packages + Publish' PR, and merging that PR runs build, publishes with NPM_TOKEN and regenerates constellation-tracker; the human docs only say 'See the GitHub Actions' and never describe this flow, who merges the release PR, how to hotfix or roll back, or who owns the NPM_TOKEN secret.

**Why it matters:** A new team cannot ship, hotfix or deprecate a bad version, or rotate the npm credential, from the docs alone.

**Evidence notes:**
- `.github/workflows/release.yml:lines 3-5 and 37-54` -- Push to main; .npmrc from secrets.NPM_TOKEN; changesets/action with publish-script changeset:release and version-script changeset:version
- `package.json:lines 50-52` -- changeset:release builds then publishes; changeset:version runs changeset version then constellation-tracker
- `documentation/workflows.md:lines 53-55` -- Pipelines section is just 'See the GitHub Actions'
- `.changeset/config.json:lines 7-14` -- access public, baseBranch main, no fixed or linked groups, so each package versions independently

### EM-043 · components.md tells agents to hand-add every new component to...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `.agents/components.md:lines 135, 145, 152, 164-172 and 213`, `packages/design-toolkit/src/index.ts:lines 12-14`, `AGENTS.md:line 55` (3 refs)

components.md tells agents to hand-add every new component to src/index.ts (steps 5 and 6 of the creation recipes, the Package Exports section and the quality checklist), but design-toolkit's src/index.ts is generated ('THIS IS A GENERATED FILE. DO NOT ALTER DIRECTLY.') and root AGENTS.md says to run pnpm indexer instead, so an agent following the component guide would be overwritten or violate the repo rule.

**Why it matters:** Two instruction layers given to the same AI assistants conflict on a generated artifact, producing churn or lint and format regeneration diffs on every new component.

**Evidence notes:**
- `.agents/components.md:lines 135, 145, 152, 164-172 and 213` -- Export: Add to src/index.ts; ALL components export from /src/index.ts; checklist Exported from src/index.ts
- `packages/design-toolkit/src/index.ts:lines 12-14` -- THIS IS A GENERATED FILE. DO NOT ALTER DIRECTLY.
- `AGENTS.md:line 55` -- Do not hand-edit generated root src/index.ts barrels; run pnpm indexer

### EM-044 · The component-authoring and alias guides have drifted from the code:...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `.agents/components.md:lines 78-96, 105-114, 121-125 and 134`, `packages/design-toolkit/src/components/button/index.tsx:lines 12-23`, `.agents/ecosystem.md:lines 7-64`, `packages/design-toolkit/src/index.ts:exports section`, `documentation/prompts/agents-optimization.md:lines 1-17` (5 refs)

The component-authoring and alias guides have drifted from the code: components.md examples use ButtonStyles and MenuStylesDefaults (which do not exist; real components use CSS Modules with clsx), import IconProvider from '../icon/provider' (the file is icon/context.tsx), import from the 'react-aria-components' barrel (real code uses subpath imports like react-aria-components/Button), and omit the per-component *.docs.mdx files; ecosystem.md's alias table lacks ten exported design-toolkit components (Carousel, Gantt, Stepper, Video, Audio, MediaControls, FloatingCard, StatusIndicator, Lines, DeferredCollection).

**Why it matters:** Agents generating components from these guides produce code that does not compile or does not match the repo's real patterns, and consumers' assistants never learn about newer components.

**Evidence notes:**
- `.agents/components.md:lines 78-96, 105-114, 121-125 and 134` -- useContextProps from react-aria-components; ButtonStyles(...); ../icon/provider; MenuStylesDefaults; contradictory styles.module.css step
- `packages/design-toolkit/src/components/button/index.tsx:lines 12-23` -- Imports react-aria-components/Button and /slots, IconProvider from ../icon/context, and styles.module.css
- `.agents/ecosystem.md:lines 7-64` -- Alias table has no entries for the ten components listed
- `packages/design-toolkit/src/index.ts:exports section` -- Carousel, Gantt, Stepper, Video, Audio, MediaControls, FloatingCard, StatusIndicator, Lines and DeferredCollection are all exported
- `documentation/prompts/agents-optimization.md:lines 1-17` -- Guides were LLM-compacted with only a 'double check examples' note

### EM-047 · The in-flight change table-option-passthrough no longer describes...

Confidence: CONFLICTING
Category: team-process
Severity: high
First seen: 2026-12-03
Evidence: `openspec/changes/table-option-passthrough/tasks.md:lines 11-15`, `openspec/changes/table-option-passthrough/tasks.md:lines 21-22, 28-31, 37-38, 44-45`, `packages/design-toolkit/src/components/table/types.ts:lines 306-321`, `packages/design-toolkit/src/components/table/index.tsx:lines 431-437`, `packages/design-toolkit/CHANGELOG.md:lines 11-15`, `openspec/changes/table-option-passthrough/tasks.md:lines 13-14 and 21`, `openspec/changes/table-option-passthrough/tasks.md:lines 5 and 76`, `packages/design-toolkit/src/components/table/index.tsx:lines 172, 219 and 432-436`, `packages/design-toolkit/src/components/table/types.ts:line 321`, `openspec/changes/table-option-passthrough/design.md:line 48` (10 refs)

The in-flight change table-option-passthrough no longer describes what shipped. Tasks 1.1-1.5 are checked off (including creating engine-option-keys.ts with ENGINE_OPTION_KEYS and splitEngineOptions and wiring them into index.tsx), but no such file or symbol exists anywhere in design-toolkit. What landed (commit d7a921ca, released as a minor in design-toolkit 12.0.0) is a single nested configOptions prop spread into useTable, not the flat engine-option passthrough with DOM-prop splitting that the proposal, design and spec specify. Slices 2-5 (tasks 2.1 to 5.2) are unchecked and the change was never archived.

**Why it matters:** A new team reading the change would believe a flat TanStack option passthrough exists; the real public API is configOptions, so the spec, the remaining task list and the planned docs cannot be trusted as a description of Table.

**Evidence notes:**
- `openspec/changes/table-option-passthrough/tasks.md:lines 11-15` -- 1.1-1.5 marked [x]; 1.3 requires private engine-option-keys.ts and 1.4 wires splitEngineOptions into index.tsx
- `openspec/changes/table-option-passthrough/tasks.md:lines 21-22, 28-31, 37-38, 44-45` -- 2.1, 2.2, 3.1-3.4, 4.1, 4.2, 5.1, 5.2 all unchecked
- `packages/design-toolkit/src/components/table/types.ts:lines 306-321` -- configOptions?: Partial<Omit<TableOptions<TableFeatures, T>, 'mergeOptions'>>; no EngineOptions type, no key map
- `packages/design-toolkit/src/components/table/index.tsx:lines 431-437` -- useTable({ enableRowSelection: true, enableRowPinning: true, ...configOptions, getRowId, ... }); no splitEngineOptions call
- `packages/design-toolkit/CHANGELOG.md:lines 11-15` -- d7a921c Minor Changes entry: Adds a configOptions prop to Table (not available with children)
- `openspec/changes/table-option-passthrough/tasks.md:lines 13-14 and 21` -- 1.3 and 1.4 marked [x] naming engine-option-keys.ts and splitEngineOptions, 2.1 unchecked
- `openspec/changes/table-option-passthrough/tasks.md:lines 5 and 76` -- Open Questions 1-3 in design.md are not resolved
- `packages/design-toolkit/src/components/table/index.tsx:lines 172, 219 and 432-436` -- configOptions prop spread into useTable before owned values, no splitEngineOptions in repo
- `packages/design-toolkit/src/components/table/types.ts:line 321` -- configOptions?: Partial<Omit<TableOptions<TableFeatures, T>, 'mergeOptions'>>
- `openspec/changes/table-option-passthrough/design.md:line 48` -- uncommitted WIP adds hiddenKebabMenuIds, but index.tsx already ships it

### EM-050 · add-select-cascade/tasks.md is stale. It reports drag-and-drop...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `openspec/changes/add-select-cascade/tasks.md:lines 5-6 and 18-23`, `packages/design-toolkit/src/hooks/use-tree/actions/index.ts:lines 167-226`, `packages/design-toolkit/CHANGELOG.md:line 288`, `packages/design-toolkit/src/components/tree/tree.docs.mdx:line 239`, `openspec/changes/add-select-cascade/proposal.md:lines 247-263` (5 refs)

add-select-cascade/tasks.md is stale. It reports drag-and-drop cascade sync (tasks 2.8-2.10), JSDoc (5.6), user docs (5.7) and the changeset (5.8) as not done, and 9 of 12 component tests skipped, yet all of that landed in PR 975: moveAfter, moveBefore and moveInto call syncParentsAfterMove when selectionCascade is on, tree.docs.mdx documents selectionCascade, the design-toolkit CHANGELOG carries the 7042d56 entry, and tree-cascade.test.tsx has 9 cases and no skip markers. The file uses emoji bullets rather than checkboxes, so checkbox-based tooling reports 0 of 0 tasks. The proposal's three Open Questions were never marked resolved.

**Why it matters:** Anyone trusting the task list would redo shipped work or believe the drag-and-drop path is broken.

**Evidence notes:**
- `openspec/changes/add-select-cascade/tasks.md:lines 5-6 and 18-23` -- Phases Remaining: 2 (drag-and-drop), 5 (documentation); Remaining Work lists 2.8-2.10, 5.4, 5.6, 5.7, 5.8 as not done
- `packages/design-toolkit/src/hooks/use-tree/actions/index.ts:lines 167-226` -- moveAfter/moveBefore/moveInto call cache.syncParentsAfterMove when selectionCascade is true
- `packages/design-toolkit/CHANGELOG.md:line 288` -- 7042d56 entry mentions automatic cascade state synchronization after drag-and-drop operations
- `packages/design-toolkit/src/components/tree/tree.docs.mdx:line 239` -- documents cascade selection mode via selectionCascade: true
- `openspec/changes/add-select-cascade/proposal.md:lines 247-263` -- Open Questions 1-3 (selectAll, onSelectionChange keys, drag-and-drop) still phrased as undecided

### EM-052 · Three of the four in-flight changes already shipped but were never...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `openspec/specs/INDEX.md:lines 5-23`, `packages/design-toolkit/CHANGELOG.md:line 288`, `packages/design-foundation/CHANGELOG.md:lines 17-20`, `.github/workflows/release-beta.yml:lines 1-6`, `openspec/changes/beta-experimental-releases/tasks.md:task checkboxes` (5 refs)

Three of the four in-flight changes already shipped but were never archived: add-select-cascade (PR 975, 2026-04-15), refactor-light-dark-css (commit 38bc7151, 2026-04-22) and beta-experimental-releases (PR 1000, 2026-05-22). More than six months later their delta specs (cascade-selection, css-light-dark-tokens, beta-workflow, experimental-workflow, age-tracking) are absent from openspec/specs and INDEX.md. The fourth, table-option-passthrough, shipped under a different design. beta-experimental-releases still shows 37 unchecked tasks beside 54 checked ones.

**Why it matters:** The spec library under-represents shipped behavior, and the unarchived changes mislead anyone treating openspec/changes as the list of work still open.

**Evidence notes:**
- `openspec/specs/INDEX.md:lines 5-23` -- 19 capabilities listed; none of the five delta capabilities from the in-flight changes
- `packages/design-toolkit/CHANGELOG.md:line 288` -- cascade selection shipped (7042d56)
- `packages/design-foundation/CHANGELOG.md:lines 17-20` -- 3.2.0 shipped light-dark tokens (38bc715)
- `.github/workflows/release-beta.yml:lines 1-6` -- beta release workflow from the beta-experimental-releases change is live
- `openspec/changes/beta-experimental-releases/tasks.md:task checkboxes` -- 37 unchecked and 54 checked

### EM-054 · The age tracker thresholds differ from the spec, tasks and docs....

Confidence: CONFLICTING
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `openspec/changes/beta-experimental-releases/specs/age-tracking/spec.md:lines 56-70`, `.github/workflows/experimental-age-tracker.yml:lines 86-96`, `openspec/changes/beta-experimental-releases/tasks.md:lines 102 and 128-129` (3 refs)

The age tracker thresholds differ from the spec, tasks and docs. Spec, task 7.8 and EXPERIMENTAL_RELEASE.md define Active 0-13, Approaching 14-20, Urgent 21-27 and Overdue 28+ days; experimental-age-tracker.yml switches at day 13 (labelled Active with a clock emoji) and day 20 (Approaching deadline), flags Overdue above 27, and has no Urgent tier at all. Validation tasks 9.3 and 9.4 expect Approaching and Urgent statuses and were never run.

**Why it matters:** Experiment owners get warnings at different days and with different labels than the published policy promises.

**Evidence notes:**
- `openspec/changes/beta-experimental-releases/specs/age-tracking/spec.md:lines 56-70` -- four tiers: 0-13, 14-20, 21-27, 28+ including Urgent
- `.github/workflows/experimental-age-tracker.yml:lines 86-96` -- ageInDays > 27 overdue; >= 20 Approaching deadline; >= 13 Active; no Urgent branch
- `openspec/changes/beta-experimental-releases/tasks.md:lines 102 and 128-129` -- 7.8 checked with the four-tier scheme; 9.3 and 9.4 expect Approaching and Urgent, unchecked

### EM-058 · specs/INDEX.md is in sync with the disk: its 19 rows match the 19...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `openspec/specs/INDEX.md:line 9`, `openspec/specs/INDEX.md:lines 5, 8 and 10-14` (2 refs)

specs/INDEX.md is in sync with the disk: its 19 rows match the 19 spec directories exactly, with no missing, extra or renamed capabilities. Two defects remain: row 9 (density-variant-type) writes cozy | compact | crammed with unescaped pipes, which splits the markdown table cell, and seven rows (api-doc-generation, coordinate-grid-layers and the five docs-* capabilities) have an empty Last touched by column, so their originating change is not recorded.

**Why it matters:** The index can be trusted for what exists, but one row renders wrongly and provenance for seven capabilities is unknown.

**Evidence notes:**
- `openspec/specs/INDEX.md:line 9` -- unescaped pipes inside the purpose cell
- `openspec/specs/INDEX.md:lines 5, 8 and 10-14` -- Last touched by empty for api-doc-generation, coordinate-grid-layers and docs-*

### EM-059 · The api-doc-generation spec points at the wrong output root and the...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `openspec/specs/api-doc-generation/spec.md:lines 13-19`, `apps/docs/.index.json:lines 168, 1196, 1451`, `scripts/validate-docs-index.js:lines 1-12`, `ARCHITECTURE.md:line 53` (4 refs)

The api-doc-generation spec points at the wrong output root and the docs tracking index is stale. The spec writes docs to apps/docs/content/{section}/..., but the real docs live under apps/docs/content/docs/{section}/. 37 of the 140 entries in apps/docs/.index.json name doc files that do not exist (29 use the legacy path without docs/), and one entry has a glob source (packages/ntds/src/core/*.tsx). AGENTS.md tells agents to check .index.json before creating or moving docs, and scripts/validate-docs-index.js that would flag this is not wired into package.json scripts, CI or lefthook (ARCHITECTURE.md only lists it).

**Why it matters:** The index agents are told to consult is about a quarter wrong, so doc generation can duplicate or misplace pages without any check failing.

**Evidence notes:**
- `openspec/specs/api-doc-generation/spec.md:lines 13-19` -- outputDir default apps/docs/content; docs written to {outputDir}/{section}/{package-name}/
- `apps/docs/.index.json:lines 168, 1196, 1451` -- entries pointing at missing doc paths and a glob source path
- `scripts/validate-docs-index.js:lines 1-12` -- validator for orphaned docs and missing sources; not referenced by scripts or workflows
- `ARCHITECTURE.md:line 53` -- lists validate-docs-index.js under scripts without a CI hook

### EM-060 · The package-to-section mapping hardcoded in the api-doc-generation...

Confidence: CONFLICTING
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `openspec/specs/api-doc-generation/spec.md:lines 29-39 and 89-91`, `.agents/skills/accelint-api-docs/SKILL.md:line 124`, `packages/postcss-tailwind-css-modules/package.json:line 2`, `apps/docs/.index.json:lines 1451 and 1777-1778` (4 refs)

The package-to-section mapping hardcoded in the api-doc-generation spec and in the accelint-api-docs skill no longer matches the repo. Both map postcss-tailwind-css-modules to tooling/, but the package lives in packages/ and its docs are in content/docs/packages/. The lists omit converters, stream, stream-devtools, constellation-tracker and turbo-filter (stream and stream-devtools have no docs at all), and the web-worker package is documented under a folder named worker. The spec's hyphenated-name scenario also expects an /api/ subdirectory (tooling/postcss-tailwind-css-modules/api/) that its own requirement forbids.

**Why it matters:** Running the skill from the spec's rules would create docs in the wrong section for postcss-tailwind-css-modules and leave new packages unmapped.

**Evidence notes:**
- `openspec/specs/api-doc-generation/spec.md:lines 29-39 and 89-91` -- explicit package lists; hyphenated scenario path ends in /api/
- `.agents/skills/accelint-api-docs/SKILL.md:line 124` -- postcss-tailwind-css-modules mapped to tooling/
- `packages/postcss-tailwind-css-modules/package.json:line 2` -- package lives under packages/, not tooling/
- `apps/docs/.index.json:lines 1451 and 1777-1778` -- index expects docs/tooling/postcss-tailwind-css-modules.mdx (missing); web-worker source documented in a worker folder

### EM-061 · The spec says generated docs links must exclude file extensions, but...

Confidence: CONFLICTING
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `openspec/specs/api-doc-generation/spec.md:lines 157-159`, `apps/docs/content/docs/toolkits/map-toolkit/cursor-coordinates.mdx:lines 289-291` (2 refs)

The spec says generated docs links must exclude file extensions, but the generated API pages are full of extension-bearing relative links: about 704 relative links ending in .md or .mdx across 197 of 228 mdx pages (for example ../viewport/index.md). Whether fumadocs resolves them is not verified.

**Why it matters:** If these links do not resolve in the built docs site, a large share of cross-references in the API reference would be dead.

**Evidence notes:**
- `openspec/specs/api-doc-generation/spec.md:lines 157-159` -- Links exclude file extensions; MUST NOT include the .mdx extension
- `apps/docs/content/docs/toolkits/map-toolkit/cursor-coordinates.mdx:lines 289-291` -- links to ../viewport/index.md and ../deckgl/base-map/events.md

### EM-064 · @accelint/eslint-config has zero in-repo consumers (no workspace...

Confidence: INFERRED
Category: business-scope
Severity: low
First seen: 2026-12-03
Evidence: `package.json:lines 7-13`, `tooling/eslint-config/package.json:lines 3, 8-13, 20`, `tooling/eslint-config/catalog-info.yaml:line 23`, `tooling/eslint-config/README.md:lines 7 and 29-31`, `apps/docs/content/docs/tooling/eslint-config/index.mdx:line 7` (5 refs)

@accelint/eslint-config has zero in-repo consumers (no workspace package.json depends on it, only docs and catalog files mention it), yet it is still a public npm package at 0.1.4 that ships no config at all (files list is only catalog-info, CHANGELOG, package.json, README; no exports) while its package.json description and catalog-info (lifecycle production) still present it as the shared ESLint config. Whether and when to npm-deprecate it is left open ('may be deprecated in a future release').

**Why it matters:** Anyone following the install instructions gets an empty package and the catalog advertises it as production; the new team must decide to npm-deprecate or remove it.

**Evidence notes:**
- `package.json:lines 7-13` -- root devDependencies list biome-config, constellation-tracker, smeegl, turbo-filter, typescript-config; no eslint-config. A grep of every workspace package.json finds the name only in tooling/eslint-config/package.json itself
- `tooling/eslint-config/package.json:lines 3, 8-13, 20` -- description says shared eslint configuration; files whitelist has no config file; private false
- `tooling/eslint-config/catalog-info.yaml:line 23` -- lifecycle production
- `tooling/eslint-config/README.md:lines 7 and 29-31` -- package is a placeholder; may be deprecated in a future release
- `apps/docs/content/docs/tooling/eslint-config/index.mdx:line 7` -- docs frontmatter deprecated true, so docs and package metadata disagree on status

### EM-066 · The programmatic smeegl() export (./lib) ignores its out parameter:...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `tooling/smeegl/src/lib.ts:lines 30 and 38-44`, `tooling/smeegl/package.json:line 31`, `tooling/smeegl/test/utils/find-common-base-path.test.ts:whole file` (3 refs)

The programmatic smeegl() export (./lib) ignores its out parameter: outOpt defaults to an empty string and outputPath is computed with ??, which never falls through on an empty string, so outputArgResolved is dead code unless the caller also passes outOpt. No in-repo caller or test exercises lib.ts.

**Why it matters:** Programmatic users passing only an out path get an empty output path (spreet is invoked with a missing target) and the bug has never been caught.

**Evidence notes:**
- `tooling/smeegl/src/lib.ts:lines 30 and 38-44` -- outOpt = '' default; const outputPath = outOpt ?? outputArgResolved
- `tooling/smeegl/package.json:line 31` -- ./lib is a published export entry
- `tooling/smeegl/test/utils/find-common-base-path.test.ts:whole file` -- only test file in the package; nothing covers lib.ts

### EM-067 · smeegl has a single test file (find-common-base-path) against about...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `tooling/smeegl/test/utils/find-common-base-path.test.ts:whole file`, `tooling/smeegl/coverage/coverage-summary.json:keys of the summary`, `tooling/smeegl/test/setup.ts:lines 12-16`, `tooling/smeegl/vitest.config.js:lines 12-14` (4 refs)

smeegl has a single test file (find-common-base-path) against about 16 other modules that exec spreet, write files and template React code. The local coverage summary reports about 89 percent lines only because the shared config counts just files loaded by tests, and test/setup.ts is a no-op that vitest.config.js never registers.

**Why it matters:** Changes to spritesheet or React generation have no regression net, and the headline coverage number overstates safety.

**Evidence notes:**
- `tooling/smeegl/test/utils/find-common-base-path.test.ts:whole file` -- the only test
- `tooling/smeegl/coverage/coverage-summary.json:keys of the summary` -- local gitignored artifact; lists total plus only src/utils/find-common-base-path.ts, lines pct 89.47
- `tooling/smeegl/test/setup.ts:lines 12-16` -- afterEach with a no-op body
- `tooling/smeegl/vitest.config.js:lines 12-14` -- re-exports the no-dom base config with no setupFiles

### EM-069 · Sprite naming does not match its docs and has no uniqueness guard....

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `tooling/smeegl/README.md:lines 244-247 and 302`, `tooling/smeegl/README.md:line 136`, `tooling/smeegl/src/utils/copy-sprites-to-temp-directory.ts:lines 56-61 and 65-72`, `tooling/smeegl/src/utils/duplicate-file.ts:line 28`, `tooling/smeegl/src/utils/generate-constants-file.ts:lines 25-29`, `apps/docs/content/docs/tooling/smeegl/index.mdx:lines 120-121` (6 refs)

Sprite naming does not match its docs and has no uniqueness guard. README and docs say separators and spaces become underscores and index keys are snake_case (with X_A2_2112 style constants), but the code lowercases and replaces / and spaces with hyphens (the README's own sample JSON shows hyphenated keys), removes only the empty pair () rather than parentheses, and handles only forward slashes. Collisions after normalization, 32-bit crc32 collisions under --crc, and names that are not valid identifiers after upper-casing (for example a leading digit) are not detected: duplicateFile silently overwrites and the constants file would redeclare.

**Why it matters:** ntds relies on stable unique ids (--crc DEC); a collision or any change to normalization silently drops or renames icons, and the documented key format is wrong.

**Evidence notes:**
- `tooling/smeegl/README.md:lines 244-247 and 302` -- says underscore replacement and SNAKE_CASE index properties; example constant X_A2_2112
- `tooling/smeegl/README.md:line 136` -- sample index JSON uses the hyphenated key arrow-down
- `tooling/smeegl/src/utils/copy-sprites-to-temp-directory.ts:lines 56-61 and 65-72` -- toLowerCase, / and space replaced with hyphen, only () removed; crc32 of the file name used as the index name with no collision check
- `tooling/smeegl/src/utils/duplicate-file.ts:line 28` -- copyFile into the temp dir overwrites an existing target silently
- `tooling/smeegl/src/utils/generate-constants-file.ts:lines 25-29` -- export const NAME built by uppercasing and swapping hyphen for underscore, no identifier validation
- `apps/docs/content/docs/tooling/smeegl/index.mdx:lines 120-121` -- docs repeat the underscore and snake_case claim

### EM-072 · constellation-tracker only refreshes package/version when it...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `tooling/constellation-tracker/src/get-catalog-info.ts:lines 29-35 and 37-39`, `tooling/constellation-tracker/src/main.ts:lines 81-105`, `tooling/constellation-tracker/src/utils/catalog-info-template.ts:lines 65-69`, `package.json:lines 52 and 60`, `tooling/eslint-config/catalog-info.yaml:line 23`, `tooling/constellation-tracker/README.md:lines 26-34` (6 refs)

constellation-tracker only refreshes package/version when it regenerates the file. With an existing catalog-info.yaml and no --regenerate, getCatalogInfo returns the parsed YAML unchanged and main rewrites only the Dependencies description block and spec.dependsOn (and the zero-dependency branch does not clear a previously written block). The repo always runs it with --regenerate via changeset:version, which rebuilds every file from package.json plus a template hard-coding type library and lifecycle production, so hand edits are overwritten and a deprecated package such as eslint-config is still catalogued as production. The README instead suggests a lefthook pre-commit run without --regenerate.

**Why it matters:** Catalog freshness depends on the stable release script passing --regenerate, and manual catalog tweaks (lifecycle, extra annotations) are lost at the next stable release.

**Evidence notes:**
- `tooling/constellation-tracker/src/get-catalog-info.ts:lines 29-35 and 37-39` -- existing file and no regenerate returns parse() output as is
- `tooling/constellation-tracker/src/main.ts:lines 81-105` -- only description and dependsOn are modified; length 0 branch just reports no dependencies
- `tooling/constellation-tracker/src/utils/catalog-info-template.ts:lines 65-69` -- spec type library and lifecycle production hard-coded
- `package.json:lines 52 and 60` -- changeset:version runs constellation-tracker with --regenerate
- `tooling/eslint-config/catalog-info.yaml:line 23` -- deprecated placeholder still listed as production
- `tooling/constellation-tracker/README.md:lines 26-34` -- recommends lefthook pre-commit usage of the plain command

### EM-073 · Three published workspace packages sit outside the tracker loop....

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream/package.json:line 4`, `packages/stream/catalog-info.yaml:line 19`, `packages/stream-devtools/package.json:line 4`, `packages/stream-devtools/catalog-info.yaml:line 20`, `packages/hotkey-manager/package.json:scripts block starting line 92`, `turbo.json:lines 36-38`, `tooling/constellation-tracker/src/validate-package.ts:lines 32-52` (7 refs)

Three published workspace packages sit outside the tracker loop. hotkey-manager has no catalog-info.yaml, title, owner or subPath and no constellation-tracker script; stream and stream-devtools have catalog files but no script, so their recorded versions are stale (stream catalog 0.1.0 vs package.json 0.3.1; stream-devtools 0.1.0 vs 2.0.1). Turbo only runs the task in packages that define the script, and validatePackage would exit 1 if the script were added without the custom fields.

**Why it matters:** Constellation shows wrong or missing dependency data for these packages, and dependents' dependsOn versions are read from those stale catalog files.

**Evidence notes:**
- `packages/stream/package.json:line 4` -- version 0.3.1
- `packages/stream/catalog-info.yaml:line 19` -- package/version 0.1.0
- `packages/stream-devtools/package.json:line 4` -- version 2.0.1
- `packages/stream-devtools/catalog-info.yaml:line 20` -- package/version 0.1.0
- `packages/hotkey-manager/package.json:scripts block starting line 92` -- no constellation-tracker entry; no owner, title or subPath fields
- `turbo.json:lines 36-38` -- constellation-tracker task has cache false and no filters
- `tooling/constellation-tracker/src/validate-package.ts:lines 32-52` -- exits 1 when title, description, subPath or owner is missing

### EM-076 · ARCHITECTURE.md says the root catalog-info.yaml is regenerated by...

Confidence: CONFLICTING
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `ARCHITECTURE.md:lines 55 and 171`, `catalog-info.yaml:lines 5, 14 and 26`, `package.json:lines 1-6 and 60`, `tooling/constellation-tracker/src/validate-package.ts:lines 32-52` (4 refs)

ARCHITECTURE.md says the root catalog-info.yaml is regenerated by constellation-tracker on version, but the root package is not part of the tracker run: root package.json has no title, subPath or owner (validatePackage would exit 1), turbo runs the task only in workspace packages, and the root catalog file has a hand-written shape (name standard-toolkit, a view-url annotation, owner group:default/hypergiant, no package/version).

**Why it matters:** Root catalog metadata is edited by hand and can drift, and the docs promise automation that does not exist for that file.

**Evidence notes:**
- `ARCHITECTURE.md:lines 55 and 171` -- claims the root catalog-info.yaml is regenerated by constellation-tracker on version
- `catalog-info.yaml:lines 5, 14 and 26` -- name standard-toolkit, backstage.io/view-url annotation, owner group:default/hypergiant
- `package.json:lines 1-6 and 60` -- no title, subPath or owner fields; script delegates to turbo run
- `tooling/constellation-tracker/src/validate-package.ts:lines 32-52` -- required custom fields

### EM-079 · The vitest-config README does not match the code. Its mock example...

Confidence: CONFLICTING
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `tooling/vitest-config/README.md:lines 190-194`, `tooling/vitest-config/mocks/broadcast-channel.ts:lines 33 and 92`, `tooling/vitest-config/README.md:line 33`, `tooling/vitest-config/dom.js:lines 12-23`, `packages/bus/vitest.config.js:line 23`, `tooling/vitest-config/no-dom.js:lines 28-31` (6 refs)

The vitest-config README does not match the code. Its mock example imports BroadcastChannelMock, which does not exist (the module exports mockBroadcastChannel and resetMockBroadcastChannel); it says the dom config includes a DOM environment but dom.js sets none, so every consumer sets environment jsdom itself and must install jsdom (not a dependency of vitest-config); and its base config listing omits mockReset true.

**Why it matters:** Copy-pasting the README gives an import error or a test environment without a DOM, slowing any external adopter.

**Evidence notes:**
- `tooling/vitest-config/README.md:lines 190-194` -- imports BroadcastChannelMock and assigns it to global.BroadcastChannel
- `tooling/vitest-config/mocks/broadcast-channel.ts:lines 33 and 92` -- actual exports are mockBroadcastChannel and resetMockBroadcastChannel
- `tooling/vitest-config/README.md:line 33` -- dom config described as including a DOM environment
- `tooling/vitest-config/dom.js:lines 12-23` -- only adds the React plugin to the base config; no environment
- `packages/bus/vitest.config.js:line 23` -- consumer sets environment jsdom itself
- `tooling/vitest-config/no-dom.js:lines 28-31` -- clearMocks, mockReset and restoreMocks all true; README listing omits mockReset

### EM-082 · turbo-filter is published (private false, bin entry, version 0.0.1,...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `tooling/turbo-filter/package.json:lines 7-15 and 23`, `tooling/turbo-filter/index.mjs:lines 1, 15-18, 27 and 68`, `tooling/turbo-filter/readme.md:lines 35-37` (3 refs)

turbo-filter is published (private false, bin entry, version 0.0.1, no CHANGELOG, no files whitelist) but the modules it imports (prompts, yaml, zx) and the turbo it shells out to are all devDependencies, and its #!/usr/bin/env zx shebang needs zx on PATH. It only works from the workspace root (it reads pnpm-workspace.yaml relative to cwd), and it swallows turbo's exit code via .nothrow(). The README lists supporting other workspace types as a future improvement.

**Why it matters:** It works in this repo through the root devDependency, but an npm consumer gets a bin that cannot resolve its imports, and failed turbo runs look successful.

**Evidence notes:**
- `tooling/turbo-filter/package.json:lines 7-15 and 23` -- bin entry; prompts, yaml, zx and turbo under devDependencies; private false
- `tooling/turbo-filter/index.mjs:lines 1, 15-18, 27 and 68` -- zx shebang, imports, relative pnpm-workspace.yaml read, exec with nothrow
- `tooling/turbo-filter/readme.md:lines 35-37` -- potential future improvements lists other workspace types

### EM-086 · apps/docs/.index.json is largely stale: 37 of 140 entries point at...

Confidence: CONFLICTING
Category: team-process
Severity: high
First seen: 2026-12-03
Evidence: `apps/docs/.index.json:lines 166-172`, `apps/docs/.index.json:lines 537-538`, `apps/docs/.index.json:line 1196`, `scripts/validate-docs-index.js:lines 49-53 and 56-70`, `ARCHITECTURE.md:line 126` (5 refs)

apps/docs/.index.json is largely stale: 37 of 140 entries point at doc files that do not exist (28 use the old apps/docs/content/<section>/ layout without the docs/ segment, 8 point at renamed or flattened pages under content/docs, and 1 points at a path inside packages/design-toolkit/src), one source is a glob, and 125 of the 228 pages on disk are not in the index (every design-toolkit page, all of core, dataset, ntds). Seven core rows also carry visibly made-up sequential-hex doc_sha values such as a1b2c3d4e5f6..., and 58 of 140 rows have T00:00:00.000Z timestamps, so parts of the index look hand-written rather than tool-generated.

**Why it matters:** A team that relies on the index (as AGENTS.md and the accelint-api-docs skill instruct) to find which doc covers which source will be given dead paths, and the drift tracking that ARCHITECTURE.md describes does not currently work.

**Evidence notes:**
- `apps/docs/.index.json:lines 166-172` -- core concat entry: doc is apps/docs/content/packages/core/array/concat/index.mdx (does not exist; real page is content/docs/packages/core/array/concat.mdx) and doc_sha is the placeholder c1d2e3f4a5b6c7d8e9f0...
- `apps/docs/.index.json:lines 537-538` -- design-toolkit menu doc is packages/design-toolkit/src/components/menu/index.md, a file in the source tree that does not exist
- `apps/docs/.index.json:line 1196` -- source is the glob packages/ntds/src/core/*.tsx, not a real file; the validator warns Source missing
- `scripts/validate-docs-index.js:lines 49-53 and 56-70` -- missing doc is an error (exit 2) and docs on disk absent from the index are warnings; both fire today (37 errors, about 125 orphans by my scripted run of the same logic)
- `ARCHITECTURE.md:line 126` -- claims .index.json maps package source files to doc pages for drift tracking

### EM-087 · The validator checks only three things (indexed doc exists, indexed...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `scripts/validate-docs-index.js:lines 36-70`, `openspec/specs/api-doc-generation/spec.md:lines 141-143`, `apps/docs/.index.json:entry for packages/bus/src/index.ts` (3 refs)

The validator checks only three things (indexed doc exists, indexed source exists, disk doc is in the index). It never compares source_sha or doc_sha, never checks entities against real exports, and never checks that each package has any entries, so changed sources and uncovered packages pass silently: 38 of 139 indexed source files now hash differently from their recorded source_sha (some may be header or format-only changes), and stream, stream-devtools and 53 of 59 design-toolkit components have no index entries at all.

**Why it matters:** Docs can silently describe an older version of an API and a new package can ship with zero docs coverage without any signal.

**Evidence notes:**
- `scripts/validate-docs-index.js:lines 36-70` -- loop does fs.existsSync on source and doc, then orphan scan; no hash comparison or export check
- `openspec/specs/api-doc-generation/spec.md:lines 141-143` -- spec requires it be possible to determine staleness by comparing source_sha values; data is stored but no tool does the comparison
- `apps/docs/.index.json:entry for packages/bus/src/index.ts` -- recorded source_sha differs from git hash-object of the current file (one of 38 mismatches)

### EM-088 · 614 of 818 relative links inside content pages do not resolve to an...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `apps/docs/content/docs/packages/core/array/map.mdx:line 99`, `apps/docs/content/docs/toolkits/map-toolkit/index.mdx:line 84`, `apps/docs/package.json:scripts block` (3 refs)

614 of 818 relative links inside content pages do not resolve to an existing file by file-relative resolution (all 169 in core, 131 of 145 in design-toolkit, 77 of 78 in geo, all 40 in logger). Pages were generated as <name>/index.mdx, later flattened to <name>.mdx, and the Related links were not rewritten; map-toolkit pages also use the wrong ../ depth to reach packages/.

**Why it matters:** Most cross-references between reference pages lead to dead links and nothing in the build catches it.

**Evidence notes:**
- `apps/docs/content/docs/packages/core/array/map.mdx:line 99` -- links to ../filter/index.md but the page is apps/docs/content/docs/packages/core/array/filter.mdx
- `apps/docs/content/docs/toolkits/map-toolkit/index.mdx:line 84` -- links to ../packages/bus/index.mdx which resolves to toolkits/packages/bus/index.mdx
- `apps/docs/package.json:scripts block` -- no link-check step; next build does not validate content links

### EM-089 · The bus docs tell consumers to import useBus from the package root...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `apps/docs/content/docs/packages/bus/index.mdx:lines 44 and 280`, `apps/docs/content/docs/packages/bus/react.mdx:line 14`, `packages/bus/src/index.ts:lines 17-32`, `packages/bus/README.md:line 167` (4 refs)

The bus docs tell consumers to import useBus from the package root ('@accelint/bus'), but the root barrel exports only Broadcast, constants and types; the React hooks live at '@accelint/bus/react'.

**Why it matters:** Copy-pasting the docs' primary React example fails to compile, on the package every map-toolkit consumer depends on.

**Evidence notes:**
- `apps/docs/content/docs/packages/bus/index.mdx:lines 44 and 280` -- import { useBus, Payload } from '@accelint/bus'
- `apps/docs/content/docs/packages/bus/react.mdx:line 14` -- same root import for useBus
- `packages/bus/src/index.ts:lines 17-32` -- exports Broadcast, CONNECTION_EVENT_TYPES, DEFAULT_CONFIG, DEFAULT_TARGET and types only; no useBus
- `packages/bus/README.md:line 167` -- README correctly imports useBus from '@accelint/bus/react'

### EM-090 · The map-toolkit DeckGL overview 'Drawing Shapes' example uses an API...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `apps/docs/content/docs/toolkits/map-toolkit/deckgl/index.mdx:lines 143-161`, `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/types.ts:lines 76-87 and 92-103`, `packages/map-toolkit/src/deckgl/shapes/index.ts:lines 17-19` (3 refs)

The map-toolkit DeckGL overview 'Drawing Shapes' example uses an API that does not exist: useDrawShape is shown returning { mode, setMode, shapes } and DrawShapeLayer is given a mode prop, while the real hook returns { drawingState, draw, cancel, isDrawing, activeShapeType } and DrawShapeLayer takes only id, mapId and unit. The hook is also imported from a subpath that does not export it (it is exported from the shapes barrel).

**Why it matters:** Integrators following the docs will write drawing UI against an invented API and only discover it at compile time.

**Evidence notes:**
- `apps/docs/content/docs/toolkits/map-toolkit/deckgl/index.mdx:lines 143-161` -- const { mode, setMode, shapes } = useDrawShape(MAP_ID); <DrawShapeLayer id="drawing" mode={mode} />; setMode('drawPolygon')
- `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/types.ts:lines 76-87 and 92-103` -- UseDrawShapeReturn has drawingState/draw/cancel/isDrawing/activeShapeType; DrawShapeLayerProps has id, mapId, unit
- `packages/map-toolkit/src/deckgl/shapes/index.ts:lines 17-19` -- useDrawShape exported from the shapes barrel, not from draw-shape-layer/index.tsx

### EM-091 · The map-toolkit DeckGL landing page and the toolkit overview...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `apps/docs/content/docs/toolkits/map-toolkit/deckgl/index.mdx:lines 48-80`, `apps/docs/content/docs/toolkits/map-toolkit/deckgl:directory listing`, `apps/docs/content/docs/toolkits/map-toolkit/index.mdx:line 23`, `packages/map-toolkit/src/deckgl:directory listing` (4 refs)

The map-toolkit DeckGL landing page and the toolkit overview advertise symbol layers, grid layers (GARS, MGRS), shapes, widgets and extensions with links, but the deckgl content folder contains only base-map, measurement-layer and saved-viewports pages; none of the linked symbol-layer, text-layer, grid-layers, shapes, widgets or extensions pages exist.

**Why it matters:** The largest and most complex part of map-toolkit has an overview that promises documentation that is not there.

**Evidence notes:**
- `apps/docs/content/docs/toolkits/map-toolkit/deckgl/index.mdx:lines 48-80` -- links to ./symbol-layer.mdx, ./extensions/index.mdx, ./grid-layers/index.mdx, ./shapes/index.mdx, ./widgets/index.mdx and children
- `apps/docs/content/docs/toolkits/map-toolkit/deckgl:directory listing` -- base-map.mdx, index.mdx, measurement-layer.mdx, saved-viewports.mdx, meta.json only
- `apps/docs/content/docs/toolkits/map-toolkit/index.mdx:line 23` -- Visualization Layers - Symbol layers, grid layers (GARS, MGRS), and shape drawing
- `packages/map-toolkit/src/deckgl:directory listing` -- extensions, grid-layers, shapes, symbol-layer, text-layer, widgets all exist in source

### EM-093 · 15 of the 59 design-toolkit components have no page in the docs site:...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components:directory listing`, `apps/docs/content/docs/toolkits/design-toolkit/components:directory listing`, `apps/docs/.index.json:lines 497-537` (3 refs)

15 of the 59 design-toolkit components have no page in the docs site: classification-badge, classification-banner, clock, coordinate-field, deferred-collection, details-list, flashcard, gantt, hotkey, kanban, lines, options, query-builder, video, view-stack.

**Why it matters:** Complex components such as gantt, kanban and query-builder are exactly where consumers most need reference docs, and only Storybook covers them.

**Evidence notes:**
- `packages/design-toolkit/src/components:directory listing` -- 59 component directories
- `apps/docs/content/docs/toolkits/design-toolkit/components:directory listing` -- 44 entries; none of the 15 names above present
- `apps/docs/.index.json:lines 497-537` -- only 6 design-toolkit components (badge, button, checkbox, icon, input, menu) are indexed at all, so coverage is invisible to the validator

### EM-095 · The generated sitemap.xml contains only two URLs (/ and /docs) and no...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `apps/docs/src/app/sitemap.ts:lines 11-19`, `apps/docs/.next/server/app/sitemap.xml.body:whole file (local build output, gitignored)`, `apps/docs/public/robots.txt:lines 4-6`, `apps/docs/source.config.ts:lines 1-23` (4 refs)

The generated sitemap.xml contains only two URLs (/ and /docs) and no lastmod: sitemap.ts skips every page whose type is not 'docs', which excludes all fumadocs pages, and the lastModified read is behind a ts-expect-error with no last-modified plugin configured.

**Why it matters:** Search engines are given a sitemap without any reference page, so discoverability depends on link crawling alone; the local build output should be re-checked against production.

**Evidence notes:**
- `apps/docs/src/app/sitemap.ts:lines 11-19` -- if (page.type !== 'docs') return; then // @ts-expect-error and await page.data.load() for lastModified
- `apps/docs/.next/server/app/sitemap.xml.body:whole file (local build output, gitignored)` -- only <loc>https://standard-toolkit.accelint.io/</loc> and /docs, zero lastmod, despite 228 doc pages
- `apps/docs/public/robots.txt:lines 4-6` -- points crawlers at the sitemap
- `apps/docs/source.config.ts:lines 1-23` -- no lastModified plugin configured

### EM-096 · Open Graph image URLs are built against http://localhost:3000 in...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `apps/docs/src/app/docs/[[...slug]]/page.tsx:lines 55-70`, `apps/docs/.turbo/turbo-build.log:repeated warning near the end of the log`, `apps/docs/.next/server/app/docs.html:og image meta tag (local build output)` (3 refs)

Open Graph image URLs are built against http://localhost:3000 in production builds because metadataBase is never set; the build prints a warning for it and the prerendered HTML contains og:image content="http://localhost:3000/og/docs/image.png". shared.ts defines baseUrl but it is used only by the sitemap.

**Why it matters:** Link previews on Slack, social or chat for any docs URL point at a localhost image and render broken.

**Evidence notes:**
- `apps/docs/src/app/docs/[[...slug]]/page.tsx:lines 55-70` -- generateMetadata sets openGraph.images to a relative /og/docs/... URL; no metadataBase anywhere in src
- `apps/docs/.turbo/turbo-build.log:repeated warning near the end of the log` -- metadataBase property in metadata export is not set ... using http://localhost:3000
- `apps/docs/.next/server/app/docs.html:og image meta tag (local build output)` -- content=http://localhost:3000/og/docs/image.png

### EM-097 · The 'view on GitHub' link on every docs page is wrong: it points at...

Confidence: CONFLICTING
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `apps/docs/src/app/docs/[[...slug]]/page.tsx:line 36`, `apps/docs/src/lib/shared.ts:lines 10-14`, `openspec/specs/docs-website-foundation/spec.md:lines 91 and 95` (3 refs)

The 'view on GitHub' link on every docs page is wrong: it points at blob/main/content/docs/<page.path> instead of apps/docs/content/docs/<page.path>, and the foundation spec's Edit-on-GitHub requirement (editOnGithub prop, path apps/docs/content/...) was not implemented as specified.

**Why it matters:** Contributors clicking through to fix a doc land on a 404, which discourages the doc fixes the site most needs.

**Evidence notes:**
- `apps/docs/src/app/docs/[[...slug]]/page.tsx:line 36` -- githubUrl=.../blob/${gitConfig.branch}/content/docs/${page.path} with no apps/docs prefix
- `apps/docs/src/lib/shared.ts:lines 10-14` -- gitConfig hard-codes user gohypergiant, repo standard-toolkit, branch main
- `openspec/specs/docs-website-foundation/spec.md:lines 91 and 95` -- requires editOnGithub and navigation to apps/docs/content/{page.file.path}

### EM-100 · The docs-homepage, docs-styling, docs-navigation,...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `openspec/specs/docs-homepage/spec.md:lines 13-35 and 73-81`, `apps/docs/src/app/(home)/page.tsx:lines 1-16`, `openspec/specs/docs-styling/spec.md:lines 111-131`, `apps/docs/src/app/global.css:lines 1-12`, `openspec/specs/docs-website-foundation/spec.md:lines 11 and 31`, `apps/docs/src/lib/source.ts:lines 1-12`, `apps/docs/package.json:line 9` (7 refs)

The docs-homepage, docs-styling, docs-navigation, docs-website-foundation and docs-content-structure specs describe a different app than the one in the repo. The site was recreated from the stock Fumadocs template in the doc skill RFC commit (#1020): the home page is Hello World (spec: hero, 27-package grid, search, design-toolkit tokens), global.css is 12 lines (spec: @layer components.l3 outline overrides in apps/docs/app/globals.css), the source loader is src/lib/source.ts (spec: src/utils/source.ts), the content root is content/docs (spec: apps/docs/content), Getting Started is a single file (spec: a getting-started/ folder), and the fumadocs-ui dependency is aliased to @fumadocs/base-ui at ^16.11 (spec: v16.9.2).

**Why it matters:** A new team reading openspec/specs will plan work against requirements that were never built or were discarded in the rewrite, and the specs give no signal of which is which.

**Evidence notes:**
- `openspec/specs/docs-homepage/spec.md:lines 13-35 and 73-81` -- requires hero, all 27 packages grid, homepage search, design-toolkit tokens
- `apps/docs/src/app/(home)/page.tsx:lines 1-16` -- Hello World page with a link to /docs
- `openspec/specs/docs-styling/spec.md:lines 111-131` -- requires @layer components.l3 and changes only apps/docs/app/globals.css
- `apps/docs/src/app/global.css:lines 1-12` -- three imports plus scrollbar-gutter tweaks; no layer or outline overrides
- `openspec/specs/docs-website-foundation/spec.md:lines 11 and 31` -- fumadocs v16.9.2 and src/utils/source.ts
- `apps/docs/src/lib/source.ts:lines 1-12` -- the loader actually lives at src/lib/source.ts
- `apps/docs/package.json:line 9` -- fumadocs-ui is aliased to npm:@fumadocs/base-ui@^16.11.5, not the v16.9.2 named by the spec

### EM-101 · The api-doc-generation spec and the accelint-api-docs skill default...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `openspec/specs/api-doc-generation/spec.md:lines 9-15`, `.agents/skills/accelint-api-docs/SKILL.md:lines 107 and 132-146`, `apps/docs/source.config.ts:line 7`, `AGENTS.md:line 45` (4 refs)

The api-doc-generation spec and the accelint-api-docs skill default their output to apps/docs/content, but the site reads apps/docs/content/docs. The skill carries a workaround note for it, and the index mixes both layouts (28 old-layout rows). Running the skill with defaults creates the parallel doc tree that AGENTS.md forbids.

**Why it matters:** The next run of the doc skill by someone who misses the workaround note writes pages Fumadocs never serves.

**Evidence notes:**
- `openspec/specs/api-doc-generation/spec.md:lines 9-15` -- outputDir default is apps/docs/content
- `.agents/skills/accelint-api-docs/SKILL.md:lines 107 and 132-146` -- default outputDir apps/docs/content, plus a common-scenario warning to use apps/docs/content/docs/{section} when the index shows it
- `apps/docs/source.config.ts:line 7` -- dir: 'content/docs'
- `AGENTS.md:line 45` -- do not create parallel documentation trees

### EM-102 · ADR 001 chose TypeDoc plus Docusaurus and lists FumaDocs under...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `documentation/adrs/001-documentation-tool.md:lines 29-31 and 42`, `apps/docs/package.json:dependencies`, `packages/websocket/typedoc.mjs:lines 13-16`, `apps/docs/package.json:lines 7-9`, `packages/design-toolkit/typedoc.mjs:lines 12-15`, `ARCHITECTURE.md:line 126` (6 refs)

ADR 001 chose TypeDoc plus Docusaurus and lists FumaDocs under Disqualifier 'One developer', yet the shipped site is Fumadocs and no ADR supersedes it; 18 packages still carry typedoc.mjs configs although no root script or dependency runs TypeDoc.

**Why it matters:** The recorded decision rationale is the opposite of what was built, so the reasons for choosing Fumadocs (and its one-developer risk) are not written down anywhere.

**Evidence notes:**
- `documentation/adrs/001-documentation-tool.md:lines 29-31 and 42` -- Recommendation TypeDoc + Docusaurus; FumaDocs row disqualified for one developer
- `apps/docs/package.json:dependencies` -- fumadocs-core, fumadocs-mdx, fumadocs-ui
- `packages/websocket/typedoc.mjs:lines 13-16` -- typedoc config exists but is not referenced by root package.json scripts
- `apps/docs/package.json:lines 7-9` -- Depends on fumadocs-core, fumadocs-mdx and fumadocs-ui
- `packages/design-toolkit/typedoc.mjs:lines 12-15` -- Stub config that only sets a name; typedoc is not in package.json
- `ARCHITECTURE.md:line 126` -- API reference site is Fumadocs plus Next.js 16 under apps/docs

### EM-110 · Determinism levers that are actually enforced for visual tests:...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `apps/next/vitest.config.js:lines 66-75`, `apps/next/src/visual-regression/vitest/setup.ts:lines 24-36`, `packages/design-foundation/src/index.css:lines 16-17`, `packages/design-foundation/src/tokens/tokens.css:line 212` (4 refs)

Determinism levers that are actually enforced for visual tests: headless Chromium at a fixed 1280x720 viewport with deviceScaleFactor 1, all CSS animation/transition durations forced to 0s via an injected style, Roboto Flex/Mono bundled through @fontsource instead of system fonts, and 'server-only' aliased to a mock. Baselines live beside each feature in __screenshots__/<file>/<name>-chromium-linux.png.

**Why it matters:** These are the only controls keeping pixel diffs stable; anything outside them (fallback fonts, GPU/rasterizer differences) is uncontrolled.

**Evidence notes:**
- `apps/next/vitest.config.js:lines 66-75` -- headless chromium, deviceScaleFactor 1, viewport 1280x720
- `apps/next/src/visual-regression/vitest/setup.ts:lines 24-36` -- injects style forcing animation and transition durations to 0s
- `packages/design-foundation/src/index.css:lines 16-17` -- imports @fontsource-variable/roboto-flex and roboto-mono
- `packages/design-foundation/src/tokens/tokens.css:line 212` -- --font-primary is 'Roboto Flex', sans-serif so the generic fallback still uses runner system fonts

### EM-127 · cacheComponents is enabled (with reactStrictMode), and the code...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `apps/next/next.config.ts:lines 20-21`, `apps/next/app/stream/sse/route.ts:lines 13-17`, `apps/next/app/stream/events/route.ts:lines 13-18` (3 refs)

cacheComponents is enabled (with reactStrictMode), and the code records its consequence: route handlers cannot use segment config such as 'export const dynamic', so the SSE demo routes become dynamic by reading the request URL.

**Why it matters:** New routes or pages in this app must be written for partial prerendering rules (Suspense around dynamic data) or the production build and MemLab/integration pages will fail.

**Evidence notes:**
- `apps/next/next.config.ts:lines 20-21` -- cacheComponents: true; reactStrictMode: true
- `apps/next/app/stream/sse/route.ts:lines 13-17` -- Reading the request URL makes the handler dynamic; segment config is rejected under cacheComponents
- `apps/next/app/stream/events/route.ts:lines 13-18` -- same note for the merged event feed

### EM-134 · coord.utm() and coord.mgrs() throw RangeError for coordinates that...

Confidence: INFERRED
Category: product-user
Severity: high
First seen: 2026-12-03
Evidence: `packages/geo/src/coordinates/utm/system.ts:lines 59-67`, `packages/geo/src/coordinates/mgrs/system.ts:lines 69-77`, `packages/geo/src/index.test.ts:lines 482-490` (3 refs)

coord.utm() and coord.mgrs() throw RangeError for coordinates that createCoordinate reports as valid: latitude above 84 or below -80 (including the poles) and longitude exactly +180 (-180 works). The parts API returns ok:false for the same inputs; the throw is the deliberate legacy toFormat contract, and no test asserts it.

**Why it matters:** Any UI formatting valid user input near the poles or the +180 meridian needs its own try/catch or isGridProjectable guard, and the README only documents the no-throw guarantee for the parts API.

**Evidence notes:**
- `packages/geo/src/coordinates/utm/system.ts:lines 59-67` -- throws RangeError 'cannot be represented in UTM' when toUtmParts is not ok
- `packages/geo/src/coordinates/mgrs/system.ts:lines 69-77` -- same throw for MGRS; comment says the legacy toFormat contract throws
- `packages/geo/src/index.test.ts:lines 482-490` -- 90 N, 90 S, 180 E and 180 W are asserted valid; no toThrow assertion exists in this file

### EM-139 · In this package 'bearing' means two unrelated things: the N/S/E/W...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/geo/src/coordinates/latlon/internal/index.ts:lines 21-31`, `packages/geo/src/coordinates/latlon/internal/pipes/fix-bearings.ts:lines 25-35`, `packages/geo/src/geodesy/bearing.ts:lines 5-8 and 48`, `packages/geo/src/coordinates/latlon/internal/ordinal.ts:lines 46 and 79`, `openspec/specs/coordinate-formatting/spec.md:lines 261-262` (5 refs)

In this package 'bearing' means two unrelated things: the N/S/E/W hemisphere letter in the lat/lon parser (BEARINGS, fixBearings, errors like 'Bearing (E) conflicts with negative number' and 'Too many bearings') and the 0-360 degree azimuth returned by geodesy bearing(). 'Ordinal' (getOrdinal, withOrdinal) and 'Compass' are further names for the hemisphere letter, with getHemisphere the newer typed name.

**Why it matters:** End users see 'bearing' in parser errors for what navigators call a hemisphere, and new code or specs that say 'bearing' must state which meaning they use; the root barrel exports both senses.

**Evidence notes:**
- `packages/geo/src/coordinates/latlon/internal/index.ts:lines 21-31` -- Bearings are the consistent/explicit identifiers of directionality of a coordinate component
- `packages/geo/src/coordinates/latlon/internal/pipes/fix-bearings.ts:lines 25-35` -- user-facing message 'Bearing (a) conflicts with negative number (b).'
- `packages/geo/src/geodesy/bearing.ts:lines 5-8 and 48` -- bearing is degrees clockwise from true north in [0, 360)
- `packages/geo/src/coordinates/latlon/internal/ordinal.ts:lines 46 and 79` -- getHemisphere vs retained getOrdinal for the same letter
- `openspec/specs/coordinate-formatting/spec.md:lines 261-262` -- Bearing/azimuth (compass) formatting is out of scope

### EM-140 · The display formatters drop the hemisphere unless withOrdinal is...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/geo/src/coordinates/latlon/degrees-minutes-seconds/formatter.ts:lines 118-125`, `packages/geo/src/coordinates/latlon/decimal-degrees/formatter.ts:lines 83-85`, `packages/geo/src/coordinates/latlon/internal/format-regression.test.ts:lines 30-31, 55 and 79`, `packages/geo/README.md:lines 287-288` (4 refs)

The display formatters drop the hemisphere unless withOrdinal is true: formatDegreesDecimalMinutes and formatDegreesMinutesSeconds render Math.abs(value), so -122.4194 and +122.4194 print identically, while formatDecimalDegrees keeps the minus sign. The byte-identical regression table pins this (including '-0.000000°' for -1e-7), the README example shows it, and the formatters accept NaN (executed: 'NaN°, 1.000000°').

**Why it matters:** A caller who forgets withOrdinal shows western and southern positions as eastern and northern in DDM/DMS with no error.

**Evidence notes:**
- `packages/geo/src/coordinates/latlon/degrees-minutes-seconds/formatter.ts:lines 118-125` -- toDegreesMinutesSeconds formats Math.abs(value) with no sign
- `packages/geo/src/coordinates/latlon/decimal-degrees/formatter.ts:lines 83-85` -- withOrdinal ? Math.abs(value) : value, so DD keeps the sign
- `packages/geo/src/coordinates/latlon/internal/format-regression.test.ts:lines 30-31, 55 and 79` -- 'negative (signed)' DDM/DMS rows expect no sign; DD row expects '-12.345678°'
- `packages/geo/README.md:lines 287-288` -- formatDegreesMinutesSeconds([37.7749, -122.4194]) shown as '122° 25' 9.84″' with no hemisphere

### EM-141 · Precision and rounding differ by path and are pinned by tests rather...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/geo/src/coordinates/latlon/internal/format.ts:lines 30-50`, `packages/geo/src/coordinates/latlon/degrees-decimal-minutes/system.ts:lines 56-65 and 70`, `packages/geo/src/coordinates/latlon/degrees-minutes-seconds/system.ts:lines 61-79`, `packages/geo/src/coordinates/utm/parts.ts:lines 143-144`, `packages/geo/src/coordinates/mgrs/parts.ts:lines 114-115`, `packages/geo/src/index.test.ts:lines 33-34` (6 refs)

Precision and rounding differ by path and are pinned by tests rather than stated anywhere: createCoordinate().dd/ddm/dms is a lossless no-carry round-trip path kept separate from the display formatters (6/4/2 digits with carry); DDM and DMS toFloat round to 9 decimals (about 0.1 mm) while DD does not round; UTM easting/northing use Math.round but MGRS uses Math.floor, so the same point differs by 1 m between utm() and mgrs() (executed: '30N 496330 1257550' vs '30P VT 96329 57549').

**Why it matters:** Comparing UTM and MGRS strings for equality, or round-tripping DDM/DMS through DD, shows 1 m and sub-0.1 mm differences that look like bugs but are encoded in tests.

**Evidence notes:**
- `packages/geo/src/coordinates/latlon/internal/format.ts:lines 30-50` -- round-trip toFormat applies no carry and 'The two must not be merged'
- `packages/geo/src/coordinates/latlon/degrees-decimal-minutes/system.ts:lines 56-65 and 70` -- toFloat uses toFixed(9); toFormat uses toFixed(10)
- `packages/geo/src/coordinates/latlon/degrees-minutes-seconds/system.ts:lines 61-79` -- same 9 and 10 digit rounding for DMS
- `packages/geo/src/coordinates/utm/parts.ts:lines 143-144` -- Math.round on easting and northing
- `packages/geo/src/coordinates/mgrs/parts.ts:lines 114-115` -- Math.floor on easting and northing
- `packages/geo/src/index.test.ts:lines 33-34` -- expected dd '11.550333333' for DDM input and mgrs 96329 vs utm 496330 pinned

### EM-142 · README examples disagree with executed behaviour: Quick Start shows...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `packages/geo/README.md:lines 44-45, 108-109 and 124-125`, `packages/geo/src/coordinates/latlon/internal/parse.ts:lines 58-60`, `packages/geo/src/coordinates/latlon/decimal-degrees/parser.ts:lines 162-165 versus 174-178`, `packages/geo/src/coordinates/latlon/internal/parse-format.ts:lines 54-57` (4 refs)

README examples disagree with executed behaviour: Quick Start shows create('40.7128 / -74.0060').utm() as '18N 585628 4511644' and .mgrs() as '18T WL 80000 00000', but the code returns '18N 583959 4507351' and '18T WL 83959 07350'; README says create('invalid input').errors is ['[ERROR] No input.'] but the code returns 'Too few numbers.'; and the parseDecimalDegrees JSDoc example calls (input, format) with numeric results although the real signature is (format, input) and it returns string tokens.

**Why it matters:** Copy-pasting README or JSDoc samples into tests or UI copy fails, and the grid values look like placeholders that were never executed.

**Evidence notes:**
- `packages/geo/README.md:lines 44-45, 108-109 and 124-125` -- utm '18N 585628 4511644', mgrs '18T WL 80000 00000', errors ['[ERROR] No input.']
- `packages/geo/src/coordinates/latlon/internal/parse.ts:lines 58-60` -- 'No input.' is returned only for an empty string
- `packages/geo/src/coordinates/latlon/decimal-degrees/parser.ts:lines 162-165 versus 174-178` -- JSDoc shows parseDecimalDegrees('37.7749° N ...', 'LATLON'); createParser returns (format, input)
- `packages/geo/src/coordinates/latlon/internal/parse-format.ts:lines 54-57` -- createParser returns (format, input) => parseWithConfig

### EM-143 · The coordinate-formatting spec says MGRS parts easting and northing...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `openspec/specs/coordinate-formatting/spec.md:lines 107 and 122-123`, `packages/geo/src/coordinates/mgrs/parts.ts:lines 19-21, 48 and 114-115`, `packages/geo/src/index.test.ts:lines 101-113` (3 refs)

The coordinate-formatting spec says MGRS parts easting and northing are 'the rounded integers geodesy yields' (integer easting/northing), but toMgrsParts returns geodesy's fractional within-square metres (executed: easting 23394.296412, northing 7395.63384); only formatMgrsParts floors them. The test only checks zone, band, e100k and n100k.

**Why it matters:** A consumer coding to the spec treats MgrsParts easting/northing as integer metres and must floor before display, comparison or keying.

**Evidence notes:**
- `openspec/specs/coordinate-formatting/spec.md:lines 107 and 122-123` -- easting and northing SHALL be the rounded integers geodesy yields; integer easting/northing
- `packages/geo/src/coordinates/mgrs/parts.ts:lines 19-21, 48 and 114-115` -- doc says metre values prior to truncation (23394.29...); floor happens only in formatMgrsParts
- `packages/geo/src/index.test.ts:lines 101-113` -- MGRS parts test asserts zone, band, e100k, n100k only

### EM-144 · packages/geo/ARCHITECTURE.md has drifted from the package: its...

Confidence: CONFLICTING
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `packages/geo/ARCHITECTURE.md:lines 9-34 and 86`, `packages/geo/package.json:lines 57-59 and 63-68`, `packages/geo/ARCHITECTURE.md:lines 148-149` (3 refs)

packages/geo/ARCHITECTURE.md has drifted from the package: its structure and component list omit the whole geodesy/ module (bearing, distance, midpoint, great-circle-points, to-spherical-points), it cites a nonexistent subpath @accelint/geo/coordinates/mgrs (package.json only exports mgrs/parser, mgrs/parts and mgrs/system), and section 9 says no technical debt was provided.

**Why it matters:** Agents and engineers following the architecture doc will not find the geodesy module or the spherical-Earth decision and will import a subpath that does not resolve.

**Evidence notes:**
- `packages/geo/ARCHITECTURE.md:lines 9-34 and 86` -- project tree lists coordinates, cartesian, patterning only; Deployment line cites @accelint/geo/coordinates/mgrs
- `packages/geo/package.json:lines 57-59 and 63-68` -- mgrs exports are parser/parts/system; geodesy/* subpaths exist
- `packages/geo/ARCHITECTURE.md:lines 148-149` -- No package-specific roadmap items or architectural technical debt were provided at review time

### EM-151 · Every published src file becomes a public subpath export (tsdown...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/core/tsdown.config.ts:lines 18-21 and 31`, `packages/core/package.json:lines 4 and 20-73`, `packages/core/CHANGELOG.md:line 56`, `packages/core/src/index.ts:lines 13-94` (4 refs)

Every published src file becomes a public subpath export (tsdown exports:true over a glob of all non-test src files; 52 modules map 1:1 to 52 subpaths plus the generated root barrel), and the package is still 0.x (0.6.0), so a file move or rename, which looks internal, is a breaking change for consumers.

**Why it matters:** Reorganizing core's folders, renaming a file, or adding a helper silently changes the public API of a package consumed by bus, predicates, dataset, map-toolkit and design-toolkit.

**Evidence notes:**
- `packages/core/tsdown.config.ts:lines 18-21 and 31` -- entry glob src/**/*.{ts,tsx} minus tests/stories/bench, exports: true auto-writes package.json exports
- `packages/core/package.json:lines 4 and 20-73` -- version 0.6.0; exports map lists every module including ./types, ./utility/noop and ./safe-enum/valid-enum-structures
- `packages/core/CHANGELOG.md:line 56` -- 0.5.1 swapped bundling to tsdown and auto generate exports entries in package.json
- `packages/core/src/index.ts:lines 13-94` -- generated barrel; compared to package.json exports I found no module missing from either side

### EM-155 · associateDeep (and so every lens set) structuredClones the entire...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/core/src/object/associate/index.ts:lines 72-81`, `packages/core/src/object/lens/index.ts:lines 105 and 177-183`, `packages/core/src/object/associate/index.test.ts:lines 66-70 and 101-105`, `apps/docs/content/docs/packages/core/object/associate.mdx:line 175` (4 refs)

associateDeep (and so every lens set) structuredClones the entire root object on every call and then assigns the property; composeLens.set clones once per nesting level, and the new value itself is not cloned. Shallow associate shares nested references by design (both are asserted in tests).

**Why it matters:** Lens writes cost O(size of the whole state) per level, so using them in per-frame or per-feature paths on large stores will blow a frame budget.

**Evidence notes:**
- `packages/core/src/object/associate/index.ts:lines 72-81` -- const x = structuredClone(obj); x[prop] = val; return x
- `packages/core/src/object/lens/index.ts:lines 105 and 177-183` -- composeLens.set calls ab.set(a)(bc.set(ab.get(a))(c)); lensProp.set uses associateDeep
- `packages/core/src/object/associate/index.test.ts:lines 66-70 and 101-105` -- shallow associate keeps nested reference; associateDeep produces a distinct nested object
- `apps/docs/content/docs/packages/core/object/associate.mdx:line 175` -- advises shallow for performance

### EM-196 · Verified: in all three packages the package.json exports map, the src...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/predicates/package.json:exports block`, `packages/predicates/tsdown.config.ts:entry list lines 18-23`, `packages/math/package.json:exports block`, `packages/constants/src/index.ts:lines 17-28` (4 refs)

Verified: in all three packages the package.json exports map, the src subdirectories and the generated root src/index.ts barrel agree one-to-one (predicates 30 submodules, math 4, constants 3, plus the root and package.json entries), and each package has sideEffects false, ESM-only output and tsdown unbundled entries that exclude tests, benches, fixtures and test.setup.ts. No exports-versus-barrel mismatch was found.

**Why it matters:** New owners can trust that a new submodule only needs a directory plus pnpm index and an exports entry, and that tests, benches and fixtures do not ship.

**Evidence notes:**
- `packages/predicates/package.json:exports block` -- every src/<name> directory has a matching ./<name> entry (diff of directory names against export keys was empty)
- `packages/predicates/tsdown.config.ts:entry list lines 18-23` -- entry excludes test.setup.ts, *.test, *.bench and __fixtures__; unbundle true, exports true
- `packages/math/package.json:exports block` -- root plus clamp, random, round, wrap; matches src directories
- `packages/constants/src/index.ts:lines 17-28` -- generated barrel re-exports color, coordinates and units symbols matching the three exports entries

### EM-197 · The REST service type exists in the TypeScript types (and six REST...

Confidence: CONFLICTING
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/dataset/src/validation.ts:line 22`, `packages/dataset/src/types/datasets.ts:lines 41-47`, `packages/dataset/CHANGELOG.md:line 13`, `packages/dataset/src/validation.test.ts:lines 51-66`, `packages/dataset/AGENTS.md:line 9` (5 refs)

The REST service type exists in the TypeScript types (and six REST dataset types are exported) but the runtime Zod schema omits it, so validateDatasetConfig rejects any dataset whose serviceType is 'REST'.

**Why it matters:** Consumers who build REST datasets and validate them at a trust boundary get a thrown error, and the package's own types-and-Zod-in-sync rule is already broken.

**Evidence notes:**
- `packages/dataset/src/validation.ts:line 22` -- layerServiceTypeSchema = z.enum(['VTS', 'WMS', 'WFS', 'FS', 'Unknown']) with no 'REST'
- `packages/dataset/src/types/datasets.ts:lines 41-47` -- LayerServiceType union includes 'REST'; GeoJsonRESTDataset, ArrowRESTDataset, UnknownRESTDataset are exported types
- `packages/dataset/CHANGELOG.md:line 13` -- 0.3.0 Minor Changes: Add REST service type to datasets
- `packages/dataset/src/validation.test.ts:lines 51-66` -- service/data combination matrix has no REST case, so the gap is untested
- `packages/dataset/AGENTS.md:line 9` -- Rule says TypeScript types and Zod validation must stay in sync in both compile-time and runtime layers

### EM-198 · serviceVersion is typed as the loose template literal SemVerVersion...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/dataset/src/types/datasets.ts:line 27`, `packages/dataset/src/validation.ts:lines 79-82`, `packages/dataset/src/validation.test.ts:lines 283-299` (3 refs)

serviceVersion is typed as the loose template literal SemVerVersion but validated by a strict digits-only x.y.z regex, so values the compiler accepts (for example '1.0.0-beta' or 'a.b.c') are rejected at runtime.

**Why it matters:** Config authored against the types can compile cleanly and still fail validation, and services that report two-part or suffixed versions cannot be represented.

**Evidence notes:**
- `packages/dataset/src/types/datasets.ts:line 27` -- SemVerVersion = `${string}.${string}.${string}`
- `packages/dataset/src/validation.ts:lines 79-82` -- serviceVersion regex /^\d+\.\d+\.\d+$/ with message 'Invalid version: must be x.y.z'
- `packages/dataset/src/validation.test.ts:lines 283-299` -- asserts '1.0', '1', 'v1.0.0', '1.0.0-beta', '1.0.0.0' are all rejected

### EM-200 · Runtime validation accepts any string as a presentation/layer type...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/dataset/src/validation.ts:lines 48-52`, `packages/dataset/src/types/datasets.ts:line 593` (2 refs)

Runtime validation accepts any string as a presentation/layer type (an explicit NOTE allows custom types), so the built-in LayerConfigType enum is not enforced at runtime and a typo such as 'polgon' passes; the ExtensionType generic is compile-time only.

**Why it matters:** Downstream layer factories receive unvetted strings from validated configs and must handle unknown layer types themselves.

**Evidence notes:**
- `packages/dataset/src/validation.ts:lines 48-52` -- layerConfigTypeSchema = z.union([z.enum([...]), z.string()]) with comment 'NOTE: For custom, extended layer types'
- `packages/dataset/src/types/datasets.ts:line 593` -- presentationTypes typed as Record<string, (LayerConfigType | ExtensionType)[] | null>

### EM-206 · The meaning of the FS service type is documented two ways: the README...

Confidence: CONFLICTING
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/dataset/README.md:line 253`, `packages/dataset/src/types/datasets.ts:line 38`, `packages/dataset/src/types/datasets.ts:lines 610-613` (3 refs)

The meaning of the FS service type is documented two ways: the README defines FS as 'Feature Service' while the type JSDoc and concrete dataset types define it as File System / filesystem-sourced.

**Why it matters:** An engineer implementing a loader or UI label for FS datasets can build the wrong thing depending on which document they read.

**Evidence notes:**
- `packages/dataset/README.md:line 253` -- 'FS: Feature Service'
- `packages/dataset/src/types/datasets.ts:line 38` -- 'FS: File System - Static files, local uploads, CDN-hosted data'
- `packages/dataset/src/types/datasets.ts:lines 610-613` -- GeoJsonFSDataset described as 'Filesystem-sourced GeoJSON dataset'

### EM-207 · zxyToBbox is named, typed, and documented as taking [z, x, y], but...

Confidence: CONFLICTING
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/converters/src/zxy-to-bbox/index.ts:lines 17-18 and 39`, `packages/converters/src/zxy-to-bbox/index.ts:line 53`, `packages/converters/src/zxy-to-bbox/index.test.ts:lines 40-47 and 67`, `packages/converters/README.md:lines 101 and 108-109`, `apps/docs/content/docs/packages/converters/zxy-to-bbox.mdx:lines 18, 27, 69` (5 refs)

zxyToBbox is named, typed, and documented as taking [z, x, y], but the implementation destructures [x, y, z] and every test passes [x, y, z]; following the README or docs-site example zxyToBbox([8, 71, 96]) returns a degenerate bbox ([-180, 85.05, -180, 85.05]) instead of tile bounds, and no other package in the repo calls it.

**Why it matters:** Anyone following the published docs gets silently wrong bounds (z=96 gives 2**96 tiles), and any future consumer wired to the documented order will break while the tests stay green.

**Evidence notes:**
- `packages/converters/src/zxy-to-bbox/index.ts:lines 17-18 and 39` -- ZxyTuple commented '[z, x, y]' and param docs say '[z, x, y] value'
- `packages/converters/src/zxy-to-bbox/index.ts:line 53` -- const [x, y, z] = tile;
- `packages/converters/src/zxy-to-bbox/index.test.ts:lines 40-47 and 67` -- tilePairs use [71, 96, 8] (z last) and edge case zxyToBbox([0, 0, 1]) has z=1 last
- `packages/converters/README.md:lines 101 and 108-109` -- ZxyTuple: [z, x, y]; example const tile = [8, 71, 96]
- `apps/docs/content/docs/packages/converters/zxy-to-bbox.mdx:lines 18, 27, 69` -- docs site repeats [z, x, y] and zxyToBbox([zoom, tileX, tileY])

### EM-209 · converters/azimuth-to-cardinal is an empty file containing only '//...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/converters/src/azimuth-to-cardinal/index.ts:line 13`, `packages/converters/package.json:line 20`, `packages/converters/tsdown.config.ts:lines 18-19`, `packages/converters/ARCHITECTURE.md:lines 20, 46, 170` (4 refs)

converters/azimuth-to-cardinal is an empty file containing only '// TODO', yet package.json publishes it as a subpath export, tsdown builds every src file, and ARCHITECTURE.md lists azimuth/cardinal label conversion as a capability; no cardinal or hemisphere-letter conversion exists in converters or formatters.

**Why it matters:** Consumers can import a published but empty module, and teams expecting azimuth-to-direction-letter conversion will find nothing to use.

**Evidence notes:**
- `packages/converters/src/azimuth-to-cardinal/index.ts:line 13` -- file body is only '// TODO'
- `packages/converters/package.json:line 20` -- exports './azimuth-to-cardinal': './dist/azimuth-to-cardinal/index.js'
- `packages/converters/tsdown.config.ts:lines 18-19` -- entry glob 'src/**/*.{ts,tsx}' includes the stub
- `packages/converters/ARCHITECTURE.md:lines 20, 46, 170` -- lists azimuth-to-cardinal, 'labels azimuth/cardinal', and a cardinal azimuth label glossary entry

### EM-211 · Color docs claim lossless round-trips and show alpha 128 as...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/converters/src/css-rgba/index.ts:lines 149-150`, `packages/converters/src/css-rgba/index.test.ts:line 126`, `packages/converters/src/css-rgba/README.md:lines 115 vs 175 and 206`, `packages/converters/src/hex/README.md:lines 52 and 183`, `packages/converters/src/hex/index.ts:lines 134-140` (5 refs)

Color docs claim lossless round-trips and show alpha 128 as 'rgba(..., 0.5)', but code and tests give 128/255 = 0.5019607843137255, and rgba255TupleToHex drops alpha by default, so hexToRgba255Tuple(rgba255TupleToHex([255, 128, 64, 128])) returns alpha 255.

**Why it matters:** Teams will write tests and UI copy against alpha values that never occur, and default hex output loses opacity.

**Evidence notes:**
- `packages/converters/src/css-rgba/index.ts:lines 149-150` -- JSDoc example shows [255, 128, 64, 128] producing 'rgba(255, 128, 64, 0.5)'
- `packages/converters/src/css-rgba/index.test.ts:line 126` -- test expects 'rgba(255, 128, 64, 0.5019607843137255)' for alpha 128
- `packages/converters/src/css-rgba/README.md:lines 115 vs 175 and 206` -- same README shows 0.5019607843137255 at line 115 but 'rgba(255, 128, 64, 0.5)' at lines 175 and 206
- `packages/converters/src/hex/README.md:lines 52 and 183` -- claims lossless conversions and lossless round-trip
- `packages/converters/src/hex/index.ts:lines 134-140` -- includeAlpha defaults to false so alpha is omitted from the output

### EM-212 · cssRgbaStringToRgba255Tuple claims CSS Color Module Level 4 support,...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/converters/src/css-rgba/index.ts:line 61`, `packages/constants/src/color/index.ts:lines 17-23`, `packages/converters/src/css-rgba/index.test.ts:lines 90-105` (3 refs)

cssRgbaStringToRgba255Tuple claims CSS Color Module Level 4 support, but its regexes reject valid CSS such as leading-dot alphas ('rgba(0,0,0,.5)', 'rgb(0 0 0 / .5)'), the 'none' keyword, and signed or exponent numbers, out-of-range channels throw instead of being clamped as browsers do, and only rgb/rgba syntax is handled (no hsl, named colors, or color()).

**Why it matters:** Colors pasted from design tools or CSS that use '.5' alpha shorthand throw at runtime, which a team may not expect from a function documented as CSS4-compliant.

**Evidence notes:**
- `packages/converters/src/css-rgba/index.ts:line 61` -- 'Supports CSS Color Module Level 4 spec including legacy and modern syntax'
- `packages/constants/src/color/index.ts:lines 17-23` -- CSS_RGBA_LEGACY_REGEX and CSS_RGBA_MODERN_REGEX require each number to start with \d+, no sign, no leading dot, no exponent, no 'none'
- `packages/converters/src/css-rgba/index.test.ts:lines 90-105` -- invalid-input list has no leading-dot or 'none' cases, so the gap is untested

### EM-239 · Calling edit() again for the same shape id (for example a form...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/store.ts:lines 168-194`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/store.test.ts:lines 238-252` (2 refs)

Calling edit() again for the same shape id (for example a form commit) updates state in place without cancel or restart, and originalShape is deliberately not updated, so cancel always reverts to the true pre-edit shape; editing a different shape cancels the current session first.

**Why it matters:** Form-driven geometry edits depend on this behavior, and changing the re-entry branch would break cancel-to-original semantics.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/store.ts:lines 168-194` -- same-id branch sets editingShape and featureBeingEdited only; comment explains the release/request race it avoids
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/store.test.ts:lines 238-252` -- test re-entry for same shape preserves originalShape

### EM-240 · Shape selection is per map via shapes:selected and shapes:deselected...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/store.ts:lines 101-132`, `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/use-select-shape.test.tsx:lines 228-309` (2 refs)

Shape selection is per map via shapes:selected and shapes:deselected bus events filtered by mapId, and a map click clears selection only when the picked index is -1 on the same map; clicks on other pickable layers (index not -1) do not deselect.

**Why it matters:** Selection can persist while the user edits or clicks other layers; apps wanting different semantics must emit shapes:deselected themselves.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/store.ts:lines 101-132` -- listeners compare payload mapId and deselect on MapEvents.click with info.index === -1
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/use-select-shape.test.tsx:lines 228-309` -- tests for click index -1 deselecting, index 0 not deselecting, other map ignored

### EM-241 · Feature elevation is taken from properties.maxElevation when present,...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/utils/elevation.ts:lines 61-72 and 93-118`, `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/utils/elevation.ts:lines 329-352`, `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/utils/elevation.test.ts:lines 104-135 and 186` (3 refs)

Feature elevation is taken from properties.maxElevation when present, otherwise from the Z of the first vertex only; features at or below zero are skipped by elevation classification, and extrusion height is clamped to 0 with a warning when minElevation exceeds maxElevation.

**Why it matters:** A LineString or polygon whose first vertex has Z of 0 but later vertices are elevated is treated as non-elevated and gets no curtain or extrusion.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/utils/elevation.ts:lines 61-72 and 93-118` -- getElevationFromCoordinates drills to the first leaf coordinate and returns its Z
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/utils/elevation.ts:lines 329-352` -- classifyElevatedFeatures continues when elevation is <= 0
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/utils/elevation.test.ts:lines 104-135 and 186` -- tests assert first-coordinate extraction and maxElevation precedence

### EM-242 · Default distance units differ by layer: DrawShapeLayer and...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/utils/radius-label.ts:lines 23-25`, `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/types.ts:lines 281-286`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/types.ts:lines 192-193`, `packages/map-toolkit/src/shared/units.ts:line 18` (4 refs)

Default distance units differ by layer: DrawShapeLayer and EditShapeLayer tooltips default to kilometers, while DisplayShapeLayer's hover radius label defaults to nautical miles, even though the display prop doc says it matches the draw and edit unit prop.

**Why it matters:** An app that omits unit on all three layers shows kilometers while drawing and editing but nautical miles on hover.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/utils/radius-label.ts:lines 23-25` -- DEFAULT_RADIUS_DISPLAY_SYMBOL is nauticalmiles
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/types.ts:lines 281-286` -- unit default NM yet doc says it matches Draw and Edit unit prop
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/types.ts:lines 192-193` -- unit defaults to km for tooltips
- `packages/map-toolkit/src/shared/units.ts:line 18` -- DEFAULT_DISTANCE_UNITS is kilometers

### EM-243 · BaseMap's default basemap is a CARTO-hosted MapLibre style...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: high
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/base-map/constants.ts:lines 14-25`, `packages/map-toolkit/src/deckgl/base-map/index.tsx:line 326`, `packages/map-toolkit/src/deckgl/base-map/base-map.docs.mdx:lines 288-304` (3 refs)

BaseMap's default basemap is a CARTO-hosted MapLibre style (DARK_BASE_MAP_STYLE = dark-matter, LIGHT_BASE_MAP_STYLE = voyager) fetched at runtime from tiles.basemaps.cartocdn.com; the package bundles no offline or fallback style.

**Why it matters:** Any deployment without outbound access to CARTO (air-gapped or firewalled networks, a CARTO outage) gets no basemap unless the consumer overrides styleUrl on every BaseMap, including Storybook stories and tests.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/base-map/constants.ts:lines 14-25` -- both style URLs are hard-coded to https://tiles.basemaps.cartocdn.com/gl/...
- `packages/map-toolkit/src/deckgl/base-map/index.tsx:line 326` -- styleUrl = DARK_BASE_MAP_STYLE is the default prop value
- `packages/map-toolkit/src/deckgl/base-map/base-map.docs.mdx:lines 288-304` -- documents the Carto Dark Matter URL as the default style used by BaseMap

### EM-248 · Bus event contracts are not uniform: map, camera, map-mode and cursor...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/measurement-layer/events.ts:lines 52-56`, `packages/map-toolkit/src/deckgl/grid-layers/core/base-grid-layer.ts:lines 326 and 350`, `packages/map-toolkit/src/map-mode/types.ts:lines 26-71`, `packages/map-toolkit/src/map-cursor/events.ts:line 38`, `packages/map-toolkit/src/deckgl/shapes/shared/events.ts:lines 44-64` (5 refs)

Bus event contracts are not uniform: map, camera, map-mode and cursor events identify the map with payload.id, while measurement, gridCell and shape events use payload.mapId (grid events fall back to the string 'default' when the mapId prop is omitted and never read MapContext); event names also mix separators and casing.

**Why it matters:** A generic bus listener filtering on payload.id misses measurement, grid and shape events, and multi-map apps that forget the mapId prop on grid layers get all grid events attributed to 'default'.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/measurement-layer/events.ts:lines 52-56` -- MeasurementPayload uses mapId: UniqueId
- `packages/map-toolkit/src/deckgl/grid-layers/core/base-grid-layer.ts:lines 326 and 350` -- mapId: this.props.mapId ?? 'default' on gridCell click and hover emits
- `packages/map-toolkit/src/map-mode/types.ts:lines 26-71` -- map-mode payloads carry id: UniqueId
- `packages/map-toolkit/src/map-cursor/events.ts:line 38` -- name is cursor:change-request (kebab) while camera uses camera:setView and map-mode uses map-mode:change:request
- `packages/map-toolkit/src/deckgl/shapes/shared/events.ts:lines 44-64` -- shape payloads also use mapId

### EM-251 · README says Map Toolkit uses optional dependencies so consumers can...

Confidence: CONFLICTING
Category: vendor-external-dependency
Severity: high
First seen: 2026-12-03
Evidence: `packages/map-toolkit/package.json:lines 188-207`, `packages/map-toolkit/README.md:lines 33-49`, `packages/map-toolkit/CHANGELOG.md:line 45` (3 refs)

README says Map Toolkit uses optional dependencies so consumers can install only the technologies they need, but deck.gl, MapLibre, react-map-gl, turf, milsymbol and the NGA grid libraries are declared as optionalDependencies, which package managers install by default, and deck.gl is pinned to ~9.2 and maplibre-gl to ^5.24; a consumer on a different range gets a nested second copy under this package (the 6.0.1 changelog says so for maplibre-gl and react-map-gl).

**Why it matters:** Duplicate deck.gl or MapLibre copies are a classic source of instanceof failures and doubled bundles, and deck.gl or MapLibre upgrades in the host app must be coordinated with this package's pinned ranges.

**Evidence notes:**
- `packages/map-toolkit/package.json:lines 188-207` -- optionalDependencies lists @deck.gl/* ~9.2, maplibre-gl ^5.24.0, react-map-gl ^8.1.0, turf, milsymbol, ngageoint libs
- `packages/map-toolkit/README.md:lines 33-49` -- claims install only the technologies you need and omits @math.gl/web-mercator, react-map-gl, turf and the NGA grid libraries
- `packages/map-toolkit/CHANGELOG.md:line 45` -- a consumer on an older 5.x gets a nested second copy of maplibre-gl and react-map-gl

### EM-255 · BaseMap reaches into private APIs: it reads deckglInstance._deck...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: high
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 380-381, 703-709, 736-737 and 773-774`, `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 798-800` (2 refs)

BaseMap reaches into private APIs: it reads deckglInstance._deck (_getViewState, getViewports, isInitialized) behind five @ts-expect-error comments and registers its rubber-band handler with MapLibre's private map.handlers._add, with an explicit note that it was tested against maplibre-gl 5.x and must be re-verified on major upgrades.

**Why it matters:** Upgrades of @deckgl-fiber-renderer, deck.gl or MapLibre can break viewport events and RBZ without a type error, and the type suppressions hide the breakage.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 380-381, 703-709, 736-737 and 773-774` -- @ts-expect-error squirrelly deckglInstance typing before every _deck access
- `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 798-800` -- _add is a private MapLibre API; tested against maplibre-gl 5.x; re-verify on major upgrades

### EM-267 · Audio and Video persist the listener's volume and muted state to...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/audio/audio.docs.mdx:lines 133-134`, `packages/design-toolkit/src/components/video/video.docs.mdx:lines 136-137`, `packages/design-toolkit/src/components/audio/index.tsx:lines 268-275`, `packages/design-toolkit/node_modules/media-chrome/dist/media-store/state-mediator.js:lines 168-262`, `packages/design-toolkit/ARCHITECTURE.md:line 142` (5 refs)

Audio and Video persist the listener's volume and muted state to localStorage by default through media-chrome (keys media-chrome-pref-volume and media-chrome-pref-muted, opt-out via noVolumePref and noMutedPref), which contradicts the package ARCHITECTURE claim of provider-scoped state rather than persistent storage.

**Why it matters:** Every player on an origin shares one stored preference, and reviews that rely on ARCHITECTURE section 7 will miss that the package writes to browser storage by default.

**Evidence notes:**
- `packages/design-toolkit/src/components/audio/audio.docs.mdx:lines 133-134` -- noVolumePref and noMutedPref documented as not persisting to localStorage across page loads
- `packages/design-toolkit/src/components/video/video.docs.mdx:lines 136-137` -- same opt-out props documented for Video
- `packages/design-toolkit/src/components/audio/index.tsx:lines 268-275` -- props are forwarded straight to MediaController; persistence is on unless the consumer opts out
- `packages/design-toolkit/node_modules/media-chrome/dist/media-store/state-mediator.js:lines 168-262` -- reads and writes globalThis.localStorage for media-chrome-pref-muted and media-chrome-pref-volume
- `packages/design-toolkit/ARCHITECTURE.md:line 142` -- Key Security Tools says provider-scoped state rather than persistent storage

### EM-268 · The published dist copies src CSS Modules verbatim (tsdown copy...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/tsdown.config.ts:lines 19-23 and 45-48`, `packages/design-toolkit/src/components/button/styles.module.css:lines 12-20`, `packages/design-toolkit/src/documentation/getting-started.docs.mdx:lines 66-82`, `packages/design-toolkit/src/documentation/troubleshooting.docs.mdx:lines 74-95` (4 refs)

The published dist copies src CSS Modules verbatim (tsdown copy plugin, css kept external), so shipped files still contain Tailwind v4 directives (@reference, @apply, @variant); every consumer build must run Tailwind plus the @accelint/postcss-tailwind-css-modules plugin or styles and named-group variants silently break.

**Why it matters:** Only the Next.js reference app is documented as a working pipeline, so any other bundler or a missing PostCSS plugin yields unstyled or half-styled components with no build error.

**Evidence notes:**
- `packages/design-toolkit/tsdown.config.ts:lines 19-23 and 45-48` -- copy plugin copies src/**/*.css to dist; /\.css$/ marked external
- `packages/design-toolkit/src/components/button/styles.module.css:lines 12-20` -- @reference to design-foundation styles then @apply and @variant motion-safe in shipped CSS
- `packages/design-toolkit/src/documentation/getting-started.docs.mdx:lines 66-82` -- consumers must install tailwindcss and configure both postcss plugins
- `packages/design-toolkit/src/documentation/troubleshooting.docs.mdx:lines 74-95` -- without the plugin named groups are hashed and group-state styling stops working

### EM-269 · Notice and NoticeList are built on react-aria-components...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/notice/list.tsx:lines 25-28`, `packages/design-toolkit/src/components/notice/list.tsx:lines 132-134`, `packages/design-toolkit/src/components/notice/index.tsx:lines 19-20`, `packages/design-toolkit/package.json:line 494` (4 refs)

Notice and NoticeList are built on react-aria-components UNSTABLE_Toast, UNSTABLE_ToastContent, UNSTABLE_ToastQueue, UNSTABLE_ToastRegion, UNSTABLE_ToastList and UNSTABLE_ToastStateContext plus the undocumented ToastQueue.queue field (suppressed with ts-expect-error), while peer dependencies pin react-aria-components to ~1.17.0.

**Why it matters:** Any react-aria-components upgrade can rename or change these exports or the queue internals, and the dequeue path would break without the type checker noticing the queue field.

**Evidence notes:**
- `packages/design-toolkit/src/components/notice/list.tsx:lines 25-28` -- UNSTABLE_ToastList, UNSTABLE_ToastQueue, UNSTABLE_ToastRegion, UNSTABLE_ToastStateContext imports
- `packages/design-toolkit/src/components/notice/list.tsx:lines 132-134` -- ts-expect-error: queue.queue exists, but is not currently documented
- `packages/design-toolkit/src/components/notice/index.tsx:lines 19-20` -- UNSTABLE_Toast and UNSTABLE_ToastContent imports
- `packages/design-toolkit/package.json:line 494` -- peerDependencies react-aria-components ~1.17.0

### EM-270 · ThemeProvider applies the theme by mutating document.documentElement...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/providers/theme-provider.tsx:lines 75-82`, `packages/design-toolkit/src/providers/theme-provider.tsx:lines 94-101`, `packages/design-toolkit/src/documentation/getting-started.docs.mdx:lines 135 and 150` (3 refs)

ThemeProvider applies the theme by mutating document.documentElement (inline colorScheme plus a dark or light class) inside a post-mount effect, reads defaultMode only on first render, hard-codes dark as the default, and neither persists nor reads a stored or system preference; the Getting Started layout example also hard-codes the dark class on html.

**Why it matters:** Server HTML has no theme class until hydration and two providers or app code will fight over the html element, so apps must supply their own pre-hydration script and keep html class and defaultMode in sync by hand.

**Evidence notes:**
- `packages/design-toolkit/src/providers/theme-provider.tsx:lines 75-82` -- useState(defaultMode ?? dark) then effect sets colorScheme and swaps html classes
- `packages/design-toolkit/src/providers/theme-provider.tsx:lines 94-101` -- toggleMode sets state and calls onChange; nothing is stored
- `packages/design-toolkit/src/documentation/getting-started.docs.mdx:lines 135 and 150` -- persisted theme must be handled by the app; example html element already carries className dark

### EM-271 · The Getting Started guide still tells consumers to add overrides...

Confidence: CONFLICTING
Category: vendor-external-dependency
Severity: high
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/documentation/getting-started.docs.mdx:lines 31-50`, `packages/design-toolkit/package.json:lines 485-497`, `packages/design-toolkit/src/documentation/upgrades.docs.mdx:lines 116-131` (3 refs)

The Getting Started guide still tells consumers to add overrides pinning react-aria-components ~1.12.1, @react-types/shared ~3.32.0, @internationalized/date ~3.9.0 and a list of @react-aria/* packages, while package.json peers require react-aria-components ~1.17.0, react-aria ~3.48.0, @react-types/shared ~3.34.0 and @internationalized/date ~3.12.1, and the v9.11 upgrade note says to remove most overrides.

**Why it matters:** A new consumer following the setup guide would force react-aria-components 1.12 under a library peer-pinned to 1.17, producing install conflicts or runtime breakage.

**Evidence notes:**
- `packages/design-toolkit/src/documentation/getting-started.docs.mdx:lines 31-50` -- required overrides block with react-aria-components ~1.12.1
- `packages/design-toolkit/package.json:lines 485-497` -- peerDependencies at ~1.17.0 / ~3.48.0 / ~3.34.0 / ~3.12.1
- `packages/design-toolkit/src/documentation/upgrades.docs.mdx:lines 116-131` -- v9.11 says remove @react-aria/* and @react-stately/* deps and most overrides

### EM-272 · The tree Cache docs say the cache is invalidated and rebuilt when it...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/hooks/use-tree/actions/cache.ts:lines 31-35`, `packages/design-toolkit/src/hooks/use-tree/actions/cache.ts:lines 72 and 735-740`, `packages/design-toolkit/src/hooks/use-tree/actions/index.ts:line 75`, `packages/design-toolkit/src/hooks/use-tree/state/index.ts:lines 63-64` (4 refs)

The tree Cache docs say the cache is invalidated and rebuilt when it falls out of sync, but rebuild runs only in the constructor and useTreeActions creates it once with useRef(new Cache(nodes)).current, so later changes to the nodes argument are never observed and a throwaway Cache is constructed on every render; missing-key errors during selection cascade are swallowed instead of triggering a rebuild.

**Why it matters:** Stateless callers that replace the tree from outside (server refresh, controlled prop) run actions against a stale snapshot, and large trees pay an O(n) rebuild on every render.

**Evidence notes:**
- `packages/design-toolkit/src/hooks/use-tree/actions/cache.ts:lines 31-35` -- doc comment claims the cache is invalidated and rebuilt on inconsistency
- `packages/design-toolkit/src/hooks/use-tree/actions/cache.ts:lines 72 and 735-740` -- rebuild called only from the constructor; catch blocks just skip the missing key
- `packages/design-toolkit/src/hooks/use-tree/actions/index.ts:line 75` -- const cache = useRef(new Cache(nodes)).current
- `packages/design-toolkit/src/hooks/use-tree/state/index.ts:lines 63-64` -- useTreeState seeds nodes from items once and passes them to useTreeActions

### EM-288 · CoordinateField can only show or copy MGRS and UTM for latitudes...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.ts:lines 734-753`, `packages/geo/src/coordinates/utm/parts.ts:lines 22-30`, `packages/design-toolkit/src/components/coordinate-field/index.tsx:lines 430-436` (3 refs)

CoordinateField can only show or copy MGRS and UTM for latitudes between 80S and 84N. Outside that band the popover row reads 'Not available at poles', is marked invalid and its copy button is disabled. Polar (UPS) grids are not supported.

**Why it matters:** Operators working near the poles (above 84N or below 80S) get no MGRS/UTM output and the 'poles' wording understates how far south and north the cutoff actually applies.

**Evidence notes:**
- `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.ts:lines 734-753` -- convertToGridResult maps an ok:false geo result to NOT_AVAILABLE_AT_POLES with isValid false
- `packages/geo/src/coordinates/utm/parts.ts:lines 22-30` -- GRID_LATITUDE_MIN = -80 and GRID_LATITUDE_MAX = 84, outside this range geo returns out-of-range
- `packages/design-toolkit/src/components/coordinate-field/index.tsx:lines 430-436` -- per-format copy Button is isDisabled when formatResult.isValid is false

### EM-289 · CoordinateField emits a valid decimal-degrees value through onChange...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/hooks/coordinate-field/use-coordinate-field-state.ts:lines 292-312`, `packages/design-toolkit/src/hooks/coordinate-field/use-coordinate-field-state.ts:lines 341-352`, `packages/design-toolkit/src/components/coordinate-field/coordinate-field.test.tsx:lines 680-740` (3 refs)

CoordinateField emits a valid decimal-degrees value through onChange only once every segment is filled and validation passes. Validation is debounced 400ms after the last keystroke and is flushed on segment blur. Any incomplete or invalid edit emits onChange(null) and also calls onError for invalid input.

**Why it matters:** Consumers that read the value synchronously after typing, or treat null as 'cleared' rather than 'incomplete or invalid', will misbehave; the 400ms magic number is not configurable.

**Evidence notes:**
- `packages/design-toolkit/src/hooks/coordinate-field/use-coordinate-field-state.ts:lines 292-312` -- setTimeout 400ms when all segments filled, else handleChange(null) when segments become incomplete
- `packages/design-toolkit/src/hooks/coordinate-field/use-coordinate-field-state.ts:lines 341-352` -- flushPendingValidation validates immediately on blur
- `packages/design-toolkit/src/components/coordinate-field/coordinate-field.test.tsx:lines 680-740` -- controlled-mode tests assert null echo does not wipe other segments

### EM-290 · MuteButton is asserted by tests to say 'Unmute' when volume is 0 and...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/media-controls/mute-button.tsx:lines 60-78`, `packages/design-toolkit/src/components/media-controls/mute-button.test.tsx:lines 69-76 and 100-110` (2 refs)

MuteButton is asserted by tests to say 'Unmute' when volume is 0 and the media is not muted, yet clicking it dispatches a mute request. Label follows volume level while the action follows the mediaMuted flag.

**Why it matters:** A screen reader or keyboard user at zero volume is told the button unmutes but pressing it cannot raise the volume, and nobody has flagged whether that is intended.

**Evidence notes:**
- `packages/design-toolkit/src/components/media-controls/mute-button.tsx:lines 60-78` -- isEffectivelyMuted from mediaVolumeLevel drives aria-label, handleClick branches on mediaMuted
- `packages/design-toolkit/src/components/media-controls/mute-button.test.tsx:lines 69-76 and 100-110` -- at zero volume not muted the label is Unmute and the click dispatches mediamuterequest

### EM-310 · All Gantt timeline math and tick labels are hard-wired to UTC and...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/gantt/utils/formatting.ts:lines 15-23`, `packages/design-toolkit/src/components/gantt/utils/dates.ts:lines 42-47`, `packages/design-toolkit/src/components/gantt/utils/formatting.test.ts:lines 18-22`, `packages/design-toolkit/src/components/gantt/gantt.docs.mdx:lines 49-51` (4 refs)

All Gantt timeline math and tick labels are hard-wired to UTC and en-US formatting; there is no timezone or locale prop, and 6h/12h/24h ticks align to UTC midnight rather than local midnight.

**Why it matters:** Teams whose users read local time must convert panel labels and data themselves, and the current-time label will disagree with local clocks.

**Evidence notes:**
- `packages/design-toolkit/src/components/gantt/utils/formatting.ts:lines 15-23` -- DEFAULT_LOCALE en-US and Intl options with timeZone 'UTC' and hour12 false; midnight renders as a day-month label
- `packages/design-toolkit/src/components/gantt/utils/dates.ts:lines 42-47` -- hours intervals are aligned within the UTC day via wrap(0, MS_PER_DAY)
- `packages/design-toolkit/src/components/gantt/utils/formatting.test.ts:lines 18-22` -- passing test expects 2026-01-30T00:00Z to format as '30 JAN'
- `packages/design-toolkit/src/components/gantt/gantt.docs.mdx:lines 49-51` -- all documented examples and story label helpers use UTC hours and minutes

### EM-311 · Timeline resize detection depends on BUFFERED_CHUNK_COUNT staying at...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/gantt/constants.ts:lines 47-52`, `packages/design-toolkit/src/components/gantt/hooks/use-resize-intersection-effect/index.ts:lines 30-39 and 70-74`, `packages/design-toolkit/src/components/gantt/components/timeline-chunk/index.tsx:line 35` (3 refs)

Timeline resize detection depends on BUFFERED_CHUNK_COUNT staying at 4 or more and on looking up chunk DOM nodes by the data-timestamp attribute; lowering the count or changing the chunk markup recreates an infinite render loop.

**Why it matters:** A refactor of chunk markup, chunk count or observer logic can silently lock the page in a re-render loop, and no jsdom test exercises the observer path.

**Evidence notes:**
- `packages/design-toolkit/src/components/gantt/constants.ts:lines 47-52` -- comment says value must be at least 4 or useResizeIntersectionEffect creates an infinite rendering loop
- `packages/design-toolkit/src/components/gantt/hooks/use-resize-intersection-effect/index.ts:lines 30-39 and 70-74` -- querySelector on data-timestamp for the last and third-from-last chunk; comment explains why the initial IntersectionObserver callback does not loop
- `packages/design-toolkit/src/components/gantt/components/timeline-chunk/index.tsx:line 35` -- data-timestamp attribute is the only link between the hook and the chunk markup

### EM-312 · The Gantt suite is 23 unit test files for utils and hooks that mock...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/gantt:directory listing`, `packages/design-toolkit/src/components/gantt/components/rows-virtualizer/use-scroll-sync/index.test.ts:lines 43-54`, `packages/design-toolkit/src/components/gantt/hooks/use-total-data-region-thresholds/index.test.ts:lines 68 and 88` (3 refs)

The Gantt suite is 23 unit test files for utils and hooks that mock the Gantt and temporal contexts through unknown casts; there is no component render test, so virtualization, scroll sync, observer-driven resizing and CSS layout have no automated rendering coverage in this directory.

**Why it matters:** Regressions in how the pieces fit together (row slicing, observer loop guard, scroll anchoring) will only be caught by manual Storybook checks.

**Evidence notes:**
- `packages/design-toolkit/src/components/gantt:directory listing` -- 23 *.test.ts files and zero *.test.tsx files
- `packages/design-toolkit/src/components/gantt/components/rows-virtualizer/use-scroll-sync/index.test.ts:lines 43-54` -- fake element and context cast with as unknown as
- `packages/design-toolkit/src/components/gantt/hooks/use-total-data-region-thresholds/index.test.ts:lines 68 and 88` -- TemporalDataContextValue and GanttContextValue stubbed via as unknown as

### EM-313 · gantt.docs.mdx lists timescale with default '1h' and shows...

Confidence: CONFLICTING
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/gantt/gantt.docs.mdx:lines 350-351`, `packages/design-toolkit/src/components/gantt/context/index.tsx:lines 54 and 67`, `packages/design-toolkit/src/components/gantt/utils/conversions.ts:lines 17-19` (3 refs)

gantt.docs.mdx lists timescale with default '1h' and shows currentTimeMs with no required marker, but GanttProvider declares both as required props with no default; an omitted timescale makes the mapping lookup undefined and msPerPx NaN.

**Why it matters:** JavaScript or MDX-driven consumers who trust the documented default get a broken timeline rather than a 1h scale.

**Evidence notes:**
- `packages/design-toolkit/src/components/gantt/gantt.docs.mdx:lines 350-351` -- currentTimeMs has no required note; timescale default shown as '1h'
- `packages/design-toolkit/src/components/gantt/context/index.tsx:lines 54 and 67` -- timescale typed as required and destructured with no default value
- `packages/design-toolkit/src/components/gantt/utils/conversions.ts:lines 17-19` -- getMsPerPx divides TIMESCALE_MAPPING[timescale] by chunk width with no fallback

### EM-314 · Kanban registers only a PointerSensor (8px activation distance) in...

Confidence: CONFLICTING
Category: product-user
Severity: high
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/kanban/kanban.tsx:lines 54 and 81-86`, `packages/design-toolkit/src/components/kanban/kanban.docs.mdx:lines 421-427`, `packages/design-toolkit/src/components/kanban/kanban.test.tsx:describe blocks lines 130-1518` (3 refs)

Kanban registers only a PointerSensor (8px activation distance) in its own sensor list, so no KeyboardSensor or TouchSensor is active, yet the docs promise keyboard navigation, screen reader announcements and focus management during drag; no test covers keyboard dragging.

**Why it matters:** Keyboard-only users cannot move cards, which contradicts the published docs and the repo's accessibility-first rule.

**Evidence notes:**
- `packages/design-toolkit/src/components/kanban/kanban.tsx:lines 54 and 81-86` -- useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } })) is the only sensor
- `packages/design-toolkit/src/components/kanban/kanban.docs.mdx:lines 421-427` -- Accessibility section lists keyboard navigation support and focus management during drag operations
- `packages/design-toolkit/src/components/kanban/kanban.test.tsx:describe blocks lines 130-1518` -- tests call moveCard, parseDropTarget and calculateClosestEdge directly; no keyboard interaction test

### EM-315 · Kanban failure paths are silent: useKanban has a default context so...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/kanban/context.tsx:lines 290-295 and 433-439`, `packages/design-toolkit/src/components/kanban/context.tsx:lines 26-31 and 355-359`, `packages/design-toolkit/src/components/kanban/kanban.test.tsx:lines 153-160 and 906-946`, `packages/design-toolkit/src/components/kanban/kanban.docs.mdx:line 36` (4 refs)

Kanban failure paths are silent: useKanban has a default context so its throw is dead code and components outside KanbanProvider quietly become no-ops, and moveCard rejects bad ids or canDrop false columns with console.error only, returning false although the MoveCard type says void.

**Why it matters:** A missing provider or a bad id gives no thrown error or callback, so the board just stops updating and the cause is only visible in the console.

**Evidence notes:**
- `packages/design-toolkit/src/components/kanban/context.tsx:lines 290-295 and 433-439` -- createContext has a non-null default (moveCard returns null) so the if (!context) throw never runs
- `packages/design-toolkit/src/components/kanban/context.tsx:lines 26-31 and 355-359` -- MoveCard is typed void but failure path logs console.error and returns false
- `packages/design-toolkit/src/components/kanban/kanban.test.tsx:lines 153-160 and 906-946` -- useKanban renders with no provider; invalid card or column ids only assert updateColumnState is not called
- `packages/design-toolkit/src/components/kanban/kanban.docs.mdx:line 36` -- docs state KanbanProvider is required

### EM-316 · Carousel Previous and Next use isDisabled (native disabled, confirmed...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/carousel/navigation.tsx:lines 44, 59, 86 and 101`, `packages/design-toolkit/src/components/carousel/carousel.docs.mdx:line 156`, `packages/design-toolkit/src/components/carousel/carousel.test.tsx:lines 72-75 and 93-96`, `packages/design-toolkit/src/components/carousel/viewer.tsx:lines 66-74` (4 refs)

Carousel Previous and Next use isDisabled (native disabled, confirmed by toBeDisabled assertions) at the boundaries while the docs claim aria-disabled; a focused Next button that disables on the last item drops keyboard focus, and the viewer has no live region or role announcing item changes.

**Why it matters:** Keyboard and screen reader users stepping through items lose focus at the ends and get no announcement of the new item, and the docs overstate the behavior.

**Evidence notes:**
- `packages/design-toolkit/src/components/carousel/navigation.tsx:lines 44, 59, 86 and 101` -- shouldDisablePrevious and shouldDisableNext passed to Button isDisabled
- `packages/design-toolkit/src/components/carousel/carousel.docs.mdx:line 156` -- docs say Previous and Next use aria-disabled at boundary positions
- `packages/design-toolkit/src/components/carousel/carousel.test.tsx:lines 72-75 and 93-96` -- tests assert toBeDisabled, which checks the disabled attribute rather than aria-disabled
- `packages/design-toolkit/src/components/carousel/viewer.tsx:lines 66-74` -- viewer renders media in plain divs with no aria-live, role or announcement

### EM-333 · All 266 icon components in packages/icons/src/icons are committed AND...

Confidence: CONFIRMED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/icons/package.json:lines 321 and 326-327`, `turbo.json:lines 13-15`, `packages/icons/AGENTS.md:line 10`, `packages/icons/tsdown.config.ts:lines 18-31`, `.github/workflows/ci.yml:lines 42-57`, `.github/workflows/release.yml:lines 45-47` (6 refs)

All 266 icon components in packages/icons/src/icons are committed AND regenerated by svgr as the first step of every build (now the generate task). src/svg is declared the source of truth, but tsdown packages only what is already in src/icons, and nothing in CI or release fails when committed generated output is stale against src/svg.

**Why it matters:** A contributor who adds or edits an SVG but forgets to commit the regenerated tsx or exports map gets a green CI, and the published package can differ from what is committed on main.

**Evidence notes:**
- `packages/icons/package.json:lines 321 and 326-327` -- build is pnpm tsdown only; generate runs generate:icons (svgr over src/svg), license, then biome check
- `turbo.json:lines 13-15` -- generate task is empty; build dependsOn generate, index, ^index, ^build
- `packages/icons/AGENTS.md:line 10` -- Treat src/svg as source of truth; regenerate React icon outputs instead of hand-editing generated files
- `packages/icons/tsdown.config.ts:lines 18-31` -- entry is src/icons only with exports true, so an SVG without a regenerated component is silently absent from dist
- `.github/workflows/ci.yml:lines 42-57` -- no git diff or clean-tree assertion after build
- `.github/workflows/release.yml:lines 45-47` -- publish-script is changeset:release which runs build then publishes the working tree

### EM-336 · Icons ship with no aria-hidden and no role. An untitled icon is...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `openspec/specs/land-defense-icons/spec.md:lines 118 and 138-142`, `packages/icons/svgr.config.mjs:lines 50-51`, `packages/icons/biome.json:line 7`, `packages/ntds/biome.json:line 7`, `packages/design-toolkit/src/components/icon/index.tsx:lines 63-77` (5 refs)

Icons ship with no aria-hidden and no role. An untitled icon is neither hidden from nor named for assistive technology, and hiding decorative icons is explicitly left to each consumer. The design-toolkit Icon wrapper does not add aria-hidden either, the Biome noSvgWithoutTitle rule is switched off in both packages, and a source SVG carrying aria-hidden would be passed through by svgo.

**Why it matters:** Icon-only buttons and decorative icons depend on every call site doing the right thing, and no lint rule or test catches a missing label or a missing aria-hidden.

**Evidence notes:**
- `openspec/specs/land-defense-icons/spec.md:lines 118 and 138-142` -- generated markup SHALL NOT contain aria-hidden or role; marking it decorative MUST remain the consumer's choice
- `packages/icons/svgr.config.mjs:lines 50-51` -- keepAriaAttrs true, keepRoleAttr false
- `packages/icons/biome.json:line 7` -- a11y noSvgWithoutTitle off
- `packages/ntds/biome.json:line 7` -- a11y noSvgWithoutTitle off
- `packages/design-toolkit/src/components/icon/index.tsx:lines 63-77` -- Icon renders a plain span with no aria-hidden despite the docblock promising proper accessibility support

### EM-341 · The source artwork for @accelint/icons lives outside the repo: icons...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `packages/icons/CHANGELOG.md:line 17 (3.0.0)`, `openspec/specs/land-defense-icons/spec.md:lines 167-168 (Scenario Source file is a byte copy of the artifact)` (2 refs)

The source artwork for @accelint/icons lives outside the repo: icons track the CORE design system Figma (per the 3.0.0 changelog), and the land-defense spec requires each new icon's source SVG to be a byte copy of an external artifact file (toolkit-24/<id>.svg) that is not committed here.

**Why it matters:** A new team cannot re-verify or update artwork without access to the design team's Figma and artifacts, and nothing in the repo says who owns the originals.

**Evidence notes:**
- `packages/icons/CHANGELOG.md:line 17 (3.0.0)` -- icons added to match CORE design system Figma
- `openspec/specs/land-defense-icons/spec.md:lines 167-168 (Scenario Source file is a byte copy of the artifact)` -- requires the source to match artifact file toolkit-24/<id>.svg, which is not in the repo

### EM-343 · Affiliation x platform coverage is uneven. Core React components...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/ntds/README.md:line 77`, `packages/ntds/src/spritesheets/masked.ts:lines 21-40`, `packages/ntds/src/constants.ts:lines 26-114`, `apps/docs/content/docs/packages/ntds/constants.mdx:line 115` (4 refs)

Affiliation x platform coverage is uneven. Core React components exist for only friend, hostile and unknown across 13 platforms (39 components) plus 8 generic symbols, a deliberate minimal set, although 7 affiliation colors are exported. The masked spritesheet carries all 7 affiliations (assumed-friend, neutral, pending, suspect added) for only air, land, surface and sub-surface; the other 9 platforms have just 3, so constants like HELICOPTER_NEUTRAL do not exist.

**Why it matters:** Code that builds a sprite or component key from platform plus affiliation breaks for missing combinations, and the gaps are not listed in any doc.

**Evidence notes:**
- `packages/ntds/README.md:line 77` -- core set adheres to a minimal set of icons for Hostile, Friendly and Unknown
- `packages/ntds/src/spritesheets/masked.ts:lines 21-40` -- AIR_NEUTRAL, AIR_SUSPECT, AIR_PENDING, AIR_ASSUMED_FRIEND exist but HELICOPTER_ has only FRIEND, HOSTILE, UNKNOWN
- `packages/ntds/src/constants.ts:lines 26-114` -- seven NTDS_COLOR_* exports including neutral, suspect, pending and assumed friend
- `apps/docs/content/docs/packages/ntds/constants.mdx:line 115` -- example switches over friend, hostile, neutral, unknown affiliations

### EM-350 · Neither package has tests, stories, or an in-repo consumer for its...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `packages/icons/ARCHITECTURE.md:line 138`, `packages/ntds/ARCHITECTURE.md:line 143`, `packages/ntds/tsconfig.json:line 4`, `packages/ntds/AGENTS.md:line 10` (4 refs)

Neither package has tests, stories, or an in-repo consumer for its output. The only users of @accelint/ntds in the repo are docs pages, ntds has no .storybook although its tsconfig includes ./.storybook/*.tsx, and both ARCHITECTURE docs state validation is only generation, build and downstream consumption. The package AGENTS.md rule to validate both consumer modes has no executable check.

**Why it matters:** Regressions in generated markup, export maps or sprite IDs are only found by downstream apps after publish, because the repo exercises none of them.

**Evidence notes:**
- `packages/icons/ARCHITECTURE.md:line 138` -- no notable package-local runtime test suite
- `packages/ntds/ARCHITECTURE.md:line 143` -- no notable package-local runtime test suite
- `packages/ntds/tsconfig.json:line 4` -- include lists ./.storybook/*.tsx which does not exist
- `packages/ntds/AGENTS.md:line 10` -- validate both consumer modes when symbols, colors or exports change

### EM-351 · Every icon file name is public API: package.json exports has one...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/icons/CHANGELOG.md:line 17 (3.0.0)`, `packages/icons/package.json:lines 22-284` (2 refs)

Every icon file name is public API: package.json exports has one subpath per icon (261 entries including the root), so renaming or removing an SVG is a semver-major change; the 3.0.0 rename of TrackHistory to AirTrackHistory shipped as a major.

**Why it matters:** Designers renaming assets in Figma translate directly into breaking npm releases, so naming needs review before merge, not after.

**Evidence notes:**
- `packages/icons/CHANGELOG.md:line 17 (3.0.0)` -- Rename TrackHistory > AirTrackHistory shipped as a Major Change
- `packages/icons/package.json:lines 22-284` -- 261 exports entries, auto-generated by tsdown exports true

### EM-353 · Theming is driven by a class or data-theme attribute on an ancestor,...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-foundation/src/index.css:lines 65-75`, `packages/design-foundation/src/variants/variants.css:lines 95-96`, `packages/design-foundation/src/tokens/themes.css:lines 20-24`, `openspec/changes/refactor-light-dark-css/design.md:Decision 1 lines 35-36` (4 refs)

Theming is driven by a class or data-theme attribute on an ancestor, not by prefers-color-scheme: semantic tokens are single light-dark() declarations and color-scheme is set only by the dark and light variants (.dark, .light, [data-theme]) applied to every element, so with no such ancestor the tokens resolve to their light values.

**Why it matters:** A consumer that omits the dark or light class on html gets light colors regardless of OS preference or the ThemeProvider default of dark, so every integration has to set the class itself.

**Evidence notes:**
- `packages/design-foundation/src/index.css:lines 65-75` -- @layer theme { * { @variant dark { color-scheme: dark } @variant light { color-scheme: light } } } is the only place color-scheme is set
- `packages/design-foundation/src/variants/variants.css:lines 95-96` -- dark and light custom variants match only .dark/.light and [data-theme] ancestors, no media query
- `packages/design-foundation/src/tokens/themes.css:lines 20-24` -- every semantic token is light-dark(var(--primitive-x, fallback), var(--primitive-y, fallback))
- `openspec/changes/refactor-light-dark-css/design.md:Decision 1 lines 35-36` -- prefers-color-scheme alternative explicitly rejected; grep finds no prefers-color-scheme anywhere in packages/design-foundation/src

### EM-375 · The density-variant-type spec matches the code: DensityVariant is...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/lib/types.ts:line 99`, `packages/design-toolkit/src/components/tree/types.ts:line 24`, `packages/design-toolkit/src/components/list/types.ts:line 25`, `packages/design-toolkit/src/lib/types.test-d.ts:line 21`, `packages/design-toolkit/src/index.ts:line 763` (5 refs)

The density-variant-type spec matches the code: DensityVariant is exactly cozy, compact and crammed in lib/types.ts, Tree aliases it in full as TreeStyleVariant, List, Menu and Accordion use Exclude<DensityVariant, 'crammed'>, and a type-level test file imports it.

**Why it matters:** No spec-versus-code drift to chase for density; the only open item is the provisional subset follow-up.

**Evidence notes:**
- `packages/design-toolkit/src/lib/types.ts:line 99` -- export type DensityVariant = 'cozy' | 'compact' | 'crammed'
- `packages/design-toolkit/src/components/tree/types.ts:line 24` -- export type TreeStyleVariant = DensityVariant
- `packages/design-toolkit/src/components/list/types.ts:line 25` -- ListItemVariant = Exclude<DensityVariant, 'crammed'>
- `packages/design-toolkit/src/lib/types.test-d.ts:line 21` -- type-level test imports DensityVariant
- `packages/design-toolkit/src/index.ts:line 763` -- DensityVariant exported from the package root

### EM-376 · At the time of reading, the committed generated variants.css matches...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `packages/design-foundation/src/variants/variants.css:lines 13-96`, `packages/design-foundation/src/variants/variants.json:lines 2-121`, `packages/design-foundation/src/tokens/semantic.json:light and dark trees` (3 refs)

At the time of reading, the committed generated variants.css matches variants.json entry for entry (84 custom variants in the same order, which sets precedence), and the light and dark semantic trees in semantic.json have identical key sets (90 tokens each), so the generated token and variant files were in sync with their sources.

**Why it matters:** Gives a clean baseline: any future diff in generated files after a build indicates a real source change or a generator behavior change.

**Evidence notes:**
- `packages/design-foundation/src/variants/variants.css:lines 13-96` -- 84 @custom-variant lines compared against variants.json by script with zero differences
- `packages/design-foundation/src/variants/variants.json:lines 2-121` -- key order is the precedence order; dark then light are last
- `packages/design-foundation/src/tokens/semantic.json:light and dark trees` -- 90 leaf tokens in each tree, no light-only or dark-only keys

### EM-377 · WebSocket reconnect schedule is 1s doubling per attempt up to a 15s...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/stream/src/transport.ts:lines 71-73 and 134-145`, `packages/stream/src/__tests__/transport.test.ts:test 'reconnects with doubling backoff after server-side closes' (line 120) and 'intentional close() does not report an error' (line 163)` (2 refs)

WebSocket reconnect schedule is 1s doubling per attempt up to a 15s ceiling (1s, 2s, 4s, 8s, 15s, 15s...), the attempt counter resets to zero on any successful open, close() cancels the pending timer, and an intentional close() reports no error. The constants are private module consts, not exported or configurable per stream.

**Why it matters:** A new team can tune or replace the backoff only by editing transport.ts, and the 15s ceiling is unverified by tests.

**Evidence notes:**
- `packages/stream/src/transport.ts:lines 71-73 and 134-145` -- WS_RECONNECT_BASE_MS 1_000, WS_RECONNECT_MAX_MS 15_000, delay = min(base * 2 ** attempt, max)
- `packages/stream/src/__tests__/transport.test.ts:test 'reconnects with doubling backoff after server-side closes' (line 120) and 'intentional close() does not report an error' (line 163)` -- asserts 1s then 2s retry and reset-on-open; the 15s ceiling itself is never reached in any test

### EM-389 · cache.remove() / client.clear() (what the devtools Close and Clear...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream/src/react/__tests__/close-self-heal.test.tsx:lines 98-114 and test at line 114 (StrictMode)`, `packages/stream/src/react/use-stream.ts:lines 65-67`, `packages/stream-devtools/src/types.ts:StreamDevtoolsActions.close comment` (3 refs)

cache.remove() / client.clear() (what the devtools Close and Clear All buttons call) is a soft reset for mounted hooks, not a disconnect: removal dispatches DISCONNECTED, the observer re-renders, the every-render setOptions effect rebuilds the stream under the same hash, and a fresh connection opens ('self-heal'). There is no way to force-disconnect a stream that has mounted observers except enabled=false or pause(), which themselves only detach and let the stream linger.

**Why it matters:** Anyone wiring logout, kill-switch or 'Close' UI to client.clear() while subscribed components are mounted will see connections immediately reopen.

**Evidence notes:**
- `packages/stream/src/react/__tests__/close-self-heal.test.tsx:lines 98-114 and test at line 114 (StrictMode)` -- after cache.remove(firstStream) the hook is connected again with a different Stream instance, including under StrictMode
- `packages/stream/src/react/use-stream.ts:lines 65-67` -- useEffect(() => observer.setOptions(options), [observer, options]) runs on every render because options is a new object
- `packages/stream-devtools/src/types.ts:StreamDevtoolsActions.close comment` -- 'cache.remove(stream) - mounted observers self-heal on next render'

### EM-411 · The workspace directory and published name differ...

Confidence: CONFLICTING
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `packages/web-worker/package.json:lines 2 and 63`, `packages/web-worker/catalog-info.yaml:lines 5 and 13`, `.github/ISSUE_TEMPLATE/bug_report.yml:line 97`, `apps/docs/content/docs/packages/websocket/index.mdx:line 26`, `ARCHITECTURE.md:line 33` (5 refs)

The workspace directory and published name differ (packages/web-worker vs @accelint/worker) and references are inconsistent: package.json subPath, the catalog-info edit URL and the bug-report issue template use web-worker, the docs site lives under packages/worker, and the websocket docs link to @accelint/web-worker via ../worker.md, a path that does not exist.

**Why it matters:** pnpm --filter with the directory-derived name, changeset names and doc links miss the package, and bug reports can name a package that does not exist on npm.

**Evidence notes:**
- `packages/web-worker/package.json:lines 2 and 63` -- name @accelint/worker, subPath packages/web-worker
- `packages/web-worker/catalog-info.yaml:lines 5 and 13` -- name accelint_worker, edit-url points at packages/web-worker
- `.github/ISSUE_TEMPLATE/bug_report.yml:line 97` -- package dropdown option web-worker
- `apps/docs/content/docs/packages/websocket/index.mdx:line 26` -- link text @accelint/web-worker to ../worker.md
- `ARCHITECTURE.md:line 33` -- root doc notes web-worker is published as @accelint/worker

### EM-413 · The logger README says the env option affects whether callsite and...

Confidence: CONFLICTING
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/logger/README.md:line 85`, `packages/logger/src/plugins/callsite.ts:lines 68-71 and 82`, `packages/logger/src/plugins/environment.ts:lines 24-27 and 39`, `packages/logger/src/default/bootstrap.ts:lines 71-72 and 83-84` (4 refs)

The logger README says the env option affects whether callsite and environment data is included, but env only feeds isProductionEnv, which both plugins document as reserved for future use with no effect; callsite and server fields are always injected, and isServer is simply typeof window === 'undefined', so web workers are classified as server.

**Why it matters:** Setting env production does not remove per-log stack capture or the extra fields, so teams expecting a leaner production logger will not get one.

**Evidence notes:**
- `packages/logger/README.md:line 85` -- env: affects whether callsite and environment data is included
- `packages/logger/src/plugins/callsite.ts:lines 68-71 and 82` -- isProductionEnv reserved for future use; currently has no effect
- `packages/logger/src/plugins/environment.ts:lines 24-27 and 39` -- same reserved-for-future-use note
- `packages/logger/src/default/bootstrap.ts:lines 71-72 and 83-84` -- isProductionEnv from env; isServer from typeof window; both plugins always registered

### EM-414 · package.json and the README describe @accelint/temporal as offering...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/temporal/package.json:line 3`, `packages/temporal/README.md:line 3`, `packages/temporal/src/index.ts:lines 17-18`, `apps/docs/content/docs/packages/temporal/index.mdx:line 3` (4 refs)

package.json and the README describe @accelint/temporal as offering parsing, formatting and manipulating dates and times, but src exports only setClockInterval, setClockTimeout, remainder and callNextSecond; there is no date parsing, formatting or timezone handling anywhere in the package, and the docs site describes it as clock-aligned timing only.

**Why it matters:** Anyone choosing this package for date, DST or timezone work will find nothing, so those needs must be met elsewhere and the metadata should be corrected.

**Evidence notes:**
- `packages/temporal/package.json:line 3` -- description mentions parsing, formatting, manipulating dates and times
- `packages/temporal/README.md:line 3` -- same description
- `packages/temporal/src/index.ts:lines 17-18` -- only the two timers and two timer utils are exported
- `apps/docs/content/docs/packages/temporal/index.mdx:line 3` -- description focuses on clock-aligned timing operations

### EM-417 · The hotkey README promises conflict prevention (each shortcut...

Confidence: CONFLICTING
Category: product-user
Severity: high
First seen: 2026-12-03
Evidence: `packages/hotkey-manager/README.md:line 9`, `packages/hotkey-manager/ARCHITECTURE.md:lines 72 and 137`, `packages/hotkey-manager/src/stores/hotkey-store/index.ts:lines 105-117`, `packages/hotkey-manager/src/actions/handle-on-key-down/index.ts:lines 42-76` (4 refs)

The hotkey README promises conflict prevention (each shortcut triggers only one action), but conflicts only produce a console.warn at registration and are checked against all registered hotkeys, active or not; at dispatch every active config for the key combination fires, with no priority, ordering or stop mechanism. ignoreConflicts only silences the warning.

**Why it matters:** Two components or packages binding the same combination will both fire with only a dev-console warning, producing duplicate side effects that the docs say cannot happen.

**Evidence notes:**
- `packages/hotkey-manager/README.md:line 9` -- Conflict Prevention: Ensures each keyboard shortcut triggers only one action
- `packages/hotkey-manager/ARCHITECTURE.md:lines 72 and 137` -- conflict prevention and avoiding accidental double-binding
- `packages/hotkey-manager/src/stores/hotkey-store/index.ts:lines 105-117` -- only console.warn when registeredKeyCombinations already has the key
- `packages/hotkey-manager/src/actions/handle-on-key-down/index.ts:lines 42-76` -- for each config of configs runs onKeyDown and onKeyHeld

### EM-418 · The README says macOS style conversion (ctrl to cmd, meta to ctrl) is...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/hotkey-manager/README.md:lines 211-223`, `packages/hotkey-manager/src/constants.ts:line 48`, `packages/hotkey-manager/src/actions/register-hotkey/index.ts:lines 54-60`, `packages/hotkey-manager/src/lib/is-mac/index.ts:lines 29-30` (4 refs)

The README says macOS style conversion (ctrl to cmd, meta to ctrl) is applied by default, but KEY_COMBINATION_DEFAULTS sets autoMacStyle to false and registerHotkey spreads those defaults, so no conversion happens unless a key opts in; the README examples set autoMacStyle explicitly in a way that hides the discrepancy. isMac is also a one-time userAgent substring check for 'Mac', evaluated at import.

**Why it matters:** Shortcuts authored as ctrl+s will stay Ctrl on macOS, and UA sniffing also matches iOS and iPadOS user agents, so platform behavior differs from what the docs describe.

**Evidence notes:**
- `packages/hotkey-manager/README.md:lines 211-223` -- By default, the library automatically converts Windows-style shortcuts to macOS conventions
- `packages/hotkey-manager/src/constants.ts:line 48` -- autoMacStyle: false in KEY_COMBINATION_DEFAULTS
- `packages/hotkey-manager/src/actions/register-hotkey/index.ts:lines 54-60` -- defaults spread before the caller's key
- `packages/hotkey-manager/src/lib/is-mac/index.ts:lines 29-30` -- isClient && navigator.userAgent.indexOf('Mac') !== -1, computed at module load

### EM-433 · The seven core-libs packages (core, predicates, math, temporal,...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `packages/core/tsconfig.json:references array`, `packages/core/package.json:scripts.typecheck`, `.github/workflows/ci.yml:line 51`, `turbo.json:line 41` (4 refs)

The seven core-libs packages (core, predicates, math, temporal, formatters, constants, converters) now use a solution-style tsconfig.json that references tsconfig.dist.json (shipped source, extends library-isolated, excludes tests and test-d files, used by tsdown via the tsconfig option) and tsconfig.dev.json (extends dist, sets isolatedDeclarations false and noEmit, includes all of ./src). Each package has a typecheck script running tsc --noEmit -p tsconfig.dev.json, and CI runs pnpm run typecheck at ci.yml line 51 through a turbo typecheck task.

**Why it matters:** A new team can rely on CI type-checking source and tests in these packages. Always run tsc via the package typecheck script, because a bare tsc --noEmit checks 0 files on the solution config.

**Evidence notes:**
- `packages/core/tsconfig.json:references array` -- references tsconfig.dist.json and tsconfig.dev.json, files is empty
- `packages/core/package.json:scripts.typecheck` -- pnpm tsc --noEmit -p tsconfig.dev.json
- `.github/workflows/ci.yml:line 51` -- run: pnpm run typecheck
- `turbo.json:line 41` -- typecheck task defined

### EM-435 · Timer handles in temporal setClockInterval and setClockTimeout are...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/temporal/src/timers/index.ts:lines 35 and 88` (1 ref)

Timer handles in temporal setClockInterval and setClockTimeout are now typed ReturnType of setTimeout instead of number. Under the dom plus node typings the previous number type conflicted with Node's Timeout return, so the package is now environment-neutral at the type level.

**Why it matters:** Reassuring for Node and browser consumers; do not revert to number when editing the timers.

**Evidence notes:**
- `packages/temporal/src/timers/index.ts:lines 35 and 88` -- let timeout: ReturnType<typeof setTimeout> | undefined

### EM-436 · isValid255Channel is documented as rejecting NaN and Infinity and...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/predicates/src/is-valid-255-channel/index.ts:export isValid255Channel` (1 ref)

isValid255Channel is documented as rejecting NaN and Infinity and accepting decimals in 0 to 255 inclusive; the behavior is Number.isFinite plus range checks, so fractional channel values such as 127.5 are valid even though 8-bit color channels are normally integers.

**Why it matters:** Callers that need integer channels (for example canvas or deck.gl uint8 colors) must add their own integer check; the predicate will not catch fractional values.

**Evidence notes:**
- `packages/predicates/src/is-valid-255-channel/index.ts:export isValid255Channel` -- Number.isFinite(n) && n >= 0 && n <= 255; docblock says decimals allowed

### EM-438 · Tooltip now creates its overlay container only inside an effect and...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `packages/design-toolkit/src/components/tooltip/index.tsx:lines 52-72`, `packages/design-toolkit/src/components/tooltip/types.ts:parentRef JSDoc`, `packages/design-toolkit/CHANGELOG.md:12.1.0 Patch Changes` (3 refs)

Tooltip now creates its overlay container only inside an effect and only once parentRef.current is mounted. Without a parentRef, or if the parentRef element is not yet mounted, the tooltip portals into document.body. The container is created once and kept when the parentRef object identity changes.

**Why it matters:** Consumers who pass a parentRef to an element that mounts later (conditional render, portal, Suspense) get a body-level tooltip, with no warning. The container is also never recreated if the parent element is swapped later. This narrows the SSR/parentRef uncertainty in EM-283 but does not remove it.

**Evidence notes:**
- `packages/design-toolkit/src/components/tooltip/index.tsx:lines 52-72` -- useEffect creates the div only if parentRef?.current is truthy and no container exists; otherwise sets the container to null
- `packages/design-toolkit/src/components/tooltip/types.ts:parentRef JSDoc` -- Defaults to document.body; the element must be mounted when the tooltip mounts
- `packages/design-toolkit/CHANGELOG.md:12.1.0 Patch Changes` -- 121a6ac: no detached overlay container when no parentRef is provided

### EM-439 · createLoggerDomain cannot make a child logger more verbose. The base...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/design-toolkit/src/utils/logger/index.ts:bootstrap call and createLoggerDomain JSDoc` (1 ref)

createLoggerDomain cannot make a child logger more verbose. The base design-toolkit logger is bootstrapped with level 'error' and every child shares its transport, so passing 'debug' or 'warn' still prints errors only. Only 'fatal' changes output, by hiding errors. Consumers cannot turn on design-toolkit debug logging.

**Why it matters:** A team debugging a design-toolkit component will not get verbose output by setting a level. Enabling it needs a code change to the base bootstrap level.

**Evidence notes:**
- `packages/design-toolkit/src/utils/logger/index.ts:bootstrap call and createLoggerDomain JSDoc` -- level: 'error'; JSDoc: level can only make a child quieter

### EM-440 · SidenavLink decides whether a link is external differently on the...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/design-toolkit/src/components/sidenav/link.tsx:isExternal function and remarks`, `packages/design-toolkit/CHANGELOG.md:12.1.0 Minor Changes` (2 refs)

SidenavLink decides whether a link is external differently on the server and after hydration. During SSR and the hydration render, only absolute http(s) and protocol-relative URLs count as external. After hydration, an origin comparison against window.location takes over, so same-origin absolute URLs lose the arrow and mailto: or tel: links gain it. The arrow can therefore change visibly right after hydration.

**Why it matters:** This is a minor behavior change from earlier versions, where every SidenavLink showed the arrow. It can cause a visual flash or snapshot diffs in SSR apps, and consumers must use hideArrow to suppress it.

**Evidence notes:**
- `packages/design-toolkit/src/components/sidenav/link.tsx:isExternal function and remarks` -- isSSR branch uses ABSOLUTE_URL regex; otherwise new URL(href, window.location.href).origin comparison
- `packages/design-toolkit/CHANGELOG.md:12.1.0 Minor Changes` -- SidenavLink shows arrow only for external links; new hideArrow prop and SidenavMenuLink

### EM-443 · design-foundation moved its Tailwind setup (layer order, tailwindcss...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `packages/design-foundation/src/theme.css:lines 12-40`, `packages/design-foundation/package.json:scripts.build`, `packages/design-foundation/turbo.json:tasks.generate` (3 refs)

design-foundation moved its Tailwind setup (layer order, tailwindcss import, theme and variant imports, custom bg-*, fg-*, icon-*, outline-*, shadow-* and text-* utilities) from index.css into a new theme.css. index.css now only imports fonts, the @theme font and palette block, and theme.css. The build script no longer runs the generate step, so generated tokens.css, themes.css and variants.css must be committed and regenerated by the turbo generate task.

**Why it matters:** Editing primitive.json or semantic.json no longer updates tokens at build time. Developers must run the generate task or commit regenerated output, or published CSS will silently use stale tokens. The package.json exports only './styles' (dist/index.css) and no subpath exposes theme.css.

**Evidence notes:**
- `packages/design-foundation/src/theme.css:lines 12-40` -- @layer order, @import tailwindcss, themes.css, variants.css, and the @theme block
- `packages/design-foundation/package.json:scripts.build` -- build is now 'pnpm tsdown' (was 'pnpm generate && pnpm tsdown')
- `packages/design-foundation/turbo.json:tasks.generate` -- generate inputs include src/theme.css; outputs are tokens.css, themes.css, index.ts, variants.css

### EM-444 · design-toolkit and design-foundation moved CSS formatting from...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-15
Evidence: `packages/design-toolkit/turbo.json:tasks`, `packages/design-foundation/package.json:scripts`, `packages/design-foundation/ARCHITECTURE.md:section 8 Code Quality Tools` (3 refs)

design-toolkit and design-foundation moved CSS formatting from Prettier with prettier-plugin-tailwindcss to Oxfmt (oxfmt.config.ts, format:css scripts), and both packages gained their own turbo.json. In design-toolkit, format, format:check and check depend on ^generate so that foundation tokens exist first. design-foundation gained a typecheck script that runs tsc against tsconfig.dev.json.

**Why it matters:** Class-order sorting that came from the Prettier Tailwind plugin is now Oxfmt's responsibility. Reviewers should confirm whether Oxfmt enforces Tailwind class order. Format tasks now fail or run stale on a clean checkout if ^generate is not wired.

**Evidence notes:**
- `packages/design-toolkit/turbo.json:tasks` -- format, format:check and check dependsOn ^generate
- `packages/design-foundation/package.json:scripts` -- format:css uses oxfmt; typecheck is pnpm tsc --noEmit -p tsconfig.dev.json
- `packages/design-foundation/ARCHITECTURE.md:section 8 Code Quality Tools` -- Oxfmt for CSS-oriented formatting

### EM-445 · design-toolkit's src/index.ts is generated, and the latest...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/design-toolkit/src/index.ts:export lines for ProgressBar, SaveIndicator and Status`, `packages/design-toolkit/CHANGELOG.md:12.1.0` (2 refs)

design-toolkit's src/index.ts is generated, and the latest regeneration added ProgressBar, SaveIndicator and their types (CircularProps, LinearProps, ProgressBarProps, SaveIndicatorProps, Status) to the public export surface. The exported type name Status is generic and could collide in consumer barrels. Also, 12.1.0 changelog entries exist for DrawerLayout tracks, SidenavMenuLink and hideArrow, but the new components have no matching entry in the CHANGELOG diff reviewed.

**Why it matters:** Public API additions are semver-minor. A new team should check that a changeset exists for ProgressBar and SaveIndicator before release, and consider whether exporting a bare Status type is intentional.

**Evidence notes:**
- `packages/design-toolkit/src/index.ts:export lines for ProgressBar, SaveIndicator and Status` -- export { SaveIndicator } ...; export type { SaveIndicatorProps, Status }
- `packages/design-toolkit/CHANGELOG.md:12.1.0` -- lists DrawerLayout tracks, Sidenav link changes and the Tooltip patch only

### EM-446 · CONTRIBUTING.md (rewritten in this period) states that every new or...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-15
Evidence: `CONTRIBUTING.md:section design-toolkit (components), checklist rows 4 and 5`, `apps/next/src/features:directory listing`, `packages/design-toolkit/src/components:directory listing` (3 refs)

CONTRIBUTING.md (rewritten in this period) states that every new or changed design-toolkit component needs a Storybook docs page, a visual regression test and a MemLab memory leak test, but the repo does not meet that bar today: design-toolkit has 61 component folders while apps/next has 53 feature folders, 48 visual.tsx files and only 13 memlab.ts files, and the newly added progress-bar and save-indicator components have no apps/next feature folder at all.

**Why it matters:** A new team will be told by CONTRIBUTING that a gate exists that nothing enforces; recent components shipped without it, so reviewers must decide whether to backfill or relax the rule.

**Evidence notes:**
- `CONTRIBUTING.md:section design-toolkit (components), checklist rows 4 and 5` -- Visual regression test and Memory leak test listed as required for every new component and every change
- `apps/next/src/features:directory listing` -- 13 *.memlab.ts and 48 *.visual.tsx files; no progress-bar or save-indicator folder
- `packages/design-toolkit/src/components:directory listing` -- progress-bar and save-indicator present among 61 component folders

### EM-447 · The committed MemLab baseline (refreshed 2026-11-19 at commit...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `apps/next/src/memlab/config/.memlab-baseline.json:components.avatar`, `apps/next/src/memlab/config/thresholds.json:components.avatar`, `.github/workflows/memlab.yml:lines 84 and 195-198` (3 refs)

The committed MemLab baseline (refreshed 2026-11-19 at commit cd7433b3) records avatar as passed:false with 5 leaked objects and 326280 retained bytes, which exceeds the avatar threshold of 196000 bytes (the 7-object cap is not exceeded); the baseline was regenerated with a failing component and now pins a commit hash that is no longer HEAD.

**Why it matters:** Either the avatar threshold is stale or the avatar test fails CI; a team taking over should verify whether memlab.yml is currently green before trusting the baseline as a regression reference.

**Evidence notes:**
- `apps/next/src/memlab/config/.memlab-baseline.json:components.avatar` -- leakCount 5, totalRetainedSize 326280, passed false, commitHash cd7433b3
- `apps/next/src/memlab/config/thresholds.json:components.avatar` -- maxLeakedObjects 7, maxRetainedSize 196000, notes blame Radix useImageLoadingStatus Image objects
- `.github/workflows/memlab.yml:lines 84 and 195-198` -- memlab:ci failure is captured via || echo MEMLAB_FAILED and then fails the job at the end

### EM-448 · The tooltip MemLab leak allowance was tightened to zero in this...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `apps/next/src/features/tooltip/tooltip.memlab.ts:around line 76`, `apps/next/src/memlab/config/thresholds.json:components.tooltip` (2 refs)

The tooltip MemLab leak allowance was tightened to zero in this period: expectedLeaks: 3 was removed from tooltip.memlab.ts in favour of an explicit cleanup step (move mouse away, toggle tooltips, wait for container hidden), and thresholds.json maxLeakedObjects went from 2 to 0; the baseline records tooltip at 0 leaks versus 3 leaks in the older Dec-2025 history entry.

**Why it matters:** The earlier belief that floating-ui causes unavoidable tooltip leaks is no longer recorded; the zero-tolerance result depends on the new cleanup sequence and fixed waits, so changes to tooltip unmounting may reintroduce failures that look like flakes.

**Evidence notes:**
- `apps/next/src/features/tooltip/tooltip.memlab.ts:around line 76` -- expectedLeaks 3 comment about floating-ui replaced by cleanup callback
- `apps/next/src/memlab/config/thresholds.json:components.tooltip` -- maxLeakedObjects 0, note about floating positioning removed

### EM-452 · Published packages dropped the engines.pnpm constraint while the...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-15
Evidence: `.changeset/drop-engines-pnpm.md:body`, `openspec/config.yaml:context, Package manager`, `CONTRIBUTING.md:section Set up your machine` (3 refs)

Published packages dropped the engines.pnpm constraint while the monorepo requires pnpm >=12 through the root devEngines.packageManager plus packageManager pnpm@12.21.0; CONTRIBUTING.md, per-package ARCHITECTURE.md and openspec/config.yaml now defer to the root packageManager field instead of naming a version, and CONTRIBUTING separately states Node 24 or newer for development while published packages support Node 22+.

**Why it matters:** The root packageManager field is now the single source of truth for pnpm; consumers on any pnpm version are accepted, so pnpm-specific install behaviour is no longer guarded for consumers.

**Evidence notes:**
- `.changeset/drop-engines-pnpm.md:body` -- Removes engines.pnpm; monorepo requires pnpm >=12 via root devEngines.packageManager; Node >=22 unchanged
- `openspec/config.yaml:context, Package manager` -- pnpm version pinned by the root packageManager field (source of truth)
- `CONTRIBUTING.md:section Set up your machine` -- Node.js 24 or newer; corepack enable pnpm

### EM-453 · The lefthook pre-push JSDoc audit is deliberately non-blocking...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-15
Evidence: `lefthook.yml:pre-push, job validate-docblocks`, `openspec/config.yaml:context, Linting/Formatting` (2 refs)

The lefthook pre-push JSDoc audit is deliberately non-blocking (audit:docblocks || true) while typecheck, typecheck:scripts, lint:deps, lint:package and lint:fs do block; openspec/config.yaml documents this, so documentation quality has no enforced gate locally or, as far as inspected, in CI.

**Why it matters:** JSDoc and API docs can drift from code without failing any hook; reliance is on the accelint-api-docs skill and reviewers.

**Evidence notes:**
- `lefthook.yml:pre-push, job validate-docblocks` -- run: pnpm run audit:docblocks || true
- `openspec/config.yaml:context, Linting/Formatting` -- Pre-push runs a non-blocking JSDoc audit plus typecheck, lint:deps, lint:package, lint:fs

### EM-454 · Generated-source tasks now run through a cached Turbo generate task...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `openspec/specs/generation-task-orchestration/spec.md:Requirement: Cross-package reads wait for generation`, `.changeset/coordinate-turbo-generation-tasks.md:body`, `openspec/config.yaml:context, Build orchestration` (3 refs)

Generated-source tasks now run through a cached Turbo generate task before index and build (NTDS, icons, design-foundation), and the design-toolkit format, format:check and check tasks depend on design-foundation generation because its CSS formatter reads design-foundation theme files; the generate dependency edges live in package-level turbo.json files rather than the root.

**Why it matters:** Adding a new generator or a cross-package reader requires wiring turbo.json edges and cache inputs by hand; a missing edge shows up as nondeterministic or stale output.

**Evidence notes:**
- `openspec/specs/generation-task-orchestration/spec.md:Requirement: Cross-package reads wait for generation` -- design-foundation generation is a dependency of design-toolkit format, format:check and check
- `.changeset/coordinate-turbo-generation-tasks.md:body` -- Runs generated-source tasks through Turbo before package indexing and builds
- `openspec/config.yaml:context, Build orchestration` -- NTDS index depends on generate, license depends on index

### EM-456 · Generation was split out of build in icons and ntds. The package...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `packages/icons/package.json:scripts.build and scripts.generate`, `turbo.json:tasks.build.dependsOn`, `packages/icons/turbo.json:tasks.generate` (3 refs)

Generation was split out of build in icons and ntds. The package build script is now just tsdown, and a new cached Turbo generate task (declared in the root turbo.json and extended per package) runs before build, so the root pnpm build still regenerates components. Running pnpm build inside the package alone no longer regenerates src/icons or src/core.

**Why it matters:** A new team must use the root or turbo build (or run pnpm generate) after editing an SVG, otherwise dist silently lacks the new component.

**Evidence notes:**
- `packages/icons/package.json:scripts.build and scripts.generate` -- build is pnpm tsdown; generate runs generate:icons, license, check
- `turbo.json:tasks.build.dependsOn` -- build depends on generate, index, ^index, ^build
- `packages/icons/turbo.json:tasks.generate` -- inputs src/svg/**, template.js, svgr config; outputs src/icons/**

### EM-457 · Masked spritesheet generation is no longer part of the ntds build or...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `packages/ntds/AGENTS.md:line 10`, `packages/ntds/package.json:scripts.generate:masked`, `packages/ntds/ARCHITECTURE.md:section 6 CI/CD Pipeline` (3 refs)

Masked spritesheet generation is no longer part of the ntds build or CI. It is a manual generate:masked script that needs the external spreet binary, and the spritesheet outputs (masked.png, masked.json, masked.ts) are committed. Nothing automated detects drift between icons/masked and the committed atlas.

**Why it matters:** Changing icons/masked requires a developer with spreet installed to regenerate and commit the atlas by hand; a forgotten regeneration ships stale sprites with no CI signal.

**Evidence notes:**
- `packages/ntds/AGENTS.md:line 10` -- generate:masked requires spreet and is not part of pnpm build
- `packages/ntds/package.json:scripts.generate:masked` -- smeegl --target SPRITESHEET --crc DEC, run manually
- `packages/ntds/ARCHITECTURE.md:section 6 CI/CD Pipeline` -- Masked spritesheet generation is manual and requires spreet

### EM-459 · Generated icon and ntds components now carry an explicit JSX.Element...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/icons/src/template.js:lines 23-33`, `packages/icons/tsconfig.json:line 3`, `packages/ntds/package.json:scripts.typecheck` (3 refs)

Generated icon and ntds components now carry an explicit JSX.Element return type, and both packages moved to the library-isolated tsconfig preset with a new typecheck script (tsc --noEmit). The SVGR template and smeegl React output were updated together, which touched all 47 ntds core files.

**Why it matters:** Icons and ntds are now covered by the repo typecheck gate; hand-edited generated files or a template change must keep isolatedDeclarations-style explicit types.

**Evidence notes:**
- `packages/icons/src/template.js:lines 23-33` -- imports type JSX from react and annotates the component return type
- `packages/icons/tsconfig.json:line 3` -- extends tsc/dom/library-isolated
- `packages/ntds/package.json:scripts.typecheck` -- pnpm tsc --noEmit -p tsconfig.json

### EM-460 · The engines.pnpm pin was removed from icons and ntds. Docs now defer...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-15
Evidence: `packages/icons/package.json:engines`, `packages/icons/ARCHITECTURE.md:section 7 Local Setup` (2 refs)

The engines.pnpm pin was removed from icons and ntds. Docs now defer to the root packageManager field for the pnpm version, so published packages no longer declare a pnpm requirement.

**Why it matters:** The pnpm version to use lives in one place (root package.json); consumers installing with older pnpm get no engine warning.

**Evidence notes:**
- `packages/icons/package.json:engines` -- only node >=22 remains
- `packages/icons/ARCHITECTURE.md:section 7 Local Setup` -- Use the pnpm version pinned by the root packageManager field

### EM-463 · geo and map-toolkit shipped source is now compiled under...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `packages/geo/tsconfig.dist.json:line 3`, `packages/map-toolkit/tsconfig.dev.json:compilerOptions`, `packages/geo/tsdown.config.ts:line 18` (3 refs)

geo and map-toolkit shipped source is now compiled under isolatedDeclarations: every exported value needs an explicit type annotation, and the two packages use a solution-style tsconfig (tsconfig.dist.json for shipped source via tsdown, tsconfig.dev.json for tests). map-toolkit's dev config turns isolatedDeclarations off, so only dist typechecking enforces the rule.

**Why it matters:** New exports without explicit return or const types fail pnpm typecheck; the many verbose type annotations added to stores and constants are intentional, not noise to simplify away.

**Evidence notes:**
- `packages/geo/tsconfig.dist.json:line 3` -- extends @accelint/typescript-config/tsc/dom/library-isolated
- `packages/map-toolkit/tsconfig.dev.json:compilerOptions` -- isolatedDeclarations: false
- `packages/geo/tsdown.config.ts:line 18` -- tsconfig: tsconfig.dist.json

### EM-464 · The MGRS parse regex was rewritten to avoid quadratic backtracking....

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `packages/geo/src/coordinates/mgrs/parser.ts:lines 19-23` (1 ref)

The MGRS parse regex was rewritten to avoid quadratic backtracking. It now assumes whitespace-normalized input (single optional spaces) and requires a space between easting and northing digit groups, so unseparated easting+northing digit runs are no longer split by the pattern.

**Why it matters:** Input normalization upstream is now load-bearing for MGRS error detail and parsing; changes to normalize.ts can silently alter MGRS acceptance or error messages.

**Evidence notes:**
- `packages/geo/src/coordinates/mgrs/parser.ts:lines 19-23` -- comment: two adjacent optional digit groups backtrack quadratically; PATTERN_PARTS uses ' ?' and (?: (\d+...))?

### EM-466 · getViewportBounds no longer returns undefined on failure: when...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts:lines 16 and 21-35` (1 ref)

getViewportBounds no longer returns undefined on failure: when corners cannot be unprojected or an exception occurs it returns an empty 0,0,0,0 Bounds, and the JSDoc and example were updated to match. Callers cannot distinguish a failed computation from a real empty viewport.

**Why it matters:** Grid layers (GARS/MGRS) will render for a degenerate area rather than skipping; a team debugging missing grids should check this fallback first.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts:lines 16 and 21-35` -- EMPTY_BOUNDS constant; doc: returns an empty 0,0,0,0 bounds when corners cannot be unprojected or an exception is thrown

### EM-470 · Package dev workflow changed: pnpm dev in geo and map-toolkit is now...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/map-toolkit/package.json:scripts block`, `packages/geo/package.json:exports and scripts` (2 refs)

Package dev workflow changed: pnpm dev in geo and map-toolkit is now tsdown --watch --no-clean (was tsc --watch), engines.pnpm was removed, geo gained an exported subpath for coordinates/latlon/internal/formatter, and map-toolkit has separate typecheck (dist) and typecheck:dev (tests and Storybook) scripts.

**Why it matters:** Exposing an internal formatter subpath enlarges the published surface of geo; pnpm version is now only governed by the root packageManager field.

**Evidence notes:**
- `packages/map-toolkit/package.json:scripts block` -- dev: tsdown --watch --no-clean; typecheck: tsc --noEmit -p tsconfig.dist.json; typecheck:dev
- `packages/geo/package.json:exports and scripts` -- added ./coordinates/latlon/internal/formatter export; typecheck uses tsconfig.dev.json

### EM-475 · Shipped source in the runtime packages (stream, stream-devtools, bus,...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `packages/stream/tsconfig.dist.json:extends line`, `packages/stream/tsconfig.dev.json:compilerOptions`, `tooling/typescript-config/tsc/dom/library-isolated.json:line 6`, `packages/hotkey-manager/src/stores/event-store/index.ts:eventStore declaration` (4 refs)

Shipped source in the runtime packages (stream, stream-devtools, bus, logger, hotkey-manager, web-worker, websocket, dataset) is built from tsconfig.dist.json, which extends the library-isolated preset with isolatedDeclarations on, so every exported symbol needs an explicit type annotation. tsconfig.dev.json extends it and turns isolatedDeclarations off, and the package tsconfig.json is now a files-empty solution file with two references.

**Why it matters:** New exports with inferred types will fail typecheck in shipped source; the repo-wide pattern is explicit return and export types (e.g. zustand Mutate types, React.Context types, WorkerClient). A bare tsc --noEmit in these packages checks 0 files.

**Evidence notes:**
- `packages/stream/tsconfig.dist.json:extends line` -- extends tsc/dom/library-isolated; excludes tests and bench files
- `packages/stream/tsconfig.dev.json:compilerOptions` -- noEmit true, isolatedDeclarations false
- `tooling/typescript-config/tsc/dom/library-isolated.json:line 6` -- isolatedDeclarations true
- `packages/hotkey-manager/src/stores/event-store/index.ts:eventStore declaration` -- explicit Mutate<StoreApi<...>> annotation added to satisfy the rule

### EM-477 · engines.pnpm was removed from the published runtime packages (stream,...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/stream/package.json:engines block`, `packages/hotkey-manager/package.json:lines 27-29`, `packages/stream/ARCHITECTURE.md:Local Setup` (3 refs)

engines.pnpm was removed from the published runtime packages (stream, logger, hotkey-manager, web-worker, websocket and others); only engines.node >=22 remains. The pnpm version now comes solely from the root packageManager field, and each package ARCHITECTURE.md says to use the version pinned there.

**Why it matters:** Consumers installing with pnpm are no longer warned or blocked on old pnpm versions, and the pnpm >=10 statements in older map entries no longer match the manifests.

**Evidence notes:**
- `packages/stream/package.json:engines block` -- engines now only node >=22; pnpm >=10 removed
- `packages/hotkey-manager/package.json:lines 27-29` -- engines node >=22 only
- `packages/stream/ARCHITECTURE.md:Local Setup` -- Use the pnpm version pinned by the root packageManager field

### EM-480 · The logger callsite plugin builds callSite as a template string from...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/logger/src/plugins/callsite.ts:lines 55-61`, `packages/logger/src/plugins/callsite.test.ts:tests near lines 365-440` (2 refs)

The logger callsite plugin builds callSite as a template string from getFileName, getLineNumber and getColumnNumber, so missing values are written literally. Tests were updated from undefined to null (the callsites type returns null), so output like /src/user.ts:null:20 or null:30:8 is the locked-in behavior when a frame lacks data.

**Why it matters:** Downstream log parsers may see the string null in callSite; changing it later alters log output that tests currently pin.

**Evidence notes:**
- `packages/logger/src/plugins/callsite.ts:lines 55-61` -- return template string of fileName:lineNumber:columnNumber with no null handling
- `packages/logger/src/plugins/callsite.test.ts:tests near lines 365-440` -- expected callSite values now contain null segments

### EM-482 · defaultDecodeFn throws on malformed JSON by design. The stream...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `packages/stream/src/stream.ts:defaultDecodeFn doc and #decode, lines 34-40 and 208-216` (1 ref)

defaultDecodeFn throws on malformed JSON by design. The stream catches decoder throws at its decode boundary, drops the frame and logs to the console only, so there is no error state or callback for bad frames unless a custom decode returns an error frame.

**Why it matters:** A server sending a non-JSON keepalive is silently dropped with console noise; teams needing visibility must supply a custom decode.

**Evidence notes:**
- `packages/stream/src/stream.ts:defaultDecodeFn doc and #decode, lines 34-40 and 208-216` -- Throws on malformed JSON; a throwing decoder drops the frame (console-only)

### EM-483 · postcss-tailwind-css-modules now types its default export as a...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/postcss-tailwind-css-modules/src/index.ts:lines 61-64 and 107` (1 ref)

postcss-tailwind-css-modules now types its default export as a callable with a postcss: true property, and the property is assigned at module end (tailwindCssModulesPlugin.postcss = true). PostCSS detects the plugin through that marker, and the explicit type exists only to satisfy isolatedDeclarations.

**Why it matters:** Removing the assignment or the type member breaks plugin detection in PostCSS configs that pass the function itself.

**Evidence notes:**
- `packages/postcss-tailwind-css-modules/src/index.ts:lines 61-64 and 107` -- type { (): Plugin; postcss: true } and assignment postcss = true

### EM-484 · Biome is hard-pinned to ~2.5.x through a pnpm override because Biome...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-15
Evidence: `pnpm-workspace.yaml:overrides block, comment above @biomejs/biome`, `package.json:devDependencies, line 14` (2 refs)

Biome is hard-pinned to ~2.5.x through a pnpm override because Biome 2.6 renames nursery.useSortedClasses to useTailwindSortedClasses and moves its options to a top-level tailwind block, which breaks the design-toolkit, design-foundation and map-toolkit biome.json files. The root devDependency still says ^2.5.13, so the override is what actually holds the version.

**Why it matters:** A new team that bumps Biome, or lets Dependabot do it, will find the bump silently ignored by the override. Upgrading means a coordinated migration across three UI packages, not a version bump.

**Evidence notes:**
- `pnpm-workspace.yaml:overrides block, comment above @biomejs/biome` -- Remove this pin when migrating (biome migrate --write, then set tailwind.stylesheet before applying the class-order fixes)
- `package.json:devDependencies, line 14` -- @biomejs/biome ^2.5.13 (range is wider than the override)

### EM-485 · wgsl_reflect is pinned to ~1.2.3 by pnpm override. From 1.3.0 the...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-15
Evidence: `pnpm-workspace.yaml:overrides block, wgsl_reflect comment`, `pnpm-workspace.yaml:overrides block, wgsl_reflect: ~1.2.3` (2 refs)

wgsl_reflect is pinned to ~1.2.3 by pnpm override. From 1.3.0 the package declares type module but its main entry is still CommonJS, so Node and Vitest fail with an export-not-found error for WgslReflect. It arrives transitively through @luma.gl/shadertools (deck.gl 9).

**Why it matters:** The pin masks a transitive packaging bug. A deck.gl upgrade should be paired with removing the override and re-running map-toolkit tests, otherwise the pin lingers or a lockfile refresh breaks tests.

**Evidence notes:**
- `pnpm-workspace.yaml:overrides block, wgsl_reflect comment` -- Remove this pin once wgsl_reflect ships a fixed release or the deck.gl upgrade no longer pulls it in, and confirm by running the map-toolkit tests without it
- `pnpm-workspace.yaml:overrides block, wgsl_reflect: ~1.2.3` -- workspace-wide pin

### EM-487 · CI now runs a node-22-floor job: it installs and builds on the .nvmrc...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-15
Evidence: `.github/workflows/ci.yml:node-22-floor job, lines 67-106`, `.nvmrc:line 1`, `package.json:engines, line 35` (3 refs)

CI now runs a node-22-floor job: it installs and builds on the .nvmrc Node (24), then switches to Node 22 and runs only pnpm run test. Published packages declare engines node >=22 while the repo itself requires node >=24. Typecheck and lint are not run on Node 22, and the build output is produced on Node 24.

**Why it matters:** Consumer Node 22 compatibility is now tested for runtime behavior of built output, which resolves the earlier gap. A new team should know that Node 22 coverage is test-only and that a build-time Node 24 feature would not be caught.

**Evidence notes:**
- `.github/workflows/ci.yml:node-22-floor job, lines 67-106` -- Install and build on .nvmrc, then setup-node 22 and pnpm run test
- `.nvmrc:line 1` -- 24
- `package.json:engines, line 35` -- node >=24 at the root

### EM-488 · Typecheck is now a first-class turbo task (typecheck depends on...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `turbo.json:typecheck task, lines 41-43`, `.github/workflows/ci.yml:Type Check Packages step, lines 50-51`, `lefthook.yml:pre-push jobs` (3 refs)

Typecheck is now a first-class turbo task (typecheck depends on ^build) and a dedicated CI step runs after pnpm run build and before format:check. The root typecheck script is new in this window. Pre-push also runs typecheck, typecheck:scripts, lint:deps, lint:package and lint:fs.

**Why it matters:** The build-is-not-a-type-gate warning in AGENTS.md is now enforced in CI. Because typecheck depends on ^build, a dependency build failure surfaces as a typecheck failure.

**Evidence notes:**
- `turbo.json:typecheck task, lines 41-43` -- dependsOn ^build
- `.github/workflows/ci.yml:Type Check Packages step, lines 50-51` -- run: pnpm run typecheck
- `lefthook.yml:pre-push jobs` -- typecheck, typecheck-scripts, lint-deps, lint-package, lint-fs run in parallel

### EM-491 · Pre-push still runs audit:docblocks with || true so it can never...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-15
Evidence: `lefthook.yml:pre-push validate-docblocks job`, `scripts/audit-docblocks.mjs:IGNORE list and isComponentOrHook, lines 17-48` (2 refs)

Pre-push still runs audit:docblocks with || true so it can never block a push, and the audit script was rewritten (about 380 lines changed) to exclude packages/ntds/src/core/** generated icons and require examples for components and hooks. Because failures are swallowed, the docblock policy is advisory only.

**Why it matters:** Docblock quality is not enforced anywhere (not in CI either), so documentation drift will accumulate unless the team decides to make it blocking.

**Evidence notes:**
- `lefthook.yml:pre-push validate-docblocks job` -- run: pnpm run audit:docblocks || true
- `scripts/audit-docblocks.mjs:IGNORE list and isComponentOrHook, lines 17-48` -- ntds core icons ignored; components and hooks need an example even when internal

### EM-492 · A new shared @accelint/oxfmt-config package (published, 0.1.0)...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `tooling/oxfmt-config/config.js:lines 13-18`, `packages/design-toolkit/package.json:scripts.format:css, line 525` (2 refs)

A new shared @accelint/oxfmt-config package (published, 0.1.0) exports an oxfmtConfig object with printWidth 80, singleQuote, sortPackageJson false and sortTailwindcss. It is used only for CSS formatting in design-foundation and design-toolkit via format:css scripts, with oxfmt ^0.82.0 as a devDependency in the root and those two packages. Biome remains the formatter for TS and JS.

**Why it matters:** There are two formatters in the repo with separate configs. Changing formatting rules means touching both biome config and oxfmt-config, and the published package exposes only a JS object export (./config), not a JSON config file.

**Evidence notes:**
- `tooling/oxfmt-config/config.js:lines 13-18` -- oxfmtConfig: printWidth 80, singleQuote true, sortPackageJson false, sortTailwindcss {}
- `packages/design-toolkit/package.json:scripts.format:css, line 525` -- pnpm oxfmt --write ./src/**/*.css

### EM-493 · typescript-config gained library-isolated presets (dom and no-dom)...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `tooling/typescript-config/tsc/dom/library-isolated.json:compilerOptions`, `packages/bus/tsconfig.dist.json:line 3`, `tooling/smeegl/src/validate-input.ts:validateInput signature` (3 refs)

typescript-config gained library-isolated presets (dom and no-dom) that extend library.json with isolatedDeclarations true and allowJs false. At least bus, constants and converters extend them in tsconfig.dist.json, while their tsconfig.dev.json sets isolatedDeclarations false. This is why tooling sources (smeegl, constellation-tracker) received explicit return types in this window.

**Why it matters:** Exported functions in isolated packages must have explicit return and type annotations or shipped-source typecheck fails. Dev configs turn the option off, so test code is exempt, and the rollout across packages is partial.

**Evidence notes:**
- `tooling/typescript-config/tsc/dom/library-isolated.json:compilerOptions` -- allowJs false, isolatedDeclarations true
- `packages/bus/tsconfig.dist.json:line 3` -- extends @accelint/typescript-config/tsc/dom/library-isolated
- `tooling/smeegl/src/validate-input.ts:validateInput signature` -- return type : void added

### EM-494 · The pnpm requirement moved from engines.pnpm to...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-15
Evidence: `package.json:devEngines block, lines 29-35`, `package.json:engines block` (2 refs)

The pnpm requirement moved from engines.pnpm to devEngines.packageManager (pnpm >=12, onFail error) in the root package.json, so published and workspace package.json engines no longer carry pnpm at the root. Combined with packageManager pnpm@12.21.0, a non-pnpm or older pnpm invocation hard-fails.

**Why it matters:** Contributors on pnpm 10 or 11 are blocked at install. The existing map entry on stale pnpm versions in ARCHITECTURE.md is related and should be rechecked.

**Evidence notes:**
- `package.json:devEngines block, lines 29-35` -- packageManager name pnpm, version >=12, onFail error
- `package.json:engines block` -- only node >=24 remains

### EM-154 · The seven *.test-d.ts type-level test files (every, filter, xor,...

Confidence: CONFIRMED
Category: team-process
Severity: medium
First seen: 2026-12-03
History (2026-12-15): unknown-known -> known-known — Promoted 2026-12-15: the files are not run by vitest, but core typecheck is tsc --noEmit -p tsconfig.dev.json, whose exclude is only node_modules, so they are type-checked by tsc, and ci.yml line 51 runs the root typecheck. The ts-expect-error assertions therefore do fail CI when they go unused; vitest typecheck mode is still not enabled.
Evidence: `packages/core/tsconfig.dev.json:lines 3-5`, `packages/core/package.json:line 113`, `.github/workflows/ci.yml:line 51`, `tooling/vitest-config/no-dom.js:lines 18-31`, `packages/core/src/safe-enum/safe-enum/index.test-d.ts:lines 62 and 72` (5 refs)

The seven *.test-d.ts type-level test files (every, filter, xor, lens, get-safe-enum-values, is-literal-enum, safe-enum) are never executed by vitest: neither the shared no-dom vitest config nor the package test script enables vitest typecheck, so the only checks of SafeEnum's error-string behavior and lens/filter typings give false assurance.

**Why it matters:** Promoted 2026-12-15: the files are not run by vitest, but core typecheck is tsc --noEmit -p tsconfig.dev.json, whose exclude is only node_modules, so they are type-checked by tsc, and ci.yml line 51 runs the root typecheck. The ts-expect-error assertions therefore do fail CI when they go unused; vitest typecheck mode is still not enabled.

**Evidence notes:**
- `packages/core/tsconfig.dev.json:lines 3-5` -- extends tsconfig.dist.json, include ./src, exclude only node_modules, so test-d files are included
- `packages/core/package.json:line 113` -- typecheck script is pnpm tsc --noEmit -p tsconfig.dev.json
- `.github/workflows/ci.yml:line 51` -- CI runs pnpm run typecheck
- `tooling/vitest-config/no-dom.js:lines 18-31` -- test block has no typecheck option, so vitest does not execute test-d files
- `packages/core/src/safe-enum/safe-enum/index.test-d.ts:lines 62 and 72` -- ts-expect-error assertions that SafeEnum yields an error string for non-const or mixed enums

### EM-001 · How and where the three accelint.io sites (design-toolkit Storybook,...

Confidence: CONFIRMED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
History (2026-12-15): known-unknown -> known-known — Documented 2026-12-15: hosting is Vercel via the Git integration and the build settings are recorded. A team taking over still needs a code owner with Vercel team access to read environment variables and team settings, which are not written down.
Evidence: `documentation/DEPLOYMENT.md:Hostnames and Vercel projects sections`, `documentation/DEPLOYMENT.md:Vercel project settings section`, `documentation/DEPLOYMENT.md:Platform and trigger section`, `ARCHITECTURE.md:sections 3.3 and 6`, `documentation/DEPLOYMENT.md:Not readable from public data section` (5 refs)

How and where the three accelint.io sites (design-toolkit Storybook, map-toolkit Storybook, and the standard-toolkit API docs site) are hosted and deployed is now documented in documentation/DEPLOYMENT.md (Vercel, with maintainer-stated hostnames and build settings). The docs site is a Next.js app that needs a Node runtime (a dynamic /api/search route and proxy.ts, no static export), and the repo contains no deploy workflow or hosting configuration, so static-only hosting would break search and markdown negotiation. The builder interview could not answer it either; the maintainers did.

**Why it matters:** Documented 2026-12-15: hosting is Vercel via the Git integration and the build settings are recorded. A team taking over still needs a code owner with Vercel team access to read environment variables and team settings, which are not written down.

**Evidence notes:**
- `documentation/DEPLOYMENT.md:Hostnames and Vercel projects sections` -- Four accelint.io hostnames are CNAMEs to Vercel, observed 2026-12-15; project-to-hostname mapping maintainer-stated, including testbed.accelint.io for apps/next
- `documentation/DEPLOYMENT.md:Vercel project settings section` -- Install, build, root and output settings for all four Vercel projects are maintainer-stated
- `documentation/DEPLOYMENT.md:Platform and trigger section` -- A push or merge to main triggers a Vercel production deployment through the Git integration, observed from deployment records
- `ARCHITECTURE.md:sections 3.3 and 6` -- Placeholders replaced with Vercel hosting facts and a link to DEPLOYMENT.md
- `documentation/DEPLOYMENT.md:Not readable from public data section` -- Vercel environment variables, team members and registrar auto-renew are still not verifiable from public data

### EM-501 · The EM-423 claim of no cross-package verification is only partly...

Confidence: CONFIRMED
Category: architecture-technical
Severity: medium
First seen: 2026-12-20
Evidence: `packages/map-toolkit/src/cursor-coordinates/format-coordinate.test.ts:lines 37-48`, `packages/map-toolkit/src/deckgl/measurement-layer/use-measurement.test.tsx:line 311`, `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.test.ts:lines 35-40`, `documentation/adrs/002-em-423-coordinate-triage-evidence.md:section 4` (4 refs)

The EM-423 claim of no cross-package verification is only partly true: map-toolkit tests run the real @accelint/geo with order-sensitive, absolute-value assertions, but no test connects CoordinateField's { lat, lon } output to map-toolkit's [lon, lat] input.

**Why it matters:** The longitude-latitude order seam inside map-toolkit is pinned by tests, but the seam between design-toolkit and map-toolkit is not, so a swap there would pass every current test.

**Evidence notes:**
- `packages/map-toolkit/src/cursor-coordinates/format-coordinate.test.ts:lines 37-48` -- San Francisco as [lon, lat] gives exact strings such as 10S EG 51130 80998; geo is not mocked
- `packages/map-toolkit/src/deckgl/measurement-layer/use-measurement.test.tsx:line 311` -- London to Paris distanceMeters toBeCloseTo(343556, -2) with [lon, lat] inputs through the real geo
- `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.test.ts:lines 35-40` -- tests { lat, lon } values against geo; does not reach map-toolkit
- `documentation/adrs/002-em-423-coordinate-triage-evidence.md:section 4` -- scan of 336 test files found 0 that import two of geo, converters, formatters, math, constants, map-toolkit or design-toolkit

## Questions (Known Unknown)

### EM-002 · There is no recorded roadmap of planned architectural changes for the...

Confidence: INFERRED
Category: business-scope
Severity: medium
First seen: 2026-12-03
Evidence: `ARCHITECTURE.md:line 212 (section 9)` (1 ref)

There is no recorded roadmap of planned architectural changes for the toolkit.

**Why it matters:** A new owner has no stated direction to prioritize against, so they cannot tell which known debt items are intentional deferrals versus oversights.

**Evidence notes:**
- `ARCHITECTURE.md:line 212 (section 9)` -- TODO: fill in planned architectural changes

### EM-032 · The ADR defers the interactive 'no-setup' playground ('not something...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `documentation/adrs/001-documentation-tool.md:lines 26-27, 38 and 80`, `apps/docs/package.json:lines 1-40` (2 refs)

The ADR defers the interactive 'no-setup' playground ('not something required for launch', Sandpack or Monaco suggested) and lists TypeDoc's own disqualifier as 'Better options?'; the docs site has no playground dependency and no tracking item for either gap is referenced.

**Why it matters:** Documentation goals 2 and 4 in the ADR were left open, so the team inherits an unowned expectation of interactive examples.

**Evidence notes:**
- `documentation/adrs/001-documentation-tool.md:lines 26-27, 38 and 80` -- Playground goal; 'Better options?' in the TypeDoc row; playground 'not something that is required for launch'
- `apps/docs/package.json:lines 1-40` -- No sandpack or monaco dependency present

### EM-046 · getting-started documents a known environment failure (pnpm crashes...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `documentation/getting-started.md:lines 3-6`, `package.json:lines 29-34`, `.nvmrc:line 1` (3 refs)

getting-started documents a known environment failure (pnpm crashes with ERR_VM_DYNAMIC_IMPORT_CALLBACK_MISSING when an outdated global corepack shim shadows the Node-bundled one) only as a workaround; the root cause is left to each developer, the package.json engines field allows any Node 24 or newer while the documented fix assumes Corepack is bundled with the Node version in use, and .nvmrc pins only 24.

**Why it matters:** New engineers on a different Node major or an older machine-wide corepack will hit a cryptic install failure before they can run anything.

**Evidence notes:**
- `documentation/getting-started.md:lines 3-6` -- Engine version, corepack enable pnpm, and the ERR_VM_DYNAMIC_IMPORT_CALLBACK_MISSING workaround
- `package.json:lines 29-34` -- engines node >=24 and pnpm >=12; packageManager pnpm@12.21.0
- `.nvmrc:line 1` -- 24

### EM-049 · Three decisions on table-option-passthrough were left to the unnamed...

Confidence: INFERRED
Category: business-scope
Severity: medium
First seen: 2026-12-03
Evidence: `openspec/changes/table-option-passthrough/design.md:lines 183-187`, `openspec/changes/table-option-passthrough/tasks.md:lines 74-77`, `packages/design-toolkit/CHANGELOG.md:lines 7-15` (3 refs)

Three decisions on table-option-passthrough were left to the unnamed requester and have no recorded answer: which TanStack options consumers actually need (design assumed all options of the 7 registered features), whether columnSizing/onColumnSizingChange should become a Table-owned triple instead of raw updater passthrough, and whether a minor bump is acceptable. tasks.md says to get answers before merge, yet a different implementation already shipped as a minor.

**Why it matters:** The public contract for Table options (and the raw-updater exception to the plain-value callback rule) was fixed without the owner decisions the design said were required.

**Evidence notes:**
- `openspec/changes/table-option-passthrough/design.md:lines 183-187` -- Open Questions 1-3, each marked Requester input needed
- `openspec/changes/table-option-passthrough/tasks.md:lines 74-77` -- Workflow follow-up: get requester answers to Open Questions 1-3 before merge
- `packages/design-toolkit/CHANGELOG.md:lines 7-15` -- configOptions shipped under Minor Changes with onColumnSizingChange receiving raw TanStack updaters

### EM-051 · The Tree cascade 16ms-for-under-1000-nodes performance requirement...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `openspec/changes/add-select-cascade/specs/cascade-selection/spec.md:lines 380-391`, `openspec/changes/add-select-cascade/specs/cascade-selection/spec.md:lines 404-415`, `openspec/changes/add-select-cascade/tasks.md:lines 190-192`, `openspec/specs/INDEX.md:lines 5-23` (4 refs)

The Tree cascade 16ms-for-under-1000-nodes performance requirement was never measured. Task 5.4 (performance benchmarks) is NOT STARTED and no bench file or timing assertion exists under design-toolkit; the spec's Test Cases section names tests (for example tree.test.ts selectParentCascadesToChildren) that exist nowhere in the repo; the spec has no ADDED/MODIFIED Requirements headers or SHALL language, so it is not a mergeable delta spec and Tree cascade selection has no entry in openspec/specs.

**Why it matters:** The performance claim and acceptance criteria are unverified, and the behavior contract for Tree cascade selection lives only in an unarchived change that native OpenSpec archive cannot merge.

**Evidence notes:**
- `openspec/changes/add-select-cascade/specs/cascade-selection/spec.md:lines 380-391` -- Performance requirement: cascade operations complete within 16ms for trees with <1000 nodes
- `openspec/changes/add-select-cascade/specs/cascade-selection/spec.md:lines 404-415` -- maps SPEC-1..8 to tree.test.ts named tests that do not exist
- `openspec/changes/add-select-cascade/tasks.md:lines 190-192` -- Task 5.4 performance.bench.ts - Status NOT STARTED
- `openspec/specs/INDEX.md:lines 5-23` -- no cascade-selection capability listed

### EM-053 · No end-to-end validation of the beta or experimental release channels...

Confidence: INFERRED
Category: team-process
Severity: high
First seen: 2026-12-03
Evidence: `openspec/changes/beta-experimental-releases/tasks.md:lines 34-42, 79-87, 126-133, 158-167`, `.github/workflows/publish-experimental.yml:lines 90-93`, `package.json:line 3`, `.changeset/config.json:lines 11-14` (4 refs)

No end-to-end validation of the beta or experimental release channels is recorded: 37 of 91 beta-experimental-releases tasks are unchecked, covering the full beta cycle (3.1-3.9), the full experimental cycle (6.1-6.9), age tracker escalation (9.1-9.8) and final validation (11.1-11.10). The npm-publishing workflows were therefore merged without a documented successful run. One likely defect is visible by inspection: publish-experimental.yml takes the version for its PR comment from the root package.json, which is 0.0.0 and is not versioned (privatePackages.version false), so the posted version is probably wrong (not verified).

**Why it matters:** A new team inherits release channels that publish to npm under @beta and feature tags but have never been proven end to end.

**Evidence notes:**
- `openspec/changes/beta-experimental-releases/tasks.md:lines 34-42, 79-87, 126-133, 158-167` -- all end-to-end test tasks unchecked
- `.github/workflows/publish-experimental.yml:lines 90-93` -- VERSION read from require('./package.json').version after changeset version --snapshot
- `package.json:line 3` -- root version is 0.0.0
- `.changeset/config.json:lines 11-14` -- privatePackages version false

### EM-062 · Published packages ship empty placeholders that config.yaml warns...

Confidence: CONFIRMED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `openspec/config.yaml:lines 282-284`, `packages/websocket/src/index.ts:line 13`, `packages/formatters/src/altitude/index.ts:line 13`, `packages/formatters/package.json:lines 25-26`, `packages/converters/src/azimuth-to-cardinal/index.ts:line 13`, `packages/websocket/package.json:lines 37-40`, `.changeset/config.json:line 10`, `packages/websocket/CHANGELOG.md:line 3`, `apps/docs/content/docs/packages/websocket/index.mdx:line 11`, `apps/docs/content/docs/packages/websocket/index.mdx:lines 11 and 19-21` (10 refs)

Published packages ship empty placeholders that config.yaml warns authors not to depend on: @accelint/websocket (version 0.1.7, private false) exports only a license header and a TODO comment, @accelint/formatters exposes ./altitude and ./azimuth subpaths and @accelint/converters exposes ./azimuth-to-cardinal, each containing only a TODO. No spec, task or change tracks implementing them.

**Why it matters:** Consumers can import published subpaths that compile to nothing, and the websocket package appears real in the docs site and package list.

**Evidence notes:**
- `openspec/config.yaml:lines 282-284` -- Depending on stub modules: formatters azimuth/altitude, converters azimuth-to-cardinal and @accelint/websocket are TODO placeholders
- `packages/websocket/src/index.ts:line 13` -- // TODO and nothing else
- `packages/formatters/src/altitude/index.ts:line 13` -- // TODO: implement altitude formatting functions
- `packages/formatters/package.json:lines 25-26` -- ./altitude and ./azimuth are public export subpaths
- `packages/converters/src/azimuth-to-cardinal/index.ts:line 13` -- // TODO and nothing else; exported at converters package.json line 20
- `packages/websocket/package.json:lines 37-40` -- private false; publishConfig access public
- `.changeset/config.json:line 10` -- ignore is an empty array
- `packages/websocket/CHANGELOG.md:line 3` -- 0.1.7 patch release of the placeholder
- `apps/docs/content/docs/packages/websocket/index.mdx:line 11` -- Under Construction, does not yet export any functionality
- `apps/docs/content/docs/packages/websocket/index.mdx:lines 11 and 19-21` -- Under Construction: package does not yet export any functionality; Status: currently a placeholder

### EM-063 · Two follow-up changes are referenced as pending but do not exist...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `openspec/specs/density-variant-type/spec.md:lines 61-68`, `packages/design-toolkit/src/components/list/types.ts:line 21`, `packages/design-toolkit/src/components/menu/types.ts:line 39`, `openspec/changes/table-option-passthrough/design.md:line 146` (4 refs)

Two follow-up changes are referenced as pending but do not exist among the non-archived changes and have no recorded owner or date. align-collection-density-scale is named in the density-variant-type spec and in three source comments as the change that will resolve the provisional cozy|compact subset for List, Menu and Accordion, and table-option-passthrough cites an in-flight fix-table-column-order change as the reason it avoids editing table-state-management.

**Why it matters:** The density scale for collection components stays split across two vocabularies, and the status of the follow-up changes these decisions hinge on is not recorded in any non-archived OpenSpec artifact.

**Evidence notes:**
- `openspec/specs/density-variant-type/spec.md:lines 61-68` -- subset is provisional until the follow-up change align-collection-density-scale
- `packages/design-toolkit/src/components/list/types.ts:line 21` -- Provisional subset (no 'crammed') until align-collection-density-scale revisits it
- `packages/design-toolkit/src/components/menu/types.ts:line 39` -- same provisional comment
- `openspec/changes/table-option-passthrough/design.md:line 146` -- avoids conflict with the in-flight fix-table-column-order change

### EM-070 · smeegl carries explicit unfinished work: a README TODO (config file,...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `tooling/smeegl/README.md:lines 311-315`, `tooling/smeegl/README.md:lines 273-274`, `tooling/smeegl/src/lib.ts:lines 20-21`, `tooling/smeegl/src/utils/find-sprites.ts:lines 21-24`, `tooling/smeegl/src/main.ts:lines 166-172` (5 refs)

smeegl carries explicit unfinished work: a README TODO (config file, multiple globs, search npm packages), a lib.ts note that the Task utility would be better but seems under construction, an IGNORE_LIST marked 'For now, ignore. Will need later?' that silently drops SVGs under __fixtures__, __mocks__ and __tests__ in glob mode, and positional GLOB and OUTPUT arguments flagged DEPRECATED while the README usage example still uses them.

**Why it matters:** Removing the positional arguments or changing the ignore list is a semver question for the ntds and map-toolkit scripts, and no removal plan is recorded.

**Evidence notes:**
- `tooling/smeegl/README.md:lines 311-315` -- TODO checklist with three open items
- `tooling/smeegl/README.md:lines 273-274` -- usage still shows the deprecated positional form
- `tooling/smeegl/src/lib.ts:lines 20-21` -- NOTE about Task seeming under construction
- `tooling/smeegl/src/utils/find-sprites.ts:lines 21-24` -- IGNORE_LIST with a For now question comment
- `tooling/smeegl/src/main.ts:lines 166-172` -- [DEPRECATED] argument descriptions

### EM-092 · The published packages @accelint/stream (0.3.1) and...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `ARCHITECTURE.md:line 126`, `packages/stream/package.json:lines 4 and 79`, `packages/stream-devtools/package.json:lines 4 and 71`, `openspec/specs/docs-content-structure/spec.md:lines 87-99` (4 refs)

The published packages @accelint/stream (0.3.1) and @accelint/stream-devtools (2.0.1) have no pages in the docs site and no index entries; ARCHITECTURE.md records this as a known gap. The spec excludes only turbo-filter and constellation-tracker, and its package list (and its count of 27) predates stream, stream-devtools and converters.

**Why it matters:** Two public packages, one of them on a 2.x major, are undiscoverable from the API reference and no spec or task owns closing the gap.

**Evidence notes:**
- `ARCHITECTURE.md:line 126` -- The stream and stream-devtools packages do not yet have pages here
- `packages/stream/package.json:lines 4 and 79` -- version 0.3.1, private false
- `packages/stream-devtools/package.json:lines 4 and 71` -- version 2.0.1, private false
- `openspec/specs/docs-content-structure/spec.md:lines 87-99` -- claims exactly 27 packages but lists 3 + 15 + 7 = 25 and names neither stream package nor converters

### EM-094 · The site's entry points are unfinished template placeholders: the...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `apps/docs/content/docs/index.mdx:lines 2-6`, `apps/docs/content/docs/getting-started.mdx:line 6`, `apps/docs/src/app/(home)/page.tsx:line 6`, `apps/docs/src/app/docs/layout.tsx:lines 14, 19, 24` (4 refs)

The site's entry points are unfinished template placeholders: the /docs Overview and Getting Started pages are literally 'TODO' with Next.js/Fumadocs Cards, the home page is 'Hello World', and all three docs tabs have description 'TODO'.

**Why it matters:** The first thing a visitor sees at standard-toolkit.accelint.io has no installation or orientation content.

**Evidence notes:**
- `apps/docs/content/docs/index.mdx:lines 2-6` -- description: Overview description; body TODO
- `apps/docs/content/docs/getting-started.mdx:line 6` -- body is TODO
- `apps/docs/src/app/(home)/page.tsx:line 6` -- <h1>Hello World</h1>
- `apps/docs/src/app/docs/layout.tsx:lines 14, 19, 24` -- tab descriptions are 'TODO'

### EM-105 · The formatters IFF docs expose an unresolved correctness question to...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `apps/docs/content/docs/packages/formatters/iff.mdx:lines 228 and 270`, `packages/formatters/src/iff/index.ts:lines 94 and 118`, `packages/formatters/src/iff/index.test.ts:lines 65, 83 and 108` (3 refs)

The formatters IFF docs expose an unresolved correctness question to consumers: the Mode 4 and Mode 5 output formats are marked pending verification, with falsy zero values returning the default '----'.

**Why it matters:** Consumers formatting military IFF modes may get output nobody has validated against the real standard.

**Evidence notes:**
- `apps/docs/content/docs/packages/formatters/iff.mdx:lines 228 and 270` -- Mode 4/5 format verification is pending (see source TODO); zero values treated as falsy
- `packages/formatters/src/iff/index.ts:lines 94 and 118` -- TODO: Verify the correct format for M4 / M5
- `packages/formatters/src/iff/index.test.ts:lines 65, 83 and 108` -- TODOs on zero, boundary and >99 behaviour

### EM-116 · Ten design-toolkit components have no visual regression test: audio,...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `apps/next/src/visual-regression/vrt-coverage.config.json:lines 1-10`, `.github/scripts/vrt-coverage.mjs:lines 63-72`, `packages/design-toolkit/src/components:directory listing` (3 refs)

Ten design-toolkit components have no visual regression test: audio, carousel, deferred-collection, floating-card, gantt, lines, media-controls, status-indicator, stepper and video. Only icon, skeleton, hotkey and view-stack are deliberately excluded (with recorded reasons); the others are reported as 'missing' by the VRT coverage script.

**Why it matters:** Visual regressions in these components are undetected, and nothing records whether each gap is a backlog item or a decision.

**Evidence notes:**
- `apps/next/src/visual-regression/vrt-coverage.config.json:lines 1-10` -- exclude list of four components with reasons
- `.github/scripts/vrt-coverage.mjs:lines 63-72` -- missing = trackable design-toolkit components without a .visual.tsx in apps/next/src/features
- `packages/design-toolkit/src/components:directory listing` -- audio, carousel, deferred-collection, gantt, lines, media-controls, status-indicator, video have no feature dir with .visual.tsx; floating-card and stepper have only .memlab.ts

### EM-122 · MemLab flake handling is explicitly unfinished: retries are 0 with...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `apps/next/src/memlab/config/playwright.config.ts:lines 44-45`, `apps/next/src/memlab/playwright/fixtures.ts:lines 100-112`, `apps/next/src/memlab/playwright/test-builder.ts:lines 183-200`, `apps/next/src/features/notice/notice.memlab.ts:line 125` (4 refs)

MemLab flake handling is explicitly unfinished: retries are 0 with the note 'enable once stable'. Stability relies on fixed sleeps (waitForTimeout from 50ms up to 6000ms in notice) as the GC/cleanup settle, which the code admits has no observable condition, and mount/unmount scenarios swallow selector-wait timeouts with a debug log and continue.

**Why it matters:** Slower or busier runners can turn timing differences into false leak reports with no retry to absorb them.

**Evidence notes:**
- `apps/next/src/memlab/config/playwright.config.ts:lines 44-45` -- Disable retries in CI for faster feedback (enable once stable); retries 0
- `apps/next/src/memlab/playwright/fixtures.ts:lines 100-112` -- There is no condition to wait for - we're waiting for the JS runtime to settle
- `apps/next/src/memlab/playwright/test-builder.ts:lines 183-200` -- .catch around waitForSelector logs and continues
- `apps/next/src/features/notice/notice.memlab.ts:line 125` -- waitForTimeout(6000)

### EM-150 · No open work is tracked inside the package: there are no...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `packages/geo/ARCHITECTURE.md:lines 146-149`, `packages/geo/src/index.test.ts:whole file` (2 refs)

No open work is tracked inside the package: there are no TODO/FIXME/skip markers in packages/geo, and ARCHITECTURE.md records that roadmap and technical-debt review was never provided, so the defects in this map (hemisphere flip, NaN DDM results, UTM cache, unpatched geodesy for consumers) have no backlog entry.

**Why it matters:** A new team cannot rely on markers or the architecture doc to find known weaknesses; this map is the first inventory.

**Evidence notes:**
- `packages/geo/ARCHITECTURE.md:lines 146-149` -- Future Considerations: no roadmap items and no technical debt provided at review time
- `packages/geo/src/index.test.ts:whole file` -- no it.skip, it.todo or TODO markers anywhere under packages/geo/src

### EM-161 · shift does not handle empty arrays: the only statement is a note on...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/core/src/array/shift/index.ts:lines 33-36`, `apps/docs/content/docs/packages/core/array/shift.mdx:line 112`, `packages/core/src/array/shift/index.test.ts:line 19` (3 refs)

shift does not handle empty arrays: the only statement is a note on the docs site, the JSDoc is silent, no test covers it, and the actual failure is a RangeError (new Array(-1)) rather than a graceful empty result.

**Why it matters:** Queue-drain loops built on shift (the docs' own dequeue example) throw when the queue empties instead of terminating.

**Evidence notes:**
- `packages/core/src/array/shift/index.ts:lines 33-36` -- const tail = new Array<T>(len - 1) with len 0
- `apps/docs/content/docs/packages/core/array/shift.mdx:line 112` -- Good to know: this function does not handle empty arrays
- `packages/core/src/array/shift/index.test.ts:line 19` -- single test with a 5-element array

### EM-165 · An open TODO says composeLens should be expanded to behave like...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/core/src/object/lens/index.ts:lines 68-69`, `packages/core/src/object/lens/index.test.ts:lines 126-135` (2 refs)

An open TODO says composeLens should be expanded to behave like compose/pipe over a list of lenses; today it is strictly binary and deep paths require nested composeLens calls.

**Why it matters:** A variadic signature is a likely future change to a public export, so the semver and overload plan should be decided before anyone builds on the binary form.

**Evidence notes:**
- `packages/core/src/object/lens/index.ts:lines 68-69` -- TODO: Need to expand on this so that it functions like a normal compose (or pipe rather) so one can just give it a list of lens
- `packages/core/src/object/lens/index.test.ts:lines 126-135` -- tests build deep lenses by nesting composeLens

### EM-184 · Open question left in code: isBbox accepts any array of exactly four...

Confidence: INFERRED
Category: business-scope
Severity: medium
First seen: 2026-12-03
Evidence: `packages/predicates/src/is-bbox/index.ts:line 50`, `packages/predicates/src/is-bbox/index.ts:line 17`, `packages/predicates/ARCHITECTURE.md:section 9 lines 145-146` (3 refs)

Open question left in code: isBbox accepts any array of exactly four finite numbers and does not validate longitude/latitude ranges, minimum-not-greater-than-maximum ordering, or antimeridian-crossing boxes; the TODO asks whether range validation is wanted. The package ARCHITECTURE section 9 states no package-specific technical debt was recorded, so this open item is not tracked there.

**Why it matters:** Callers using isBbox as a geographic validity gate will accept inverted or out-of-range boxes, and the product decision on stricter validation (a behavior change) is unassigned.

**Evidence notes:**
- `packages/predicates/src/is-bbox/index.ts:line 50` -- // TODO: do we want to validate against longitude/latitude ranges?
- `packages/predicates/src/is-bbox/index.ts:line 17` -- JSDoc says 'Does not currently validate the lon/lat pairs'; any four finite numbers such as [1, 2, 3, 4] pass
- `packages/predicates/ARCHITECTURE.md:section 9 lines 145-146` -- No package-specific roadmap items or technical debt provided at review time

### EM-189 · The constants package has no tests and no test script. Its...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `packages/constants/ARCHITECTURE.md:section 8 line 138`, `packages/constants/package.json:scripts block` (2 refs)

The constants package has no tests and no test script. Its ARCHITECTURE states it 'currently has little or no package-local runtime test surface' and package.json defines no test script, so Turbo skips it; the shared color regexes are only exercised indirectly through predicates tests.

**Why it matters:** The regexes and unit tables consumed by predicates, converters, formatters and map-toolkit have no direct regression tests, and the vitest.config.js here pulls the DOM and React plugin config for a package with nothing to test.

**Evidence notes:**
- `packages/constants/ARCHITECTURE.md:section 8 line 138` -- Vitest configuration is present through the shared DOM base config ... little or no package-local runtime test surface
- `packages/constants/package.json:scripts block` -- no test script (predicates and math define test: pnpm vitest --dir=src)

### EM-205 · Several dataset fields and capabilities are explicitly marked unused...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/dataset/src/types/datasets.ts:line 331`, `packages/dataset/src/types/datasets.ts:line 540`, `packages/dataset/src/types/datasets.ts:lines 365-366`, `packages/dataset/src/types/datasets.ts:line 58`, `packages/dataset/src/validation.ts:line 114` (5 refs)

Several dataset fields and capabilities are explicitly marked unused or future: serviceLayer is accepted and validated but marked CURRENTLY UNUSED (the documented URL-template substitution is not implemented here), mutatable is required by the schema but also unused, only one geometryProperty is supported, and more data types (GEOARROW, PARQUET) are planned.

**Why it matters:** A new team may wire UI or services to fields that nothing implements, and every dataset author must still supply the required but inert mutatable flag.

**Evidence notes:**
- `packages/dataset/src/types/datasets.ts:line 331` -- serviceLayer documented 'CURRENTLY UNUSED'
- `packages/dataset/src/types/datasets.ts:line 540` -- mutatable documented 'CURRENTLY UNUSED'
- `packages/dataset/src/types/datasets.ts:lines 365-366` -- Future enhancement: support multiple geometries per dataset
- `packages/dataset/src/types/datasets.ts:line 58` -- @future Planned additions: JSON, GEOARROW, PARQUET, GEOPARQUET
- `packages/dataset/src/validation.ts:line 114` -- mutatable is a required z.boolean()

### EM-215 · IFF formatters use a truthiness check, so numeric 0 returns the...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/formatters/src/iff/index.ts:lines 38, 60, 83, 107, 131`, `packages/formatters/src/iff/index.test.ts:lines 65, 162, 250, 321, 376`, `packages/formatters/README.md:line 71`, `packages/formatters/AGENTS.md:line 10` (4 refs)

IFF formatters use a truthiness check, so numeric 0 returns the unavailable placeholder ('--' or '----') while the string '0' yields '00' or '0000'; whether an all-zero code should render as a code or a placeholder is an open TODO, and the tests only assert the result is defined.

**Why it matters:** A transponder code of 0 is displayed as 'no data' for numbers but as a real code for strings, and fixing it changes documented placeholder behavior.

**Evidence notes:**
- `packages/formatters/src/iff/index.ts:lines 38, 60, 83, 107, 131` -- each formatter starts with 'if (value)' before padStart
- `packages/formatters/src/iff/index.test.ts:lines 65, 162, 250, 321, 376` -- TODO 'Verify expected behavior for zero (currently returns ... due to falsy check)' followed by expect(result).toBeDefined()
- `packages/formatters/README.md:line 71` -- placeholders '--' / '----' returned when value is unavailable
- `packages/formatters/AGENTS.md:line 10` -- placeholder outputs are to be treated as contract

### EM-216 · The M4 and M5 output format is flagged as unverified in source TODOs...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/formatters/src/iff/index.ts:lines 94 and 118`, `packages/formatters/src/iff/index.test.ts:lines 108 and 196` (2 refs)

The M4 and M5 output format is flagged as unverified in source TODOs ('Verify the correct format'), and test TODOs question behavior for overlong values; the formatters currently just left-pad to four digits with no truncation.

**Why it matters:** Mode 4 and Mode 5 display strings may not match what operators or downstream systems expect, and nobody has confirmed the intended format.

**Evidence notes:**
- `packages/formatters/src/iff/index.ts:lines 94 and 118` -- TODO: Verify the correct format for M4 / M5
- `packages/formatters/src/iff/index.test.ts:lines 108 and 196` -- TODO verify behavior for numbers > 99 / > 9999 (no truncation expected)

### EM-218 · formatters/altitude and formatters/azimuth are TODO-only stubs that...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/formatters/src/altitude/index.ts:line 13`, `packages/formatters/src/azimuth/index.ts:line 13`, `packages/formatters/package.json:lines 25-26`, `packages/formatters/README.md:lines 73-77` (4 refs)

formatters/altitude and formatters/azimuth are TODO-only stubs that package.json still exports as subpaths and tsdown builds, while README lists them as planned; consumers importing them get an empty module, and no cardinal or hemisphere-letter bearing formatter exists.

**Why it matters:** Public subpath exports promise functionality that does not exist, and adding it later is a semver-visible change to already-published entry points.

**Evidence notes:**
- `packages/formatters/src/altitude/index.ts:line 13` -- // TODO: implement altitude formatting functions
- `packages/formatters/src/azimuth/index.ts:line 13` -- // TODO: implement azimuth formatting functions
- `packages/formatters/package.json:lines 25-26` -- exports './altitude' and './azimuth' point at dist files built from the stubs
- `packages/formatters/README.md:lines 73-77` -- 'Planned' section lists altitude and azimuth formatters

### EM-238 · A noted deck.gl limitation means stroked polygon outlines do not...

Confidence: CONFLICTING
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 661-667`, `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 1100-1108`, `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 1136-1139` (3 refs)

A noted deck.gl limitation means stroked polygon outlines do not render for extruded polygons, so hover/selection line styling (dash, width) cannot work when enableElevation extrudes polygons. The code comments disagree about the workaround: one names separate hover/select layers, while renderLayers docs say no such sublayers exist and another comment says explicit 3D coordinates are used instead of extrusion, yet the main layer sets extruded to enableElevation.

**Why it matters:** It is unclear whether extruded polygon outline and hover styling is a known gap or something to fix, and the stale comments will mislead anyone touching elevation rendering.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 661-667` -- NOTE about deck.gl limitation and 'Solution: Separate hover/select layers'; extruded set from enableElevation
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 1100-1108` -- renderLayers doc says there are no separate hover/select fill sublayers
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 1136-1139` -- comment says explicit 3D coordinates are used instead of extrusion

### EM-246 · The bearing-range-measurement spec says measurement SHALL claim the...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `openspec/specs/bearing-range-measurement/spec.md:lines 147-154`, `packages/map-toolkit/src/deckgl/measurement-layer/measurement-layer.docs.mdx:line 229`, `packages/map-toolkit/src/deckgl/measurement-layer/store.ts:lines 134-156` (3 refs)

The bearing-range-measurement spec says measurement SHALL claim the 'measure' map mode for the duration of a drag, but the measurement docs concede the mode store only handles requests while something subscribes through useMapMode(mapId); without a subscriber the map stays in default mode and the draw/edit exclusion silently does not apply.

**Why it matters:** Apps that render MeasurementTool without any useMapMode(mapId) consumer can start a measurement on top of a draw or edit gesture, contradicting the spec the team may be tested against.

**Evidence notes:**
- `openspec/specs/bearing-range-measurement/spec.md:lines 147-154` -- requirement and scenario state the map mode becomes measure for the duration of the measurement
- `packages/map-toolkit/src/deckgl/measurement-layer/measurement-layer.docs.mdx:line 229` -- mode store handles requests only while something subscribes; without a subscriber measurement works without the exclusion
- `packages/map-toolkit/src/deckgl/measurement-layer/store.ts:lines 134-156` -- requestModeChange is emitted fire-and-forget; success is never checked, releaseMeasurementMode no-ops if the mode was not claimed

### EM-256 · BaseMap runs its load logic and the consumer onLoad from MapLibre's...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 758-768`, `pnpm-lock.yaml:lines 1282-1285`, `packages/map-toolkit/CHANGELOG.md:line 19` (3 refs)

BaseMap runs its load logic and the consumer onLoad from MapLibre's load event as a workaround for @deck.gl/mapbox 9.1.14 MapboxOverlay.setProps overwriting the onLoad wrapper; the code says the workaround can be retired once an upstream fix lands, and the lockfile shows the fiber renderer resolving @deck.gl/mapbox 9.1.14 next to @deck.gl/core 9.2.10 (a version skew this package does not control).

**Why it matters:** Nobody owns tracking the upstream fix, and a fiber-renderer upgrade that moves @deck.gl/mapbox could change the behaviour this workaround depends on.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 758-768` -- works around @deck.gl/mapbox 9.1.14 setProps re-sending onLoad; can be retired once an upstream fix lands
- `pnpm-lock.yaml:lines 1282-1285` -- @deckgl-fiber-renderer packages resolve @deck.gl/mapbox@9.1.14 with @deck.gl/core@9.2.10 for packages/map-toolkit
- `packages/map-toolkit/CHANGELOG.md:line 19` -- 6.1.0 records the fix for the deck picking viewport freezing at the initial frame

### EM-259 · Grid layers recompute geometry on every viewport change:...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/grid-layers/core/base-grid-layer.ts:lines 97-100, 178 and 190`, `packages/map-toolkit/src/deckgl/grid-layers/gars/renderer.ts:lines 120-125` (2 refs)

Grid layers recompute geometry on every viewport change: shouldUpdateState returns true on viewportChanged and renderLayers calls definition.renderer.render for each visible zoom range on each call; an open TODO says to memoize by zoom, and the GARS renderer carries a second TODO noting the static grid calculations are redone on every render.

**Why it matters:** Pan and zoom frame cost scales with the NGA grid libraries' line and label generation, which AGENTS.md treats as a frame-budget concern, and no measurement exists to size the problem.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/grid-layers/core/base-grid-layer.ts:lines 97-100, 178 and 190` -- viewportChanged triggers update; TODO memoize grid layers by zoom; renderer.render per range
- `packages/map-toolkit/src/deckgl/grid-layers/gars/renderer.ts:lines 120-125` -- TODO future optimization: static grid calculations are re-calculated on each render

### EM-264 · SymbolLayer caches generated milsymbol data URLs in an unbounded...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/symbol-layer/index.ts:lines 147-152`, `packages/map-toolkit/src/deckgl/symbol-layer/index.ts:lines 196-209 and 230-231` (2 refs)

SymbolLayer caches generated milsymbol data URLs in an unbounded per-instance Map keyed by SIDC plus JSON.stringify of the options, with an open @todo to use an LRU cache, and every cache miss renders synchronously with milsymbol toDataURL on the main thread.

**Why it matters:** Large or highly varied symbol sets grow memory without bound and can stall the first render of new SIDC and option combinations.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/symbol-layer/index.ts:lines 147-152` -- @todo Use LRU cache to limit memory usage; protected generationCache = new Map()
- `packages/map-toolkit/src/deckgl/symbol-layer/index.ts:lines 196-209 and 230-231` -- cache key is sidc-JSON.stringify(options); miss path calls new MilSymbol(...).toDataURL()

### EM-273 · Audio and Video onError handlers carry a FIXME that the media element...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/audio/index.tsx:lines 114-128`, `packages/design-toolkit/src/components/video/index.tsx:lines 113-128`, `packages/design-toolkit/src/components/audio/audio.test.tsx:lines 20-60 and 323-327`, `packages/design-toolkit/src/components/audio/index.tsx:lines 246-250` (4 refs)

Audio and Video onError handlers carry a FIXME that the media element error is currently always null, so the consumer onError callback (only invoked when mediaError is non-null) never fires and the UI shows only a generic fallback message; the root cause is not recorded (it may be that load failures are raised on the source child element rather than the media element, unverified), and unit tests hide the gap by mocking media-chrome and injecting a fake error property.

**Why it matters:** Consumers following the documented onError example get no callback in a real browser, and passing tests give false confidence about error handling.

**Evidence notes:**
- `packages/design-toolkit/src/components/audio/index.tsx:lines 114-128` -- FIXME: this is currently always null; onError only called if mediaError
- `packages/design-toolkit/src/components/video/index.tsx:lines 113-128` -- same FIXME and guard in handleError
- `packages/design-toolkit/src/components/audio/audio.test.tsx:lines 20-60 and 323-327` -- vi.mock of media-chrome and Object.defineProperty(audio, error) to simulate failures
- `packages/design-toolkit/src/components/audio/index.tsx:lines 246-250` -- docs example tells consumers to handle CORS or loading errors in onError

### EM-274 · Input's clear button and Escape key call the consumer onChange with a...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/input/index.tsx:lines 31-34`, `packages/design-toolkit/src/components/input/index.tsx:lines 117-123 and 174-181` (2 refs)

Input's clear button and Escape key call the consumer onChange with a single module-level fake object cast to ChangeEvent (only target.value is set; no currentTarget, preventDefault, stopPropagation or persist), flagged by an unresolved TODO.

**Why it matters:** Consumer onChange handlers that read event.currentTarget or event.target.name, or call preventDefault, will break only on clear, and the same mutable object is shared by every Input instance.

**Evidence notes:**
- `packages/design-toolkit/src/components/input/index.tsx:lines 31-34` -- TODO: Improve this implementation so it is more of a realistic event; clearInputEvent literal
- `packages/design-toolkit/src/components/input/index.tsx:lines 117-123 and 174-181` -- handleChange(clearInputEvent) from button press and Escape when isClearable (default true)

### EM-275 · PortalProvider carries a TODO to ensure proper SSR hydration: during...

Confidence: CONFIRMED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/providers/portal.tsx:lines 40-60`, `packages/design-toolkit/src/components/tooltip/index.tsx:lines 56-75`, `packages/design-toolkit/src/components/dialog/index.tsx:lines 69-88` (3 refs)

PortalProvider carries a TODO to ensure proper SSR hydration: during SSR and the hydration pass it supplies a null container and only switches to document.body or an injected element inside an effect, and it appends the injected element to the parentRef node and removes it on cleanup.

**Why it matters:** Tooltip and Dialog overlay placement with a parentRef has not been verified under SSR or hydration, so first-paint or remount behavior in server-rendered apps is unproven.

**Evidence notes:**
- `packages/design-toolkit/src/providers/portal.tsx:lines 40-60` -- TODO: Ensure proper ssr hydration; isSSR gates the container; appendChild and remove in effect
- `packages/design-toolkit/src/components/tooltip/index.tsx:lines 56-75` -- Tooltip creates its container in an effect once parentRef.current is mounted and passes it to PortalProvider
- `packages/design-toolkit/src/components/dialog/index.tsx:lines 69-88` -- Dialog wraps its overlay in PortalProvider with parentRef

### EM-276 · The Notice dequeue-by-filter path, the only code that reads the...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/notice/list.test.tsx:lines 260-262`, `packages/design-toolkit/src/components/notice/list.tsx:lines 132-148` (2 refs)

The Notice dequeue-by-filter path, the only code that reads the undocumented queue.queue field, has no integration test; list.test.tsx records a TODO and relies solely on unit tests of matchesDequeueFilter.

**Why it matters:** A react-aria-components change to the queue internals would break dequeue behavior with no failing test.

**Evidence notes:**
- `packages/design-toolkit/src/components/notice/list.test.tsx:lines 260-262` -- TODO: Add integration tests for dequeue filtering; async bus event timing is complex
- `packages/design-toolkit/src/components/notice/list.tsx:lines 132-148` -- dequeue handler filters queue.queue then clears or closes toasts

### EM-291 · QueryBuilder has no multiselect value editor (TODO in types). A field...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/query-builder/types.ts:line 43`, `packages/design-toolkit/src/components/query-builder/value-editor.tsx:lines 259-262`, `packages/design-toolkit/src/components/query-builder/value-editor.tsx:line 103` (3 refs)

QueryBuilder has no multiselect value editor (TODO in types). A field configured with a multiselect editor type renders no value input at all, because the editor map lookup falls through to null with no warning.

**Why it matters:** Anyone porting an react-querybuilder config that uses multiselect gets a silently empty rule value, not an error.

**Evidence notes:**
- `packages/design-toolkit/src/components/query-builder/types.ts:line 43` -- TODO need to add multiselect back in when we have a compatible component
- `packages/design-toolkit/src/components/query-builder/value-editor.tsx:lines 259-262` -- Editor = valueEditors[type]; if no Editor the component returns null, and the valueEditors map has no multiselect key
- `packages/design-toolkit/src/components/query-builder/value-editor.tsx:line 103` -- SelectValueEditor still has a dead multiple={type === 'multiselect'} branch

### EM-292 · DrawerClose deliberately does not forward ...rest because of a...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/drawer/close.tsx:lines 52-54`, `packages/design-toolkit/src/components/drawer/trigger.tsx:line 71` (2 refs)

DrawerClose deliberately does not forward ...rest because of a suspected memory leak in react-aria Pressable, with the note 'Still investigating'. DrawerTrigger itself spreads rest into Pressable, so the leak suspicion is unresolved and inconsistent.

**Why it matters:** DrawerClose silently drops className, data attributes and other props, and the underlying leak (if real) may also affect every DrawerTrigger and DrawerMenuItem.

**Evidence notes:**
- `packages/design-toolkit/src/components/drawer/close.tsx:lines 52-54` -- Note, not using ...rest due to possible memory leak within Pressable. Still investigating.
- `packages/design-toolkit/src/components/drawer/trigger.tsx:line 71` -- return <Pressable {...rest} onPress={handlePress} /> spreads rest

### EM-293 · Coordinate paste tests are partly vacuous. The UTM paste test passes...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/coordinate-field/coordinate-field.test.tsx:lines 1181-1207`, `packages/design-toolkit/src/components/coordinate-field/coordinate-field.test.tsx:lines 1279-1300`, `packages/design-toolkit/src/components/coordinate-field/coordinate-field.test.tsx:lines 1425-1430`, `packages/design-toolkit/src/hooks/coordinate-field:directory listing` (4 refs)

Coordinate paste tests are partly vacuous. The UTM paste test passes whether or not onChange fires, the disambiguation modal test only asserts if the modal happens to appear, and a comment points to 'use-coordinate-paste hook tests' that do not exist.

**Why it matters:** The multi-format disambiguation dialog (radio selection, Apply, Cancel, focus handling) and UTM paste have effectively no automated coverage despite looking tested.

**Evidence notes:**
- `packages/design-toolkit/src/components/coordinate-field/coordinate-field.test.tsx:lines 1181-1207` -- if onChange called assert value else assert not called; comment says UTM paste may not be fully supported in JSDOM
- `packages/design-toolkit/src/components/coordinate-field/coordinate-field.test.tsx:lines 1279-1300` -- queryByText Select Coordinate Format asserted only inside if (modal)
- `packages/design-toolkit/src/components/coordinate-field/coordinate-field.test.tsx:lines 1425-1430` -- coverage strategy cites unit tests in use-coordinate-paste hook tests
- `packages/design-toolkit/src/hooks/coordinate-field:directory listing` -- index.ts plus six hook files and no test files

### EM-317 · Open TODO: locale and format options for timeline labels are meant to...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/gantt/utils/formatting.ts:lines 14-15`, `packages/design-toolkit/src/components/gantt/context/index.tsx:lines 44-62` (2 refs)

Open TODO: locale and format options for timeline labels are meant to become configurable through GanttProviderProps but are not; the TODO does not mention time zone, which is also fixed.

**Why it matters:** Any non-US or non-UTC deployment needs a public API change (semver-minor at least) before labels can be localized.

**Evidence notes:**
- `packages/design-toolkit/src/components/gantt/utils/formatting.ts:lines 14-15` -- TODO: Make locale and format options configurable via GanttProviderProps; DEFAULT_LOCALE en-US
- `packages/design-toolkit/src/components/gantt/context/index.tsx:lines 44-62` -- GanttProviderProps has no locale, format or timeZone field

### EM-318 · The initial scroll position is fixed at the midpoint of startTimeMs...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/gantt/context/index.tsx:lines 83 and 119`, `packages/design-toolkit/src/components/gantt/context/store/index.tsx:line 35`, `packages/design-toolkit/src/components/gantt/hooks/use-total-data-region-thresholds/index.mdx:lines 203-212`, `packages/design-toolkit/src/components/gantt/gantt.docs.mdx:line 447` (4 refs)

The initial scroll position is fixed at the midpoint of startTimeMs and endTimeMs and consumers cannot set it; the threshold hook spec says the component should eventually accept an initial position prop to avoid an immediate threshold callback, and the store is seeded once so later prop changes rely on scroll-sync re-anchoring.

**Why it matters:** Teams that want the Gantt to open at now or at the start of the data cannot do so without an API addition, and starting at the edge would fire onThresholdMet immediately.

**Evidence notes:**
- `packages/design-toolkit/src/components/gantt/context/index.tsx:lines 83 and 119` -- midpointMs computed and passed as the store start position
- `packages/design-toolkit/src/components/gantt/context/store/index.tsx:line 35` -- createGanttStore runs once inside useState lazy initializer
- `packages/design-toolkit/src/components/gantt/hooks/use-total-data-region-thresholds/index.mdx:lines 203-212` -- Key Assumptions: position initialized to midpoint; component should at some point allow an initial value prop
- `packages/design-toolkit/src/components/gantt/gantt.docs.mdx:line 447` -- Temporal Position Anchoring section never mentions the midpoint default

### EM-319 · Column drag-and-drop is advertised but not implemented:...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/kanban/column-header-drag-handle.tsx:lines 19-27`, `packages/design-toolkit/src/components/kanban/mock-data.ts:line 19`, `packages/design-toolkit/src/hooks/kanban/index.ts:lines 57-60`, `packages/design-toolkit/src/components/kanban/kanban.docs.mdx:lines 11 and 25` (4 refs)

Column drag-and-drop is advertised but not implemented: KanbanColumnHeaderDragHandle is a purely visual icon labelled 'Drag column', columns are only droppables, and the sample board lists 'Drag and Drop Columns' as an open To Do card.

**Why it matters:** Screen readers announce a drag action that does nothing, and consumers expecting column reordering must build it themselves.

**Evidence notes:**
- `packages/design-toolkit/src/components/kanban/column-header-drag-handle.tsx:lines 19-27` -- doc says visual indicator for column dragging; Icon has aria-label 'Drag column' and no drag wiring
- `packages/design-toolkit/src/components/kanban/mock-data.ts:line 19` -- To Do card titled 'Drag and Drop Columns'
- `packages/design-toolkit/src/hooks/kanban/index.ts:lines 57-60` -- columns use useDroppable only; useSortable is used for cards
- `packages/design-toolkit/src/components/kanban/kanban.docs.mdx:lines 11 and 25` -- intro promises drag-and-drop for both cards and columns; handle described only as a visual indicator for column dragging

### EM-368 · The lib/css, lib/vite and lib/webpack subpath exports are marked...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: low
First seen: 2026-12-03
Evidence: `packages/design-foundation/src/lib/css.ts:lines 46-52`, `packages/design-foundation/src/lib/vite.ts:line 22`, `packages/design-foundation/src/lib/webpack.ts:line 24`, `packages/design-foundation/package.json:lines 43-46 and 62-65`, `packages/postcss-tailwind-css-modules/src/index.ts:lines 64-71` (5 refs)

The lib/css, lib/vite and lib/webpack subpath exports are marked @deprecated in favor of the PostCSS plugin but remain published with a runtime string-hash dependency and optional vite/webpack dependencies, with no removal version or date; the legacy helper preserves only group\/ classes, so it never supported the peer/ classes the plugin handles.

**Why it matters:** Removing the subpaths is a semver-major change with no stated timeline, and anyone still on the old path lacks peer/ support.

**Evidence notes:**
- `packages/design-foundation/src/lib/css.ts:lines 46-52` -- @deprecated; generateScopedClassName leaves only classNames starting with group\/ unhashed
- `packages/design-foundation/src/lib/vite.ts:line 22` -- @deprecated Use @accelint/postcss-tailwind-css-modules with postcss instead
- `packages/design-foundation/src/lib/webpack.ts:line 24` -- same deprecation notice
- `packages/design-foundation/package.json:lines 43-46 and 62-65` -- subpaths still exported; vite and webpack in optionalDependencies
- `packages/postcss-tailwind-css-modules/src/index.ts:lines 64-71` -- plugin handles both group/ and peer/

### EM-374 · The shared density vocabulary (cozy, compact, crammed) lives only in...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `openspec/specs/density-variant-type/spec.md:lines 61-68`, `packages/design-toolkit/src/components/list/types.ts:lines 21-25`, `packages/design-toolkit/src/components/menu/types.ts:lines 39-41`, `packages/design-toolkit/src/components/accordion/types.ts:lines 27-29`, `packages/design-foundation/src/variants/variants.json:lines 26-30` (5 refs)

The shared density vocabulary (cozy, compact, crammed) lives only in design-toolkit TypeScript types and per-component CSS Module classes, not in design-foundation variants (which expose only size-xsmall to size-xlarge via data-size); List, Menu and Accordion are a provisional two-valued subset until a follow-up change align-collection-density-scale revisits it, and no such change exists under openspec/changes.

**Why it matters:** Widening the List, Menu and Accordion unions later is a public type change with an undecided scale and owner, and density cannot be expressed through the foundation variant system.

**Evidence notes:**
- `openspec/specs/density-variant-type/spec.md:lines 61-68` -- two-valued subset SHALL carry a comment saying it is provisional until align-collection-density-scale
- `packages/design-toolkit/src/components/list/types.ts:lines 21-25` -- Provisional subset (no 'crammed') until align-collection-density-scale revisits it
- `packages/design-toolkit/src/components/menu/types.ts:lines 39-41` -- same provisional comment, Exclude<DensityVariant, 'crammed'>
- `packages/design-toolkit/src/components/accordion/types.ts:lines 27-29` -- same provisional comment
- `packages/design-foundation/src/variants/variants.json:lines 26-30` -- size-* variants only; no density variant

### EM-383 · Known limitation recorded only in a code comment: there is no...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream/src/transport.ts:lines 91-93`, `packages/stream/README.md:sections Transports and useWebSocketStream` (2 refs)

Known limitation recorded only in a code comment: there is no client-side liveness watchdog because browsers cannot send WS pings, so a quiet-but-dead WebSocket is only caught server-side and WS endpoints must heartbeat like the SSE ones. The same applies to EventSource (no watchdog exists for it either), and the requirement is not stated in the README.

**Why it matters:** A half-open connection (NAT timeout, proxy drop) stays 'connected' with stale data indefinitely unless the backend sends periodic keepalive frames.

**Evidence notes:**
- `packages/stream/src/transport.ts:lines 91-93` -- 'No client-side liveness watchdog ... WS endpoints should heartbeat like the SSE ones'
- `packages/stream/README.md:sections Transports and useWebSocketStream` -- no heartbeat or half-open-connection guidance

### EM-388 · Provider and client lifecycle are placeholders marked 'Future':...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream/src/stream-client.ts:lines 19-22 and 70-81`, `packages/stream/src/react/stream-client-provider.tsx:lines 48-53`, `packages/stream/ARCHITECTURE.md:section 9 Future Considerations` (3 refs)

Provider and client lifecycle are placeholders marked 'Future': StreamClient.mount()/unmount() keep a refcount that does nothing, so unmounting StreamClientProvider neither closes connections nor clears the cache (streams live until gcTime, or forever with Infinity). Focus/online managers and client-level defaultOptions/logger are noted as future work, so there is no reconnect-on-online/visibility behavior and no global default for gcTime or messageHistory.

**Why it matters:** Logout or tenant-switch flows must call client.clear() themselves, and nothing handles going offline or tab backgrounding beyond what the browser does.

**Evidence notes:**
- `packages/stream/src/stream-client.ts:lines 19-22 and 70-81` -- 'Future: defaultOptions, logger, etc.' and 'Future: subscribe to focus/online managers' / 'Future: unsubscribe from managers'
- `packages/stream/src/react/stream-client-provider.tsx:lines 48-53` -- effect only calls client.mount()/unmount(); no cleanup of streams
- `packages/stream/ARCHITECTURE.md:section 9 Future Considerations` -- states no package-specific roadmap or tech debt was provided, so the Future notes are tracked nowhere

### EM-391 · Neither package has pages in apps/docs; the README files are the only...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `ARCHITECTURE.md:lines 126 and 215`, `apps/docs/content/docs/packages/websocket/index.mdx:line 11`, `apps/docs/.index.json:lines 1785-1786` (3 refs)

Neither package has pages in apps/docs; the README files are the only user documentation. The root ARCHITECTURE.md claim is still accurate (no drift found), but the docs site does contain an 'Under Construction' page for the empty @accelint/websocket stub while the package that actually implements WebSocket support has none, and apps/docs/.index.json has no entries for either package.

**Why it matters:** AGENTS.md requires docs be tracked via apps/docs/.index.json, so API drift in these two packages is currently untracked by that mechanism.

**Evidence notes:**
- `ARCHITECTURE.md:lines 126 and 215` -- 'The stream and stream-devtools packages do not yet have pages here'
- `apps/docs/content/docs/packages/websocket/index.mdx:line 11` -- 'Under Construction: ... does not yet export any functionality' - the only WebSocket page on the docs site
- `apps/docs/.index.json:lines 1785-1786` -- websocket is indexed; no stream or stream-devtools source paths appear

### EM-396 · Documented known limitation: under React StrictMode (Next.js dev...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/stream-devtools/CHANGELOG.md:lines 37-40`, `packages/stream-devtools/README.md:lines 57-65`, `packages/stream-devtools/src/react/plugin.tsx:lines 28-36 and 61` (3 refs)

Documented known limitation: under React StrictMode (Next.js dev default) a mounted devtools panel keeps the theme it first mounted with until reload, inherited from the upstream React panel host. Separately, history from before the panel is first opened is limited to what the cache still holds because the store is only created when the panel first renders.

**Why it matters:** No fix is planned or tracked; engineers debugging theme issues or missing early messages should know these are accepted limits, not bugs in their setup.

**Evidence notes:**
- `packages/stream-devtools/CHANGELOG.md:lines 37-40` -- 'Known limitation, shared with TanStack's own panels: a mounted panel keeps its mount-time theme until reload'
- `packages/stream-devtools/README.md:lines 57-65` -- 'History from before the devtools first open is limited to what the stream cache still holds' and the StrictMode theme limitation
- `packages/stream-devtools/src/react/plugin.tsx:lines 28-36 and 61` -- getOrCreateStore is only called inside the StreamsPanel render

### EM-410 · Unresolved TODO/FIXME markers in the worker implementation: whether...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/web-worker/src/worker/index.ts:lines 48 and 125-128`, `packages/web-worker/src/worker/index.ts:lines 170-171 and 182-184`, `packages/web-worker/src/worker/index.ts:lines 251 and 279-283` (3 refs)

Unresolved TODO/FIXME markers in the worker implementation: whether transferables can be nullable (line 48), an unverified edge-case guard whose null check comes after the destructuring it protects (lines 125-128), and three @ts-expect-error FIXME suppressions. The one at lines 170-171 hides that destroy() removes the message listener from the SharedWorker object although it was attached to worker.port, so shared-worker listeners are never cleaned up.

**Why it matters:** The type errors are suppressed rather than resolved, so SharedWorker lifecycle behavior (cleanup, connect handling) is unverified, and the package has no test script or test files to compensate.

**Evidence notes:**
- `packages/web-worker/src/worker/index.ts:lines 48 and 125-128` -- TODO allow transferables nullable; TODO verify valid edge case after const { id, ok, error } = data
- `packages/web-worker/src/worker/index.ts:lines 170-171 and 182-184` -- FIXME ts-expect-error on worker.removeEventListener while the listener was added to worker.port
- `packages/web-worker/src/worker/index.ts:lines 251 and 279-283` -- FIXME connect event not recognized; IDEA to detect shared via self type

### EM-421 · A one-instance guard exists but is dead code: lib/duplicate-check...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/hotkey-manager/src/lib/duplicate-check/index.ts:lines 13-15 and 26-35`, `packages/hotkey-manager/src/lib/duplicate-check/index.test.ts:lines 20-32`, `packages/hotkey-manager/README.md:line 285`, `packages/hotkey-manager/src/index.ts:lines 12-31` (4 refs)

A one-instance guard exists but is dead code: lib/duplicate-check throws if a second copy of the library loads, with a TODO saying it causes problems with SSR and/or HMR, yet nothing in src imports it (only its own test does). The README instead relies on peer-dependency discipline to keep a single instance, and two copies would each own separate hotkey stores and window listeners.

**Why it matters:** A duplicated install (version skew across map-toolkit and an app) would double-fire every hotkey with no error, and the team must decide whether to fix and wire in the guard or delete it.

**Evidence notes:**
- `packages/hotkey-manager/src/lib/duplicate-check/index.ts:lines 13-15 and 26-35` -- TODO revisit, problems with SSR and/or HMR; global symbol check throws on duplicate
- `packages/hotkey-manager/src/lib/duplicate-check/index.test.ts:lines 20-32` -- module is tested in isolation
- `packages/hotkey-manager/README.md:line 285` -- peer dependency is said to ensure only one hotkey manager instance exists
- `packages/hotkey-manager/src/index.ts:lines 12-31` -- public barrel does not import duplicate-check

### EM-437 · The docblock-only changes in this window (is-between, is-not-between,...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `packages/predicates/src/is-between/index.ts:line 43` (1 ref)

The docblock-only changes in this window (is-between, is-not-between, is-noyes) only added return type annotations and kept the string-sort bounds normalisation in isBetween, so the numeric-sort defect remains unfixed.

**Why it matters:** A new team should treat isBetween with bounds such as [2, 10] as still broken until a fix lands with a failing test first.

**Evidence notes:**
- `packages/predicates/src/is-between/index.ts:line 43` -- const sorted = [...bounds].sort() as [number, number]; still no comparator after the typing change

### EM-462 · ntds dev script changed from tsc --watch to tsdown --watch...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/ntds/package.json:scripts.dev`, `packages/ntds/ARCHITECTURE.md:section 7` (2 refs)

ntds dev script changed from tsc --watch to tsdown --watch --no-clean, but ntds ARCHITECTURE and AGENTS never say whether watch mode also regenerates core components. generate is a separate step, so editing icons/core during dev does not update src/core.

**Why it matters:** Contributors iterating on symbols may think watch mode picks up SVG changes; it does not.

**Evidence notes:**
- `packages/ntds/package.json:scripts.dev` -- tsdown --watch --no-clean
- `packages/ntds/ARCHITECTURE.md:section 7` -- mentions only pnpm build and generate:masked for regeneration

### EM-479 · web-worker still carries unresolved type holes: three ts-expect-error...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `packages/web-worker/src/worker/index.ts:lines 48, 190, 271, 303`, `packages/web-worker/src/index.ts:line 18` (2 refs)

web-worker still carries unresolved type holes: three ts-expect-error FIXME comments on addEventListener/removeEventListener for message and connect events, a TODO on whether transferables can be nullable in Action, and a destroy path that depends on the casts. The newly exported WorkerClient type (run, destroy, instance) was layered over these without resolving them.

**Why it matters:** WorkerClient is now public API, so changing Action or the listener typing later is a semver question; the underlying SharedWorker event typing is unresolved.

**Evidence notes:**
- `packages/web-worker/src/worker/index.ts:lines 48, 190, 271, 303` -- TODO: allow for transferables to be nullable; ts-expect-error FIXME at message and connect listeners
- `packages/web-worker/src/index.ts:line 18` -- WorkerClient now exported from the public entry

### EM-486 · scripts/build-index.ts, which generates every src/index.ts barrel,...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-15
Evidence: `scripts/build-index.ts:lines 104-107` (1 ref)

scripts/build-index.ts, which generates every src/index.ts barrel, only collects ExportNamedDeclaration nodes. Barrel re-exports of the form export * from or export * as ns from (ExportAllDeclaration) are silently dropped from the generated barrel. A TODO notes the gap but nothing fails when it happens.

**Why it matters:** A source file that uses export-star appears fine locally, but its public API vanishes from the barrel on the next pnpm indexer run, which is a silent public-API break for a published package.

**Evidence notes:**
- `scripts/build-index.ts:lines 104-107` -- TODO: support export ... from syntax; filter keeps only node.type === ExportNamedDeclaration

### EM-422 · Redeploying the public sites and running the release paths depended...

Confidence: CONFIRMED
Category: team-process
Severity: high
First seen: 2026-12-03
History (2026-12-15): unknown-unknown -> known-unknown — Release paths are documented as of 2026-12-15, but the beta exit path cannot work today, the npm token scope is unknown, and publishing from branch-controlled workflows is a configuration the maintainers have not assessed.
Evidence: `documentation/STABLE_RELEASE.md:whole file`, `documentation/BETA_RELEASE.md:beta exit notice`, `.github/workflows/release-beta.yml:Verify beta prerelease mode step`, `documentation/STABLE_RELEASE.md:NPM_TOKEN section`, `documentation/STABLE_RELEASE.md:main ruleset section` (5 refs)

Redeploying the public sites and running the release paths depended on knowledge that was not written down, and for hosting not even the builder interview could supply it; the beta exit path and the npm token scope remain open.

**Why it matters:** Release paths are documented as of 2026-12-15, but the beta exit path cannot work today, the npm token scope is unknown, and publishing from branch-controlled workflows is a configuration the maintainers have not assessed.

**Evidence notes:**
- `documentation/STABLE_RELEASE.md:whole file` -- Release paths, token placement, ruleset shape and failure signatures now documented as observed 2026-12-15 or maintainer-stated
- `documentation/BETA_RELEASE.md:beta exit notice` -- States that beta exit does not work today and documents no workaround; a follow-up change is needed
- `.github/workflows/release-beta.yml:Verify beta prerelease mode step` -- Exits 1 unless pre.json has mode pre and tag beta, so exit mode is rejected
- `documentation/STABLE_RELEASE.md:NPM_TOKEN section` -- Owner, token type and 90-day rotation are maintainer-stated; scope is unknown and EM-004 calls it an org automation token
- `documentation/STABLE_RELEASE.md:main ruleset section` -- Ruleset has 1 required approval and no required status checks, unlike the earlier reading of required reviews and status checks

## Assumptions (Unknown Known)

### EM-007 · CI runs no tsc type check on any package: ci.yml has no tsc step...

Confidence: CONFLICTING
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Status: resolved
Evidence: `.github/workflows/ci.yml:line 51`, `turbo.json:lines 41-43`, `packages/design-toolkit/package.json:lines 535-536`, `packages/map-toolkit/package.json:lines 244-245` (4 refs)

CI runs no tsc type check on any package: ci.yml has no tsc step except typecheck:scripts (root scripts only), turbo.json defines no typecheck task, and design-toolkit's typecheck script (tsc --noEmit on a solution-style tsconfig) is not invoked by any task; the AGENTS.md gate of tsc --noEmit -p tsconfig.dist.json for design-toolkit and map-toolkit exists only as local discipline, while the same file says tsdown build exits 0 on type errors.

**Why it matters:** Resolved 2026-12-15. ci.yml line 51 now runs pnpm run typecheck after build and before format:check, and turbo.json defines a typecheck task (depends on ^build). design-toolkit and map-toolkit typecheck now runs tsc --noEmit on tsconfig.dist.json, which checks shipped source. Original concern was that type errors in the two largest packages could merge and ship because tsdown exits 0 on type errors.

**Evidence notes:**
- `.github/workflows/ci.yml:line 51` -- run: pnpm run typecheck, ahead of format:check and lint
- `turbo.json:lines 41-43` -- typecheck task with dependsOn ^build
- `packages/design-toolkit/package.json:lines 535-536` -- typecheck is tsc --noEmit -p tsconfig.dist.json; typecheck:dev covers tests and Storybook
- `packages/map-toolkit/package.json:lines 244-245` -- same typecheck and typecheck:dev split

### EM-008 · No CI check verifies that committed generated artifacts are current:...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `turbo.json:lines 6-16 and 41-52`, `.github/workflows/ci.yml:lines 42-46`, `scripts/license.mjs:lines 43-55`, `ARCHITECTURE.md:line 190`, `packages/stream/catalog-info.yaml:line 19`, `packages/stream-devtools/catalog-info.yaml:line 20`, `package.json:lines 52-60` (7 refs)

No CI check verifies that committed generated artifacts are current: build and format:check depend on the index and license tasks, which rewrite barrels and license headers in place before Biome runs, and no workflow does a git diff gate, so stale src/index.ts barrels or missing headers pass CI; catalog-info.yaml is only regenerated at version time and has already drifted (stream and stream-devtools say package/version 0.1.0 versus 0.3.1 and 2.0.1; hotkey-manager has none), and the root catalog-info.yaml is outside the per-package turbo constellation-tracker run.

**Why it matters:** Drift in barrels, headers and the Backstage catalog is only caught if a developer's local pre-commit hook ran, so public exports and catalog metadata can silently diverge from source.

**Evidence notes:**
- `turbo.json:lines 6-16 and 41-52` -- build dependsOn index; license dependsOn index; format and format:check dependOn license
- `.github/workflows/ci.yml:lines 42-46` -- build then format:check, no git diff or exit-code step
- `scripts/license.mjs:lines 43-55` -- writes the header into any file lacking it, so missing headers self-heal instead of failing
- `ARCHITECTURE.md:line 190` -- claims Apache-2.0 headers are enforced on every source file
- `packages/stream/catalog-info.yaml:line 19` -- package/version 0.1.0 while packages/stream/package.json line 4 is 0.3.1
- `packages/stream-devtools/catalog-info.yaml:line 20` -- package/version 0.1.0 while package.json line 4 is 2.0.1
- `package.json:lines 52-60` -- changeset:version runs constellation-tracker via turbo across workspace packages only; root catalog-info.yaml is not a workspace package target

### EM-009 · Publishing to npm is gated only by the NPM_TOKEN repository secret:...

Confidence: CONFIRMED
Category: team-process
Severity: high
First seen: 2026-12-03
Evidence: `.github/workflows/release.yml:lines 37-54`, `.github/workflows/release-beta.yml:lines 3-5 and 68-87`, `.github/workflows/publish-experimental.yml:lines 2-3, 11 and 78-101`, `.github/workflows/release.yml:lines 13-16`, `.github/CODEOWNERS:line 7`, `ARCHITECTURE.md:line 153 (section 5 table)`, `ARCHITECTURE.md:line 190 (section 7)`, `builder-interview:2026-12-03 npm token and branch protection question` (8 refs)

Publishing to npm is gated only by the NPM_TOKEN repository secret: release.yml (push to main), release-beta.yml (push to any beta/** branch) and publish-experimental.yml (manual dispatch on any experimental/* branch) each write it to ~/.npmrc and run branch-controlled build code, with no GitHub environment key, no required reviewer and no id-token permission for provenance; who can actually publish therefore depends on branch rulesets, secret scoping, repo Actions settings and the npm token, none of which are written down in the repo. The builder interview states that the token is an organization automation token and that main is protected; protection of beta/** and experimental/* branches, token scope and rotation steps were not covered.

**Why it matters:** The security of the @accelint npm scope rests on settings outside the repository, so a new team must audit rulesets, secret scoping and token ownership before trusting or rotating the release path.

**Evidence notes:**
- `.github/workflows/release.yml:lines 37-54` -- NPM_TOKEN written to ~/.npmrc, passed as NPM_TOKEN and NODE_AUTH_TOKEN to changesets/action
- `.github/workflows/release-beta.yml:lines 3-5 and 68-87` -- triggered by any push to beta/** and publishes with the same secret
- `.github/workflows/publish-experimental.yml:lines 2-3, 11 and 78-101` -- workflow_dispatch limited only by an if on refs/heads/experimental/, same secret
- `.github/workflows/release.yml:lines 13-16` -- permissions list contents, pull-requests, issues write but no id-token, so no provenance
- `.github/CODEOWNERS:line 7` -- catch-all owners are three individual accounts
- `ARCHITECTURE.md:line 153 (section 5 table)` -- npm registry publishing via Changesets release GitHub Actions using the NPM_TOKEN secret
- `ARCHITECTURE.md:line 190 (section 7)` -- npm publishing authenticates with a long-lived NPM_TOKEN secret; no npm provenance attestation is configured
- `builder-interview:2026-12-03 npm token and branch protection question` -- Org automation token; main protection fully enforced

### EM-010 · publish-experimental.yml validates the branch-derived feature name...

Confidence: INFERRED
Category: product-user
Severity: high
First seen: 2026-12-03
Evidence: `.github/workflows/publish-experimental.yml:lines 28-34`, `.github/workflows/publish-experimental.yml:lines 96-98`, `documentation/EXPERIMENTAL_RELEASE.md:line 38` (3 refs)

publish-experimental.yml validates the branch-derived feature name only against ^[a-z][a-z0-9-]*$ and then runs changeset publish --tag with it, so a branch named experimental/latest or experimental/beta passes validation and would move the latest or beta dist-tag onto an experimental snapshot version; there is no reserved-name denylist.

**Why it matters:** One mis-named branch by anyone able to dispatch the workflow could repoint the default install tag for consumers of the published packages.

**Evidence notes:**
- `.github/workflows/publish-experimental.yml:lines 28-34` -- comment says the name becomes an npm dist-tag so it is restricted to a slug pattern; latest and beta both match the pattern
- `.github/workflows/publish-experimental.yml:lines 96-98` -- pnpm changeset publish --tag with the extracted feature name
- `documentation/EXPERIMENTAL_RELEASE.md:line 38` -- branch naming rule is only lowercase and hyphens, starting with experimental/

### EM-012 · The Version Packages PRs are opened by changesets/action with the...

Confidence: CONFLICTING
Category: team-process
Severity: high
First seen: 2026-12-03
Evidence: `.github/workflows/release.yml:lines 45-54`, `package.json:line 50`, `.github/workflows/ci.yml:lines 3-6`, `.github/workflows/release-beta.yml:lines 58-66`, `builder-interview:2026-12-03 branch protection question` (5 refs)

The Version Packages PRs are opened by changesets/action with the default GITHUB_TOKEN, and PRs created that way do not trigger pull_request workflows, so they get no ci.yml run (ci.yml only listens for opened and synchronize, so close and reopen will not trigger it either); release.yml also has no needs or workflow_run link to ci.yml and runs only pnpm run build before changeset publish, so a stable publish in release.yml is not preceded by lint, test or type checks in that run. The builder interview states that required status checks are enforced on main, which this reading does not square with, because a pull request with no check runs would be unmergeable without a manual trigger or a bypass; which of those happens is not recorded, and the GitHub trigger behaviour was not verified here.

**Why it matters:** Whether a merged Version Packages PR is validated depends on repo rulesets and manual pushes outside the repo, and a red main CI run does not stop the npm publish.

**Evidence notes:**
- `.github/workflows/release.yml:lines 45-54` -- changesets/action with GITHUB_TOKEN env, publish-script pnpm run changeset:release
- `package.json:line 50` -- changeset:release is pnpm run build && pnpm changeset publish
- `.github/workflows/ci.yml:lines 3-6` -- pull_request types are only opened and synchronize
- `.github/workflows/release-beta.yml:lines 58-66` -- beta flow does run build, lint and test before publishing, unlike release.yml
- `builder-interview:2026-12-03 branch protection question` -- Required status checks are enforced on main

### EM-013 · coverage-comment.yml, visual-regression.yml and memlab.yml run on...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `.github/workflows/coverage-comment.yml:lines 19-21 and 109-113`, `.github/workflows/visual-regression.yml:lines 24-26 and 139-148`, `.github/workflows/memlab.yml:lines 92-96`, `CONTRIBUTING.md:lines 17-21`, `.github/workflows/visual-regression-update.yml:lines 47-51` (5 refs)

coverage-comment.yml, visual-regression.yml and memlab.yml run on plain pull_request and post PR comments with the default token and no fork guard, so on fork PRs (the documented outside-contributor path) the token is read-only and the comment step is expected to fail the check; visual-regression-update.yml also cannot update baselines for a fork branch because it checks out and pushes github.ref inside this repo, and no pull_request_target workflow exists to cover forks.

**Why it matters:** External contributors likely see red checks they cannot fix, and maintainers must hand-update baselines on their behalf.

**Evidence notes:**
- `.github/workflows/coverage-comment.yml:lines 19-21 and 109-113` -- pull-requests write permission and final comment step with no continue-on-error
- `.github/workflows/visual-regression.yml:lines 24-26 and 139-148` -- same pattern for the VRT comment
- `.github/workflows/memlab.yml:lines 92-96` -- same pattern for the MemLab comment
- `CONTRIBUTING.md:lines 17-21` -- outside contributors fork and open PRs from the fork
- `.github/workflows/visual-regression-update.yml:lines 47-51` -- checks out github.ref of this repo; push goes back to the same branch

### EM-014 · CI inputs are largely unpinned: every action is referenced by mutable...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `.github/workflows/security.yml:lines 17-18 and 25-26`, `.github/workflows/coverage-comment.yml:lines 106-107`, `.github/workflows/copilot-setup-steps.yml:lines 26-29`, `.github/workflows/ci.yml:lines 1-16`, `.github/workflows/release.yml:lines 18, 30 and 45` (5 refs)

CI inputs are largely unpinned: every action is referenced by mutable tag (checkout@v7, cache@v6, pnpm/setup@v3, changesets/action@v2, github-script@v9 and others), trufflesecurity/trufflehog by the main branch, the semgrep job by the unpinned semgrep/semgrep image, copilot-setup-steps installs @fission-ai/openspec globally with no version, and coverage-comment.yml runs pnpm add -w octokit at job time (latest release, not declared in any package.json) in a job holding a pull-requests write token; ci.yml and security.yml declare no permissions block, so their token scope depends on repo defaults not visible here.

**Why it matters:** A compromised or breaking upstream tag, branch or latest release can alter CI and the release job without any change in this repo.

**Evidence notes:**
- `.github/workflows/security.yml:lines 17-18 and 25-26` -- uses trufflesecurity/trufflehog@main and container image semgrep/semgrep
- `.github/workflows/coverage-comment.yml:lines 106-107` -- run pnpm add -w octokit before posting the comment
- `.github/workflows/copilot-setup-steps.yml:lines 26-29` -- actions/checkout@v4 and npm install -g @fission-ai/openspec unpinned
- `.github/workflows/ci.yml:lines 1-16` -- no permissions block on the CI job
- `.github/workflows/release.yml:lines 18, 30 and 45` -- release job also references actions by major tag only

### EM-015 · Automated security gates are narrower than ARCHITECTURE.md section 7...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `.github/workflows/security.yml:lines 17-30`, `ARCHITECTURE.md:line 190`, `package.json:lines 62-64` (3 refs)

Automated security gates are narrower than ARCHITECTURE.md section 7 implies: Semgrep runs as semgrep scan --config auto with no --error flag (the CLI exits 0 on findings by default, so it is advisory, and it pulls rules from the Semgrep registry at runtime), TruffleHog runs with --only-verified, no workflow runs pnpm audit or dependency review, and there is no Dependabot or Renovate config (confirmed), so dependency upgrades are manual taze scripts.

**Why it matters:** Known-vulnerable transitive dependencies and unverified secrets can merge without any failing check, and nothing in the repo shows whether Dependabot alerts are on.

**Evidence notes:**
- `.github/workflows/security.yml:lines 17-30` -- trufflehog extra_args --only-verified; semgrep scan --config auto; semgrep skipped for dependabot[bot]
- `ARCHITECTURE.md:line 190` -- No Dependabot/Renovate config; Dependabot may be enabled in GitHub settings
- `package.json:lines 62-64` -- deps:version-major, minor and patch are manual pnpm taze commands

### EM-017 · The // __private-exports opt-out in scripts/build-index.ts is honored...

Confidence: CONFLICTING
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `scripts/build-index.ts:lines 83-92`, `packages/temporal/src/timers/utils.ts:line 13`, `packages/temporal/src/index.ts:line 18`, `packages/geo/src/coordinates/latlon/internal/format.ts:line 13`, `packages/geo/src/index.ts:lines 36-39 and 77`, `packages/core/src/safe-enum/valid-enum-structures/index.ts:line 13`, `packages/temporal/README.md:lines 68-72` (7 refs)

The // __private-exports opt-out in scripts/build-index.ts is honored only when it is the literal first line of the file, but five files place it after the license header (line 13), so it is silently ignored and their exports are hoisted into the public barrels (for example temporal exports callNextSecond and remainder from timers/utils, and geo exports createFormatter and getOrdinal from internal/ modules).

**Why it matters:** Symbols intended to be private are already public API on npm, so removing them later is a semver-major change and the marker cannot be trusted as a visibility control.

**Evidence notes:**
- `scripts/build-index.ts:lines 83-92` -- contents.startsWith('// __private-exports' + newline) returns no exports
- `packages/temporal/src/timers/utils.ts:line 13` -- marker after the license header
- `packages/temporal/src/index.ts:line 18` -- export { callNextSecond, remainder } from './timers/utils'
- `packages/geo/src/coordinates/latlon/internal/format.ts:line 13` -- marker after the license header
- `packages/geo/src/index.ts:lines 36-39 and 77` -- exports from internal/format despite the marker
- `packages/core/src/safe-enum/valid-enum-structures/index.ts:line 13` -- marker after the header; core index.ts line 85 still exports its type
- `packages/temporal/README.md:lines 68-72` -- Advanced Usage documents the utils as exported

### EM-018 · scripts/build-index.ts only hoists inline 'export <declaration>'...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `scripts/build-index.ts:lines 105-131`, `scripts/build-index.ts:lines 143-153`, `scripts/build-index.ts:line 380`, `packages/geo/src/coordinates/latlon/decimal-degrees/parser.ts:line 180`, `scripts:directory listing` (5 refs)

scripts/build-index.ts only hoists inline 'export <declaration>' names (identifier-bound consts, functions, classes, enums, types, interfaces); export lists, default exports, export-star and destructured const exports are dropped without any warning, geo's parsers rely on this to keep the underscore test seams out of the barrel, an empty file glob exits 0 with only a red message, and the generator that defines every package's public surface has no tests.

**Why it matters:** A developer who writes export { foo } or export default expecting a public export will see it missing from the package root with no error.

**Evidence notes:**
- `scripts/build-index.ts:lines 105-131` -- getDeclarationNames handles only declaration forms and returns [] by default; destructured declarators skipped
- `scripts/build-index.ts:lines 143-153` -- codeFileExports reads node.declaration only, never node.specifiers
- `scripts/build-index.ts:line 380` -- No files found. Exiting. returns without setting a failing exit code
- `packages/geo/src/coordinates/latlon/decimal-degrees/parser.ts:line 180` -- export { identifyErrors as _identifyErrors, identifyPieces as _identifyPieces } kept out of the barrel by this behavior
- `scripts:directory listing` -- no test or spec files for build-index.ts, license.mjs or any other script

### EM-019 · scripts/validate-docs-index.js is not referenced by any package.json...

Confidence: CONFIRMED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `scripts/validate-docs-index.js:lines 1-14 and 35-48`, `apps/docs/.index.json:line 168`, `AGENTS.md:lines 45 and 77`, `package.json:lines 40-81`, `scripts/validate-docs-index.js:lines 1-14`, `package.json:scripts block lines 40-80`, `lefthook.yml:lines 1-12`, `.github/workflows/ci.yml:lines 41-43` (8 refs)

scripts/validate-docs-index.js is not referenced by any package.json script, workflow, hook or doc, and it would fail today: 37 entries in apps/docs/.index.json point at apps/docs/content/packages/... paths that do not exist (content now lives under apps/docs/content/docs/), so the index that AGENTS.md says to consult before adding or moving docs is stale and unvalidated.

**Why it matters:** Agents and contributors following AGENTS.md rely on an index that points at nonexistent files, and nothing alerts anyone to the drift.

**Evidence notes:**
- `scripts/validate-docs-index.js:lines 1-14 and 35-48` -- exits 2 when a doc listed in the index is missing on disk
- `apps/docs/.index.json:line 168` -- doc path apps/docs/content/packages/core/array/concat/index.mdx, directory apps/docs/content/packages does not exist
- `AGENTS.md:lines 45 and 77` -- instructs agents to check apps/docs/.index.json before creating or moving docs
- `package.json:lines 40-81` -- no script invokes validate-docs-index
- `scripts/validate-docs-index.js:lines 1-14` -- header documents exit codes 0/1/2 but nothing consumes them
- `package.json:scripts block lines 40-80` -- audit:docblocks, lint:fs, lint:deps, lint:rac, lint:package exist; no script references validate-docs-index (grep returns zero hits in package.json and every .github/workflows file)
- `lefthook.yml:lines 1-12` -- only format on pre-commit and audit:docblocks (with || true) on pre-push
- `.github/workflows/ci.yml:lines 41-43` -- CI runs pnpm run build only; no docs index validation step

### EM-020 · .secrets.baseline (detect-secrets 1.5.0, about 6,600 lines and 220...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `.secrets.baseline:lines 2 and 6629`, `.pre-commit-config.yaml:lines 3-10`, `lefthook.yml:lines 1-11`, `pnpm-workspace.yaml:lines 19-25` (4 refs)

.secrets.baseline (detect-secrets 1.5.0, about 6,600 lines and 220 KB, generated 2024-10-16) is stale: it holds 928 entries of which 926 are base64 high-entropy strings in pnpm-lock.yaml, its path keys use Windows backslashes and two of its three files no longer exist, and the pre-commit framework hook that consumes it is not installed by lefthook or any script, so it protects nothing unless a developer opts in.

**Why it matters:** If a developer does install pre-commit, every lockfile change will trip the stale baseline, and the real secret control in CI is TruffleHog verified-only.

**Evidence notes:**
- `.secrets.baseline:lines 2 and 6629` -- version 1.5.0 and generated_at 2024-10-16; file size about 220 KB (values not reproduced)
- `.pre-commit-config.yaml:lines 3-10` -- detect-secrets hook with --baseline .secrets.baseline, files regex includes yaml
- `lefthook.yml:lines 1-11` -- the auto-installed hook manager runs only check, format:deps and the docblock audit
- `pnpm-workspace.yaml:lines 19-25` -- allowBuilds lets the lefthook install script run, so lefthook is the hook manager that is wired up; nothing equivalent installs the pre-commit framework

### EM-021 · The Hypergiant copyright holder is hard-coded in two places that must...

Confidence: INFERRED
Category: business-scope
Severity: medium
First seen: 2026-12-03
Evidence: `scripts/license.js:lines 13-21 and 55-57`, `scripts/license.mjs:line 43`, `packages/geo/tsdown.config.ts:lines 14 and 34`, `catalog-info.yaml:line 26` (4 refs)

The Hypergiant copyright holder is hard-coded in two places that must change together: the header text in scripts/license.js and the detection regex /Copyright \d+ Hypergiant/ in scripts/license.mjs; changing only the header text would make the license task prepend a second header to every file, and the same text is stamped into every published dist file through tsdown banner getBanner().

**Why it matters:** A new owning organization cannot re-brand headers, repo URLs or catalog ownership without a coordinated change across scripts, every package.json and published artifacts.

**Evidence notes:**
- `scripts/license.js:lines 13-21 and 55-57` -- HEADER constant with Hypergiant Galactic Systems Inc. and getBanner export
- `scripts/license.mjs:line 43` -- skips files matching Copyright digits Hypergiant
- `packages/geo/tsdown.config.ts:lines 14 and 34` -- banner getBanner() applied to published output
- `catalog-info.yaml:line 26` -- owner group:default/hypergiant, while package catalogs use pathfinder

### EM-022 · Review and merge authority is vested in three personal accounts via a...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `.github/CODEOWNERS:line 7`, `CONTRIBUTING.md:lines 24-31`, `documentation/workflows.md:line 17`, `documentation/workflows.md:lines 12-17`, `builder-interview:2026-12-03 branch protection question` (5 refs)

Review and merge authority is vested in three personal accounts via a catch-all CODEOWNERS (@brandonjpierce @belsrc @devindavies) that does not match the five-person TSC list in CONTRIBUTING.md, and documentation/workflows.md links a CODEOWNERS.md file that does not exist; the builder interview states that required reviews and status checks are enforced on main, but whether code-owner review is required was not asked and is not visible in the repo.

**Why it matters:** If code-owner review is required, the incoming team cannot merge until CODEOWNERS is changed by an existing owner.

**Evidence notes:**
- `.github/CODEOWNERS:line 7` -- * @brandonjpierce @belsrc @devindavies
- `CONTRIBUTING.md:lines 24-31` -- TSC members are a different five-person list
- `documentation/workflows.md:line 17` -- links ../.github/CODEOWNERS.md
- `documentation/workflows.md:lines 12-17` -- claims quality gates, coverage thresholds and reviewer approval are required
- `builder-interview:2026-12-03 branch protection question` -- Answer was Fully enforced

### EM-023 · coverage-comment.yml runs the whole test suite twice (base and PR)...

Confidence: CONFLICTING
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `.github/workflows/coverage-comment.yml:lines 56-58 and 93-95`, `.github/scripts/generate-summary.mjs:lines 60-77`, `.github/scripts/post-coverage-comment.mjs:lines 61-66`, `tooling/vitest-config/no-dom.js:lines 20-27`, `documentation/workflows.md:line 14` (5 refs)

coverage-comment.yml runs the whole test suite twice (base and PR) with continue-on-error, and generate-summary.mjs turns any missing or unreadable per-package coverage-summary.json into 0 percent without reporting it, so a crashed or failing test run is shown as a coverage collapse or as no diff; coverage is report-only, with no thresholds configured anywhere although documentation/workflows.md lists coverage thresholds among quality gates.

**Why it matters:** Reviewers cannot trust the coverage comment as a signal of test health, and no automated coverage floor exists.

**Evidence notes:**
- `.github/workflows/coverage-comment.yml:lines 56-58 and 93-95` -- pnpm run test with continue-on-error true in both jobs
- `.github/scripts/generate-summary.mjs:lines 60-77` -- catch block falls back to emptyStats for any read or parse failure
- `.github/scripts/post-coverage-comment.mjs:lines 61-66` -- formatPct maps unknown or NaN to 0
- `tooling/vitest-config/no-dom.js:lines 20-27` -- coverage config sets provider and reporters but no thresholds
- `documentation/workflows.md:line 14` -- Testing coverage thresholds listed as a quality gate

### EM-024 · turbo.json declares no env, globalEnv, passThroughEnv,...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `turbo.json:lines 1-60`, `.github/workflows/ci.yml:lines 7-8 and 22-27`, `apps/next/next.config.ts:line 16`, `pnpm-workspace.yaml:line 18` (4 refs)

turbo.json declares no env, globalEnv, passThroughEnv, globalDependencies or inputs and no remote cache is configured (workflows set only TURBO_TELEMETRY_DISABLED); CI relies on actions/cache of the local .turbo directory keyed by commit SHA with a prefix fallback, so under Turbo 2 strict env mode env-driven behavior such as WEBPACK_ANALYZE would not reach cached tasks or their hashes, and each PR rebuilds all packages in ci, twice in coverage-comment, and again in visual-regression and memlab when their path filters match.

**Why it matters:** CI cost and cache correctness depend on file hashes alone, and the unexplained 16 GiB heap setting hints at memory-heavy builds that may not fit smaller dev machines.

**Evidence notes:**
- `turbo.json:lines 1-60` -- tasks list only dependsOn, outputs, cache and persistent; no env or inputs keys
- `.github/workflows/ci.yml:lines 7-8 and 22-27` -- only TURBO_TELEMETRY_DISABLED set; .turbo cached with key runner.os-turbo-sha and restore-keys prefix
- `apps/next/next.config.ts:line 16` -- WEBPACK_ANALYZE read from process.env
- `pnpm-workspace.yaml:line 18` -- nodeOptions --max-old-space-size=16384 applied to all pnpm-run node processes, reason not recorded

### EM-027 · npm publication of beta and experimental builds is gated only by...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: high
First seen: 2026-12-03
Evidence: `.github/workflows/release-beta.yml:lines 3-8 and 68-87`, `.github/workflows/publish-experimental.yml:lines 1-3, 28-35, 96-101`, `documentation/BETA_RELEASE.md:lines 25-29` (3 refs)

npm publication of beta and experimental builds is gated only by branch-name convention and prose: any push to a beta/** branch automatically builds and publishes to the shared @beta tag with NPM_TOKEN, and anyone who can dispatch the experimental workflow on an experimental/* branch publishes under a dist-tag taken from the branch name; neither workflow declares a GitHub environment or approval, concurrency is keyed per ref so two beta branches can publish in parallel despite 'only one beta branch at a time', and the slug regex has no denylist, so a branch such as experimental/latest or experimental/beta would pass validation and publish snapshots under the reserved latest or beta tag (inferred from reading, not executed).

**Why it matters:** A stray or malicious branch name could repoint an npm dist-tag that consumers install by default, and the 'TSC only' framing in the docs is not a control.

**Evidence notes:**
- `.github/workflows/release-beta.yml:lines 3-8 and 68-87` -- Trigger beta/**; concurrency per workflow and ref; writes npm token to .npmrc and runs changesets/action publish with --tag beta; no environment key
- `.github/workflows/publish-experimental.yml:lines 1-3, 28-35, 96-101` -- workflow_dispatch only; feature name regex ^[a-z][a-z0-9-]*$ only; pnpm changeset publish --tag with the extracted name
- `documentation/BETA_RELEASE.md:lines 25-29` -- 'TSC Runbook' and 'There should be only one beta branch active at a time' stated as a convention only

### EM-033 · The ADR records a company-level policy of avoiding ByteDance products...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `documentation/adrs/001-documentation-tool.md:lines 47 and 101`, `pnpm-lock.yaml:whole file (search for rspack, rsbuild, rspress, bytedance returned no match)` (2 refs)

The ADR records a company-level policy of avoiding ByteDance products ('our current avoidance of products from that company') as a hard disqualifier; the policy is written nowhere else, and nothing in lint:deps, syncpack or CI checks dependencies against it (the lockfile currently shows no rspack, rsbuild or rspress packages).

**Why it matters:** A new team can add a disallowed vendor dependency without any signal because the constraint lives only in an unrelated ADR and in someone's head.

**Evidence notes:**
- `documentation/adrs/001-documentation-tool.md:lines 47 and 101` -- RSPress disqualified: 'Maintained by Bytedance'; 'given our current avoidance of products from that company we can not move forward'
- `pnpm-lock.yaml:whole file (search for rspack, rsbuild, rspress, bytedance returned no match)` -- No matching packages present

### EM-036 · PR template and workflow requirements are enforced by nothing: no CI...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `.github/PULL_REQUEST_TEMPLATE.md:lines 4-12 and 25-28`, `documentation/workflows.md:lines 39-42`, `lefthook.yml:lines 1-11`, `.github/workflows/ci.yml:lines 42-57` (4 refs)

PR template and workflow requirements are enforced by nothing: no CI job, hook or bot checks for a changeset, a linked issue, a conventional-commit title, the ai or human label, visual regression tests or docs, lefthook has only pre-commit and pre-push hooks, and the changeset trigger is worded three ways (changes to src/* or output config in workflows.md, bug fixes and features in the PR template, any source change in AGENTS.md).

**Why it matters:** Missing changesets silently skip releases and breaking changes can ship without the migration note the template asks for, so reviewers are the only control.

**Evidence notes:**
- `.github/PULL_REQUEST_TEMPLATE.md:lines 4-12 and 25-28` -- Checklist items for issue link, conventional commit, tests, visual regression, docs, test instructions, changeset, ai or human label
- `documentation/workflows.md:lines 39-42` -- Changeset required for src/* or artifact config; conventional commits only for the final commit
- `lefthook.yml:lines 1-11` -- Only pre-commit (check and format:deps) and pre-push (audit:docblocks || true); no commit-msg hook
- `.github/workflows/ci.yml:lines 42-57` -- No changeset status, commit or PR-title lint, or label check

### EM-040 · Onboarding relies on unstated steps: getting-started only covers...

Confidence: CONFIRMED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `documentation/getting-started.md:lines 3-8`, `CONTRIBUTING.md:lines 214-217`, `.pre-commit-config.yaml:whole file`, `lefthook.yml:lines 1-29` (4 refs)

Onboarding relies on unstated steps: getting-started only covers Node, pnpm, install and 'pnpm test', (CONTRIBUTING.md now documents the Playwright chromium install) but visual regression baselines are produced in CI, a separate Python pre-commit config (detect-secrets and a Docker-based TruffleHog hook) exists alongside the actually installed lefthook hooks and is never mentioned, and the visual regression docs under apps/next are not linked from any root doc.

**Why it matters:** A newcomer cannot reproduce the CI visual and secret-scanning checks locally and may believe secrets are scanned pre-commit when that depends on an undocumented extra install.

**Evidence notes:**
- `documentation/getting-started.md:lines 3-8` -- Four setup steps ending with pnpm test
- `CONTRIBUTING.md:lines 214-217` -- documents pnpm exec playwright install chromium for local visual and MemLab runs
- `.pre-commit-config.yaml:whole file` -- detect-secrets, check-yaml and a docker run trufflehog local hook; not mentioned in CONTRIBUTING.md
- `lefthook.yml:lines 1-29` -- the hook runner that pnpm install actually sets up

### EM-041 · The contributor path for non-employees is three sentences and assumes...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `CONTRIBUTING.md:lines 12-21`, `.github/workflows/visual-regression-update.yml:lines 1-17`, `README.md:line 39`, `documentation/workflows.md:lines 29-33`, `catalog-info.yaml:lines 13-26` (5 refs)

The contributor path for non-employees is three sentences and assumes capabilities forks lack: the repo requires visual regression baseline updates (via a workflow_dispatch that commits to a branch in the upstream repo), changesets and AI-usage labels, while employee instructions depend on Hypergiant GitHub SSO and private chat, the README says the toolkit is 'only intended for usage within the Accelint family', and catalog-info.yaml names an internal Backstage group (group:default/hypergiant) with a techdocs-ref but no mkdocs.yml.

**Why it matters:** External PRs likely stall on steps only maintainers can do, and a handoff team may lack the internal SSO, chat and Backstage context these docs assume.

**Evidence notes:**
- `CONTRIBUTING.md:lines 12-21` -- Employee section: ssh key and Hypergiant GitHub SSO; outside contributors: fork, push, open PR
- `.github/workflows/visual-regression-update.yml:lines 1-17` -- Manual workflow to update baselines on feature branches and commit back to the same branch; cannot run on main
- `README.md:line 39` -- Standard Toolkit is currently only intended for usage within the Accelint family of systems
- `documentation/workflows.md:lines 29-33` -- Internal contributors use private communication tools
- `catalog-info.yaml:lines 13-26` -- techdocs-ref dir:. and owner group:default/hypergiant

### EM-042 · The only security contact is infosec@hypergiant.com under a...

Confidence: INFERRED
Category: business-scope
Severity: high
First seen: 2026-12-03
Evidence: `.github/SECURITY.md:lines 3-15`, `README.md:line 1`, `AGENTS.md:Approval and safety boundaries section` (3 refs)

The only security contact is infosec@hypergiant.com under a Hypergiant-wide boilerplate policy that promises a response within 24 hours and claims CVE Naming Authority status; nothing in the repo lets a reader verify the mailbox, the SLA or the CNA status, there is no supported-versions or disclosure-timeline section and no reference to GitHub private vulnerability reporting, while the README banner says 'Hypergiant an Accelint company' and packages are published under the @accelint scope.

**Why it matters:** If the corporate relationship or mail domain changes during the handoff, vulnerability reports for published npm packages could go to an unmonitored inbox.

**Evidence notes:**
- `.github/SECURITY.md:lines 3-15` -- Hypergiant policy text, CNA statement, report to infosec@hypergiant.com, response within 24 hours
- `README.md:line 1` -- Banner: Hypergiant an Accelint company
- `AGENTS.md:Approval and safety boundaries section` -- Directs vulnerability reports to .github/SECURITY.md and infosec@hypergiant.com

### EM-045 · The .agents guides are treated as authoritative but their provenance...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `documentation/prompts/react-tips-and-tricks.md:lines 1-29`, `.agents/react.md:lines 47-54`, `packages/design-toolkit/package.json:lines 458-461`, `.agents/outline.md:line 1`, `AGENTS.md:line 39` (5 refs)

The .agents guides are treated as authoritative but their provenance and audience are unstated: react.md is an LLM summary (GPT-5 Mini and Gemini 3 Flash) of twelve external blog posts with no human review recorded, blanket rules such as wrap passed functions in useCallback are asserted without regard to the React Compiler used in apps/docs and apps/next, ecosystem.md speaks to consumer apps ('when users ask for components by names from other UI frameworks') yet .agents is not in any package's published files so consumers never receive it, and root AGENTS.md requires reading the outline for any repo change while outline.md itself only triggers on the words Core, Design Toolkit, DTK or Standard Toolkit.

**Why it matters:** Two audiences and two trigger rules share one set of files, so assistants may over- or under-apply rules and nobody owns validating them against current code.

**Evidence notes:**
- `documentation/prompts/react-tips-and-tricks.md:lines 1-29` -- Prompt, models used, and the twelve article URLs that produced .agents/react.md
- `.agents/react.md:lines 47-54` -- Stable callbacks via useCallback and memoized dependencies as absolute rules
- `packages/design-toolkit/package.json:lines 458-461` -- files whitelist is dist and catalog-info.yaml only; .agents is not shipped
- `.agents/outline.md:line 1` -- Must read all pages only if a user mentions Core, Design Toolkit, DTK or Standard Toolkit
- `AGENTS.md:line 39` -- Read .agents/outline.md and every linked page before proceeding

### EM-048 · The shipped configOptions type omits only mergeOptions, while the...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `openspec/changes/table-option-passthrough/specs/table-option-passthrough/spec.md:lines 28-41`, `openspec/changes/table-option-passthrough/design.md:line 124`, `packages/design-toolkit/src/components/table/index.tsx:lines 431-452`, `packages/design-toolkit/src/components/table/types.ts:lines 306-321` (4 refs)

The shipped configOptions type omits only mergeOptions, while the change spec says atoms, key, state and owned-slice initialState must be rejected or stripped. At runtime only state, features, data, columns, enableSorting, manualSorting, manualPagination and five on*Change handlers are re-applied after the spread. The design itself records TanStack precedence as atoms > state > baseAtoms, so a consumer configOptions.atoms entry could bypass the Table's controlled slices (not verified), and initialState.sorting is not stripped (task 2.1 unchecked).

**Why it matters:** Consumers can probably seed or override Table-controlled state through configOptions in ways the owned-slice contract in table-state-management says are impossible.

**Evidence notes:**
- `openspec/changes/table-option-passthrough/specs/table-option-passthrough/spec.md:lines 28-41` -- Requirement: Table-owned options are not overridable; scenario: owned slice cannot be seeded through initialState
- `openspec/changes/table-option-passthrough/design.md:line 124` -- State precedence is atoms > state > baseAtoms; owned slices must be stripped from initialState
- `packages/design-toolkit/src/components/table/index.tsx:lines 431-452` -- configOptions spread then getRowId/features/data/columns/state/handlers; no atoms or initialState handling
- `packages/design-toolkit/src/components/table/types.ts:lines 306-321` -- JSDoc lists the re-applied options; atoms, key and initialState are not mentioned

### EM-055 · The OpenSpec CLI is not a declared dependency: it is absent from...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `.github/workflows/copilot-setup-steps.yml:lines 28-32`, `.github/agents/openspec.agent.md:line 15`, `.agents/skills/openspec-explore/SKILL.md:line 10`, `package.json:lines 8-28` (4 refs)

The OpenSpec CLI is not a declared dependency: it is absent from every package.json and from pnpm-lock.yaml, and everything assumes a global install. The Copilot setup workflow runs an unpinned npm install -g @fission-ai/openspec (npm, despite the repo's pnpm-only rule) and the Copilot agent file says the same, while the committed openspec-* skills were generated by CLI version 1.15.0. Any developer or CI runner can be on a different CLI version; a machine seen during this extraction had a newer major version installed (not recorded in the repo).

**Why it matters:** Skills, schema behavior and generated files can drift between machines and CI, and nothing in the repo says which CLI version is the supported one.

**Evidence notes:**
- `.github/workflows/copilot-setup-steps.yml:lines 28-32` -- npm install -g @fission-ai/openspec with no version, then openspec --version
- `.github/agents/openspec.agent.md:line 15` -- if openspec is unavailable, install with npm install -g @fission-ai/openspec
- `.agents/skills/openspec-explore/SKILL.md:line 10` -- generatedBy: 1.15.0
- `package.json:lines 8-28` -- devDependencies contain no openspec package

### EM-056 · Nobody is named as owner of the OpenSpec/QRSPI process. CODEOWNERS is...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `.github/CODEOWNERS:line 7`, `skills-lock.json:lines 70-87`, `AGENTS.md:section How to work, Before making changes (accelint-qrspi-propose bullet)` (3 refs)

Nobody is named as owner of the OpenSpec/QRSPI process. CODEOWNERS is a single catch-all for three users, AGENTS.md makes accelint-qrspi-propose mandatory for non-trivial changes, and the QRSPI wrapper skills (propose, apply, archive, archive-synthesis, onboard-openspec) come from the external repo gohypergiant/agent-skills, tracked only by content hashes in skills-lock.json. The generated openspec-* skills come from the CLI. Updating either layer, or knowing when archive synthesis last ran, has no stated owner.

**Why it matters:** A team without access to the external skills repo cannot follow the mandated workflow or update the skills, and the process has no accountable maintainer.

**Evidence notes:**
- `.github/CODEOWNERS:line 7` -- * catch-all owned by three users; no openspec path rule
- `skills-lock.json:lines 70-87` -- accelint-qrspi-apply, -archive and -propose sourced from gohypergiant/agent-skills with computedHash
- `AGENTS.md:section How to work, Before making changes (accelint-qrspi-propose bullet)` -- start non-trivial changes with accelint-qrspi-propose

### EM-057 · The per-artifact rules in config.yaml (proposal under 100 lines,...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `openspec/config.yaml:lines 316-362`, `openspec/changes/add-select-cascade/design.md:whole file, 905 lines`, `openspec/changes/beta-experimental-releases/proposal.md:whole file, 309 lines`, `openspec/changes/refactor-light-dark-css/design.md:lines 124-125` (4 refs)

The per-artifact rules in config.yaml (proposal under 100 lines, design under 250, a Test: line and a [PKG:name] tag on every task, an explicit 'No unresolved questions.' sentence) are enforced by nothing; no CI step validates OpenSpec artifacts. The older in-flight changes break them: add-select-cascade design.md is 905 lines and its proposal 278, beta-experimental-releases design.md is 387 and its proposal 309, neither tasks file uses [PKG:] tags, and refactor-light-dark-css design.md ends with an empty Open Questions heading.

**Why it matters:** The documented artifact quality bar is aspirational; reviewers must enforce it by hand.

**Evidence notes:**
- `openspec/config.yaml:lines 316-362` -- rules for proposal, design and tasks artifacts
- `openspec/changes/add-select-cascade/design.md:whole file, 905 lines` -- exceeds the 250-line design limit
- `openspec/changes/beta-experimental-releases/proposal.md:whole file, 309 lines` -- exceeds the 100-line proposal limit
- `openspec/changes/refactor-light-dark-css/design.md:lines 124-125` -- Open Questions heading with no content or No unresolved questions sentence

### EM-065 · smeegl needs the Rust spreet binary on PATH (or --spreet) but nothing...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: high
First seen: 2026-12-03
Evidence: `tooling/smeegl/README.md:section Prerequisites (lines 3-26)`, `tooling/smeegl/src/utils/generate-sprites.ts:lines 44-46`, `.github/workflows/ci.yml:lines 37-43`, `packages/ntds/package.json:lines 107-109`, `package.json:line 10` (5 refs)

smeegl needs the Rust spreet binary on PATH (or --spreet) but nothing pins or checks its version, declares it in a manifest, or installs it in CI. It is spawned as a shell string with the flags --minify-index-file --retina --recursive --unique, and the README only lists brew and cargo install. ci.yml runs pnpm run build, whose ntds build script runs smeegl for the masked spritesheet, and no workflow has a spreet install step. ntds also calls the smeegl bin without declaring it, relying on the root devDependency.

**Why it matters:** Combined with the exit-0 behaviour, CI can pass without ever regenerating the ntds masked atlas, so drift between icons/masked SVGs and the committed spritesheet is invisible and local failures look like success.

**Evidence notes:**
- `tooling/smeegl/README.md:section Prerequisites (lines 3-26)` -- spreet required; brew or cargo install; no version stated
- `tooling/smeegl/src/utils/generate-sprites.ts:lines 44-46` -- command string hard-codes spreet flags with no version check
- `.github/workflows/ci.yml:lines 37-43` -- pnpm install, pre-build, then pnpm run build; no step installs spreet
- `packages/ntds/package.json:lines 107-109` -- build runs build:icons:color and build:icons:masked via pnpm exec smeegl; smeegl is not in ntds dependencies
- `package.json:line 10` -- smeegl is a root devDependency, which is what ntds scripts resolve

### EM-068 · generateSprites builds one shell string from the --spreet value, the...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `tooling/smeegl/src/utils/generate-sprites.ts:lines 44-46`, `tooling/smeegl/src/main.ts:lines 174-178` (2 refs)

generateSprites builds one shell string from the --spreet value, the temp dir and the output path with no quoting or escaping and runs it with child_process.exec. Output paths containing spaces or shell metacharacters break or alter the command, and the CLI treats --spreet and --out as trusted input.

**Why it matters:** Fine for the committed npm scripts, but pointing smeegl at a path with a space (common in home directories) fails confusingly, and untrusted values would execute as shell text.

**Evidence notes:**
- `tooling/smeegl/src/utils/generate-sprites.ts:lines 44-46` -- template literal with cmd, tmp and output interpolated unquoted into exec
- `tooling/smeegl/src/main.ts:lines 174-178` -- --spreet accepts an arbitrary path string defaulting to spreet

### EM-071 · smeegl's manifest does not match what its code needs. It declares no...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `tooling/smeegl/package.json:lines 10-19`, `tooling/smeegl/src/utils/find-sprites.ts:lines 50-58`, `tooling/smeegl/src/utils/read-svg-files-from-input-directory.ts:line 28`, `tooling/smeegl/CHANGELOG.md:lines 3-7`, `tooling/constellation-tracker/package.json:lines 17 and 27-30` (5 refs)

smeegl's manifest does not match what its code needs. It declares no engines field although find-sprites uses fs.Dirent.parentPath and recursive readdirSync (roughly Node 20.12 and 18.20 or newer per Node docs) and the CHANGELOG says 'Supported Node range unchanged'. smeegl lists inquirer and typescript, and constellation-tracker lists typescript, as runtime dependencies although no source file imports them (constellation-tracker does declare engines node >=22).

**Why it matters:** Global installs pull TypeScript and inquirer needlessly, and users on older Node get a runtime TypeError instead of an install-time engines warning.

**Evidence notes:**
- `tooling/smeegl/package.json:lines 10-19` -- dependencies include inquirer and typescript; no engines key anywhere in the file
- `tooling/smeegl/src/utils/find-sprites.ts:lines 50-58` -- destructures parentPath from fs.Dirent
- `tooling/smeegl/src/utils/read-svg-files-from-input-directory.ts:line 28` -- readdirSync with recursive true
- `tooling/smeegl/CHANGELOG.md:lines 3-7` -- 0.3.6 says supported Node range unchanged
- `tooling/constellation-tracker/package.json:lines 17 and 27-30` -- typescript is a runtime dependency; engines node >=22 and pnpm >=10

### EM-074 · constellation-tracker builds dependsOn and the Dependencies text from...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: low
First seen: 2026-12-03
Evidence: `tooling/constellation-tracker/src/collect-dependencies.ts:lines 30-35`, `tooling/constellation-tracker/src/collect-dependencies.ts:lines 40-62`, `tooling/constellation-tracker/catalog-info.yaml:lines 5-12 and 31-33` (3 refs)

constellation-tracker builds dependsOn and the Dependencies text from dependencies, devDependencies and peerDependencies whose node_modules copy has a catalog-info.yaml, and records the version from that dependency's own catalog-info annotation rather than its package.json. devDependencies therefore appear as runtime dependsOn (its own catalog lists typescript-config and vitest-config), stale dependency catalogs propagate stale versions, and a dependency catalog without annotations package/version throws a TypeError that is rethrown as 'Failed to parse package.json'.

**Why it matters:** Constellation's dependency graph overstates coupling to dev tooling, can show wrong versions, and a malformed dependency catalog produces a misleading error.

**Evidence notes:**
- `tooling/constellation-tracker/src/collect-dependencies.ts:lines 30-35` -- merges dependencies, devDependencies, peerDependencies
- `tooling/constellation-tracker/src/collect-dependencies.ts:lines 40-62` -- reads package/version from the dependency catalog; catch rethrows with a package.json message
- `tooling/constellation-tracker/catalog-info.yaml:lines 5-12 and 31-33` -- dev-only tooling packages listed as dependsOn

### EM-075 · The tracker bakes in Backstage and hosting conventions with no...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `tooling/constellation-tracker/src/utils/generate-catalog-info.ts:lines 18-23, 35 and 66`, `tooling/constellation-tracker/src/utils/catalog-info-template.ts:lines 29 and 41`, `tooling/constellation-tracker/src/get-catalog-info.ts:lines 29-32`, `tooling/constellation-tracker/src/validate-package.ts:lines 49-52`, `tooling/constellation-tracker/README.md:line 89` (5 refs)

The tracker bakes in Backstage and hosting conventions with no validation. It hard-codes apiVersion backstage.io/v1alpha1, the group: and component: prefixes, techdocs-ref dir:. and the main branch in generated URLs; picks GitHub vs GitLab by substring match on repository.url (GitLab URLs omit the branch ref); derives the project slug from new URL(repository.url).pathname (a git+ssh or .git-suffixed URL throws or yields a wrong slug); and takes owner verbatim from package.json (every owner field in packages and tooling, 29 of them, is default/pathfinder while the root catalog uses default/hypergiant). An existing catalog-info.yaml is parsed and trusted with no schema check, the spec type union contains the typo 'serivce', and nothing in the repo documents how Constellation ingests these files or what happens if its schema changes.

**Why it matters:** Moving the repo, renaming the team or using another git URL form silently breaks catalog links or crashes the version step, and Constellation's own behaviour is an external unknown.

**Evidence notes:**
- `tooling/constellation-tracker/src/utils/generate-catalog-info.ts:lines 18-23, 35 and 66` -- URL parsing, substring host detection, main branch, group: owner prefix
- `tooling/constellation-tracker/src/utils/catalog-info-template.ts:lines 29 and 41` -- serivce typo in the type union; apiVersion literal v1alpha1
- `tooling/constellation-tracker/src/get-catalog-info.ts:lines 29-32` -- parse() result returned without validation
- `tooling/constellation-tracker/src/validate-package.ts:lines 49-52` -- owner only checked for presence
- `tooling/constellation-tracker/README.md:line 89` -- owner format described as default/team-name; ingestion not described anywhere

### EM-077 · The BroadcastChannel mock cannot deliver to handlers assigned through...

Confidence: CONFLICTING
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `tooling/vitest-config/mocks/broadcast-channel.ts:lines 31, 36 and 74-89`, `tooling/vitest-config/mocks/broadcast-channel.ts:lines 52-56`, `apps/docs/content/docs/tooling/vitest-config/mocks/broadcast-channel.mdx:lines 199-206`, `packages/bus/src/broadcast/index.ts:lines 104-106`, `packages/bus/src/broadcast/index.test.ts:lines 62 and 298`, `tooling/vitest-config/mocks/broadcast-channel.ts:lines 31-37 and 74-88`, `tooling/vitest-config/mocks/broadcast-channel.ts:lines 44-70`, `packages/bus/src/broadcast/index.ts:line 105`, `packages/bus/src/broadcast/index.test.ts:lines 372-388 and 435-465`, `packages/bus/src/broadcast/index.test.ts:lines 230-243` (10 refs)

The BroadcastChannel mock cannot deliver to handlers assigned through the onmessage property after construction, and only the most recently constructed channel per name receives messages. The constructor copies this.onmessage (a vi.fn default) into a module-level Map keyed by channel name, so a later receiver.onmessage = handler never reaches postMessage's fan-out, and constructing a second channel with the same name overwrites the first. The docs' 'calls onmessage when message received' example assigns onmessage after construction and would see no messages, and the addEventListener examples only work because the receiver is constructed last. packages/bus assigns channel.onmessage after construction and its tests call bus.channel.onmessage(event) directly and assert postMessage calls, so delivery between two Broadcast buses is never exercised.

**Why it matters:** Tests that look like they prove multi-tab messaging can pass or fail for mock-specific reasons, so bus cross-tab behaviour is effectively untested.

**Evidence notes:**
- `tooling/vitest-config/mocks/broadcast-channel.ts:lines 31, 36 and 74-89` -- channels Map keyed by name; onmessage snapshot copied into the registry entry in the constructor
- `tooling/vitest-config/mocks/broadcast-channel.ts:lines 52-56` -- postMessage calls the registry copy of onmessage, not the instance property
- `apps/docs/content/docs/tooling/vitest-config/mocks/broadcast-channel.mdx:lines 199-206` -- documented example sets receiver.onmessage after construction and expects messages
- `packages/bus/src/broadcast/index.ts:lines 104-106` -- assigns channel.onmessage and onmessageerror after construction
- `packages/bus/src/broadcast/index.test.ts:lines 62 and 298` -- invokes onmessage by hand and asserts the postMessage mock was called
- `tooling/vitest-config/mocks/broadcast-channel.ts:lines 31-37 and 74-88` -- channels Map keyed by name; onmessage = vi.fn() copied into the registry object at construction; later reassignment on the instance is not seen
- `tooling/vitest-config/mocks/broadcast-channel.ts:lines 44-70` -- postMessage builds a MessageEvent synchronously and loops over every same-named channel including the sender; no clone
- `packages/bus/src/broadcast/index.ts:line 105` -- bus assigns this.channel.onmessage on the instance after construction
- `packages/bus/src/broadcast/index.test.ts:lines 372-388 and 435-465` -- echo, stop and ping handling driven by calling bus.handleListeners directly
- `packages/bus/src/broadcast/index.test.ts:lines 230-243` -- target all asserts exactly one local call

### EM-078 · Beyond the onmessage gap, the BroadcastChannel mock differs from the...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `tooling/vitest-config/mocks/broadcast-channel.ts:lines 36-42 and 44-71`, `tooling/vitest-config/mocks/broadcast-channel.ts:lines 92-95`, `packages/bus/src/broadcast/index.ts:lines 393-399 and 419-421` (3 refs)

Beyond the onmessage gap, the BroadcastChannel mock differs from the browser in ways tests cannot see. Delivery is synchronous (real delivery is an asynchronous task per receiver). The posting instance can receive its own message when it is the last-constructed channel (real BroadcastChannel never delivers to the sending object). Data is passed by reference with no structured clone, so DataCloneError and mutation isolation are not modelled. close() and removeEventListener() are bare vi.fn no-ops, so closed or removed listeners still receive messages and postMessage after close does not throw InvalidStateError. dispatchEvent is a no-op and onmessageerror is never triggered. resetMockBroadcastChannel deletes globalThis.BroadcastChannel instead of restoring Node's native one.

**Why it matters:** Bus destroy, ping and echo handshakes depend on real close and no-self-delivery semantics that the mock hides, so those paths are only verified against the mock.

**Evidence notes:**
- `tooling/vitest-config/mocks/broadcast-channel.ts:lines 36-42 and 44-71` -- no-op vi.fn close, removeEventListener, dispatchEvent; postMessage dispatches synchronously with the original data object
- `tooling/vitest-config/mocks/broadcast-channel.ts:lines 92-95` -- reset clears the registry and deletes the global
- `packages/bus/src/broadcast/index.ts:lines 393-399 and 419-421` -- bus relies on not receiving its own posts (posts only when target is not self, then runs local listeners) and on close() ending delivery

### EM-080 · Shared coverage settings are looser than they look. The istanbul...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `tooling/vitest-config/no-dom.js:lines 19-31`, `tooling/smeegl/coverage/coverage-summary.json:keys of the summary`, `.github/workflows/coverage-comment.yml:lines 25 and 56`, `pnpm-workspace.yaml:lines 8-11`, `tooling/vitest-config/package.json:lines 7-12` (5 refs)

Shared coverage settings are looser than they look. The istanbul provider is always on (enabled true), there is no coverage.include so Vitest 4 reports only files loaded by tests (untested modules are invisible), no thresholds exist anywhere in the repo (only apps/next customises coverage), and passWithNoTests sits inside the coverage block where it has no effect (the test-level duplicate is the working one). The istanbul provider package resolves in this workspace because pnpm-workspace.yaml publicHoistPattern hoists it, while vitest-config merely lists it as a dependency and nothing documents the hoist for external pnpm consumers.

**Why it matters:** Coverage percentages posted on PRs overstate real coverage and cannot gate anything, and external projects may hit a coverage-provider load failure.

**Evidence notes:**
- `tooling/vitest-config/no-dom.js:lines 19-31` -- coverage block with provider istanbul, enabled true, passWithNoTests nested inside; no include or thresholds
- `tooling/smeegl/coverage/coverage-summary.json:keys of the summary` -- only one of the package's source files appears, showing untested files are not counted
- `.github/workflows/coverage-comment.yml:lines 25 and 56` -- PR comment is built from coverage-summary.json only; advisory, no gate
- `pnpm-workspace.yaml:lines 8-11` -- publicHoistPattern hoists @vitest/coverage-istanbul
- `tooling/vitest-config/package.json:lines 7-12` -- coverage-istanbul is a plain dependency

### EM-081 · Packages depend on unstated tsconfig preset assumptions. Every preset...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `tooling/typescript-config/tsc/dom/library.json:lines 6-21`, `tooling/typescript-config/bundler/dom.json:lines 6-17`, `tooling/typescript-config/package.json:lines 17-26`, `tooling/typescript-config/README.md:lines 167-170`, `packages/bus/tsconfig.json:lines 3 and 11-14`, `tooling/smeegl/tsconfig.json:line 3` (6 refs)

Packages depend on unstated tsconfig preset assumptions. Every preset resolves modules with bundler semantics (moduleResolution bundler for tsc, module preserve for bundler) with no NodeNext option; noUncheckedIndexedAccess, verbatimModuleSyntax, isolatedModules and skipLibCheck are forced on; none sets jsx, so each React package sets it and most override lib to ESNext plus DOM; tsc presets use lib es2023 with target es2022 while the bundler presets use lib es2022. Only three of 18 export entries are consumed in-repo (tsc/dom/library by about two dozen packages and apps/next, tsc/no-dom/library by smeegl and constellation-tracker, tsc/no-dom/app by scripts), so every bundler/* and library-monorepo preset is unexercised. The README says library-monorepo gives composite support, but bundler/*/library-monorepo are aliases of bundler/dom.json and bundler/no-dom.json, which have noEmit true and no composite.

**Why it matters:** Changing a preset option affects every package at once, code that type-checks under one preset can fail under another, and the unused presets may be broken for external consumers.

**Evidence notes:**
- `tooling/typescript-config/tsc/dom/library.json:lines 6-21` -- target es2022, module esnext, moduleResolution bundler, lib es2023 plus dom; no jsx
- `tooling/typescript-config/bundler/dom.json:lines 6-17` -- module preserve, noEmit true, lib es2022 plus dom
- `tooling/typescript-config/package.json:lines 17-26` -- bundler app, library and library-monorepo subpaths all map to the same two files
- `tooling/typescript-config/README.md:lines 167-170` -- Library-Monorepo configurations claim composite project support
- `packages/bus/tsconfig.json:lines 3 and 11-14` -- extends tsc/dom/library and overrides jsx and lib
- `tooling/smeegl/tsconfig.json:line 3` -- Node CLI uses tsc/no-dom/library, relying on tsdown rather than tsc for the emitted module format

### EM-083 · biome-config declares no dependency or peerDependency on...

Confidence: CONFLICTING
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `tooling/biome-config/package.json:lines 7-12`, `tooling/biome-config/linter.json:line 2`, `tooling/biome-config/README.md:lines 33 and 48`, `apps/docs/content/docs/tooling/eslint-config/index.mdx:line 47`, `tooling/biome-config/CHANGELOG.md:lines 3-7` (5 refs)

biome-config declares no dependency or peerDependency on @biomejs/biome and its JSON files pin the schema to 2.5.13 while its README examples still say 2.3.8. Its exports expose only ./analyzer, ./formatter and ./linter, yet the eslint-config docs page tells users to extend '@accelint/biome-config' (no root export exists). Rule names and options only parse on compatible Biome 2.x minors and nothing states the supported range.

**Why it matters:** A consumer on a different Biome minor can get unknown-rule or schema errors, and the documented extends path fails to resolve.

**Evidence notes:**
- `tooling/biome-config/package.json:lines 7-12` -- empty devDependencies and three subpath exports; no peerDependencies
- `tooling/biome-config/linter.json:line 2` -- schema pinned to 2.5.13
- `tooling/biome-config/README.md:lines 33 and 48` -- examples use the 2.3.8 schema
- `apps/docs/content/docs/tooling/eslint-config/index.mdx:line 47` -- extends [@accelint/biome-config] with no subpath
- `tooling/biome-config/CHANGELOG.md:lines 3-7` -- 1.1.1 rebuilt with Biome 2.5, no functional changes

### EM-084 · The split between Prettier (CSS only) and Biome (everything else) is...

Confidence: CONFLICTING
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `tooling/prettier-config/prettier.config.js:lines 18-28`, `packages/design-toolkit/biome.json:lines 23-27`, `packages/design-toolkit/package.json:line 521`, `biome.json:lines 9-19`, `apps/docs/content/docs/tooling/eslint-config/index.mdx:line 59`, `apps/docs/content/docs/tooling/prettier-config/index.mdx:line 7` (6 refs)

The split between Prettier (CSS only) and Biome (everything else) is enforced only by package-level wiring, not by the shared configs. Prettier runs with requirePragma true, so it formats nothing except *.css unless a file carries a pragma; the two CSS-owning packages glob ./src/**/*.css in their prettier scripts and each turn Biome's CSS formatter off in their own biome.json; the root biome.json includes omit css and the shared biome-config does not disable CSS. A third package with CSS would have to copy this. Docs also disagree on prettier-config's status.

**Why it matters:** A new CSS-bearing package can end up with Biome and Prettier fighting over the same files, and readers may wrongly think prettier-config is going away while CSS formatting depends on it.

**Evidence notes:**
- `tooling/prettier-config/prettier.config.js:lines 18-28` -- tailwind plugin, requirePragma true, css overrides set requirePragma false
- `packages/design-toolkit/biome.json:lines 23-27` -- css formatter enabled false (design-foundation has the same block)
- `packages/design-toolkit/package.json:line 521` -- prettier --write limited to ./src/**/*.css
- `biome.json:lines 9-19` -- includes list js, mjs, ts, tsx, json only
- `apps/docs/content/docs/tooling/eslint-config/index.mdx:line 59` -- says prettier-config is also deprecated in favor of Biome
- `apps/docs/content/docs/tooling/prettier-config/index.mdx:line 7` -- frontmatter deprecated false

### EM-085 · All eight tooling packages are public npm packages (private false,...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `tooling/biome-config/package.json:lines 4, 28 and 30`, `ARCHITECTURE.md:line 132`, `tooling/biome-config/CHANGELOG.md:lines 9-13`, `tooling/prettier-config/CHANGELOG.md:lines 7-14`, `.changeset/config.json:lines 5-10` (5 refs)

All eight tooling packages are public npm packages (private false, publishConfig access public) on 0.x or low 1.x versions, whereas ARCHITECTURE.md calls them internal-facing. External consumers are not identified anywhere in the repo and there is no stated semver policy for what counts as breaking in a config package (adding a lint rule shipped as biome-config minor 1.1.0; tsconfig or vitest default changes ship as patches). Changesets are not linked or fixed, and a shared changeset's text is copied into unrelated changelogs: prettier-config 0.2.0 carries the design-toolkit v8 breaking-change notes verbatim, and 'no functional changes' rebuild notes were published as patches for biome-config 1.1.1 and smeegl 0.3.6.

**Why it matters:** Downstream Accelint repos on caret ranges can receive a stricter lint, TypeScript or test baseline in a patch release, and changelogs are not a reliable signal of whether the config changed.

**Evidence notes:**
- `tooling/biome-config/package.json:lines 4, 28 and 30` -- version 1.1.1, private false, publishConfig access public
- `ARCHITECTURE.md:line 132` -- describes tooling as internal-facing packages
- `tooling/biome-config/CHANGELOG.md:lines 9-13` -- 1.1.0 minor adds a lint rule
- `tooling/prettier-config/CHANGELOG.md:lines 7-14` -- 0.2.0 entry is the design-toolkit v8 migration notice with Badge and Popover breaking changes
- `.changeset/config.json:lines 5-10` -- fixed, linked and ignore are empty; updateInternalDependencies patch

### EM-098 · Environment and org identity are hard-coded: baseUrl switches only on...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `apps/docs/src/lib/shared.ts:lines 5-8`, `apps/docs/public/robots.txt:lines 4-6`, `apps/docs/src/app/docs/layout.tsx:lines 20 and 25` (3 refs)

Environment and org identity are hard-coded: baseUrl switches only on NODE_ENV === 'development', so any preview or staging deploy advertises the production hostname; robots.txt, the GitHub org/repo/branch and the Neo Toolkit and Agent Skills tab URLs are literals, and those two sites live outside this repo.

**Why it matters:** Staging, forks or a domain/org rename silently emit wrong canonical URLs and dead tabs.

**Evidence notes:**
- `apps/docs/src/lib/shared.ts:lines 5-8` -- development => http://localhost:3000, anything else => https://standard-toolkit.accelint.io
- `apps/docs/public/robots.txt:lines 4-6` -- Host and Sitemap hard-coded to standard-toolkit.accelint.io
- `apps/docs/src/app/docs/layout.tsx:lines 20 and 25` -- https://neo-toolkit.accelint.io and https://agent-skills.accelint.io

### EM-099 · proxy.ts silently serves markdown to agents: it rewrites...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `apps/docs/proxy.ts:lines 5-28`, `apps/docs/src/app/llms.mdx/docs/[[...slug]]/route.ts:line 11`, `apps/docs/src/app/docs/[[...slug]]/page.tsx:lines 24 and 33-35`, `ARCHITECTURE.md:line 126` (4 refs)

proxy.ts silently serves markdown to agents: it rewrites /docs/<path>.md and, when the Accept header prefers markdown, /docs/<path> to /llms.mdx/docs/<path>/content.md. It has no matcher so it runs on every request including static assets, has no tests, and the repo never records which agents or tools depend on it; the Copy Markdown button bypasses it by linking /llms.mdx directly. The llms.mdx route assumes the last slug segment is content.md and drops it.

**Why it matters:** Any change to routes, the Next major version or the hosting layer can break agent access with no failing test, and nobody can tell who would notice.

**Evidence notes:**
- `apps/docs/proxy.ts:lines 5-28` -- two rewritePath rules plus isMarkdownPreferred branch; no exported config.matcher
- `apps/docs/src/app/llms.mdx/docs/[[...slug]]/route.ts:line 11` -- source.getPage(slug?.slice(0, -1)) assumes a trailing content.md segment
- `apps/docs/src/app/docs/[[...slug]]/page.tsx:lines 24 and 33-35` -- markdownUrl built from getPageMarkdownUrl, a direct /llms.mdx URL that does not go through the proxy
- `ARCHITECTURE.md:line 126` -- only mention: proxy.ts serves markdown variants of pages for agents

### EM-103 · Two parallel documentation trees describe the same components with no...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/viewport/viewport.docs.mdx:file exists`, `apps/docs/content/docs/toolkits/map-toolkit/viewport.mdx:file exists`, `documentation/adrs/001-documentation-tool.md:line 24`, `apps/docs/README.md:lines 1-14` (4 refs)

Two parallel documentation trees describe the same components with no sync mechanism: 87 *.docs.mdx files in design-toolkit (69) and map-toolkit (18) source for Storybook, and the apps/docs pages for the same components. The ADR's own goal warns that two sources of truth go stale, and apps/docs has no AGENTS.md or ARCHITECTURE.md of its own (its README is the untouched Create Fumadocs template, still titled docs-2 and telling readers to use npm or yarn).

**Why it matters:** Fixes made in one tree will not reach the other, and nothing tells an engineer in apps/docs which tree is authoritative.

**Evidence notes:**
- `packages/map-toolkit/src/viewport/viewport.docs.mdx:file exists` -- Storybook doc for viewport
- `apps/docs/content/docs/toolkits/map-toolkit/viewport.mdx:file exists` -- separate docs-site page for the same API
- `documentation/adrs/001-documentation-tool.md:line 24` -- maintaining two sources of truth will make content go out of date quickly
- `apps/docs/README.md:lines 1-14` -- docs-2 title, npm/pnpm/yarn dev instructions, template text only

### EM-104 · The docs build depends on outbound network access to Google Fonts:...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: low
First seen: 2026-12-03
Evidence: `apps/docs/src/app/layout.tsx:lines 3-7`, `.github/workflows/ci.yml:line 43`, `turbo.json:lines 14-16` (3 refs)

The docs build depends on outbound network access to Google Fonts: layout.tsx loads Inter through next/font/google, which downloads the font at build time, and turbo runs the Next build for @apps/docs inside the repo-wide pnpm run build.

**Why it matters:** A build in a network-restricted or air-gapped environment fails for an unstated reason, and the whole repo build fails with it.

**Evidence notes:**
- `apps/docs/src/app/layout.tsx:lines 3-7` -- import { Inter } from 'next/font/google'; const inter = Inter({ subsets: ['latin'] })
- `.github/workflows/ci.yml:line 43` -- pnpm run build, which includes @apps/docs via apps/* in the workspace
- `turbo.json:lines 14-16` -- build outputs include .next/**

### EM-106 · The Playwright integration suite (map.integration.ts,...

Confidence: INFERRED
Category: team-process
Severity: high
First seen: 2026-12-03
Evidence: `apps/next/package.json:lines 94-96`, `.github/workflows/ci.yml:lines 56-57`, `apps/next/playwright.config.ts:lines 30 and 69-72`, `.github/workflows/memlab.yml:line 79` (4 refs)

The Playwright integration suite (map.integration.ts, symbol-layer.integration.ts) is not run by any GitHub workflow. CI only runs turbo 'test' (apps/next maps that to vitest --project=unit), the Vitest visual project and MemLab, so BaseMap/deck.gl/SymbolLayer integration coverage is local-only even though playwright.config.ts has CI-specific branches.

**Why it matters:** Map regressions (viewport events, pan/zoom, symbol picking) merge with no automated integration signal and the CI branches in the Playwright config are unproven.

**Evidence notes:**
- `apps/next/package.json:lines 94-96` -- test is vitest --project=unit; test:integration is playwright test; no workflow invokes test:integration
- `.github/workflows/ci.yml:lines 56-57` -- Test Packages step runs only pnpm run test
- `apps/next/playwright.config.ts:lines 30 and 69-72` -- retries and webServer command/timeout branch on process.env.CI although no CI job uses this config
- `.github/workflows/memlab.yml:line 79` -- the only other playwright invocation in CI is pnpm memlab:ci with a separate config

### EM-107 · Docs disagree on running visual tests locally: the app README says...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `apps/next/README.md:line 87`, `apps/next/src/visual-regression/README.md:lines 5 and 50-57`, `apps/next/.gitignore:lines 28-30`, `apps/next/node_modules/@vitest/browser/dist/index.js:lines 2092 and 2271-2274`, `node_modules/.pnpm/vitest@4.0.16_@types+node@24.19.0_@vitest+browser-playwright@4.0.16_happy-dom@20.0.11_j_8f629b38793e3195b4d58844886cddd8/node_modules/vitest/dist/chunks/coverage.BuJUwVtg.js:line 2629` (5 refs)

Docs disagree on running visual tests locally: the app README says they run in CI only, while the VRT README tells contributors to run pnpm visual before pushing. On macOS/Windows a local run does not compare against the committed Linux baselines; Vitest creates new gitignored -darwin/-win32 references (updateSnapshot is 'new' outside CI, 'none' in CI) and passes, so a green local run proves nothing.

**Why it matters:** Contributors on a Mac can believe a visual change is verified when only CI (or the manual update workflow) ever exercises the real baselines.

**Evidence notes:**
- `apps/next/README.md:line 87` -- captured on Linux in CI for consistency, so these tests run in CI only
- `apps/next/src/visual-regression/README.md:lines 5 and 50-57` -- Tests run in CI only, yet 'Run visual tests locally to verify changes before pushing' and 'Local baselines may differ'
- `apps/next/.gitignore:lines 28-30` -- chromium-darwin and chromium-win32 screenshots are ignored
- `apps/next/node_modules/@vitest/browser/dist/index.js:lines 2092 and 2271-2274` -- reference path is name-browser-platform.png; missing reference is created unless updateSnapshot is none
- `node_modules/.pnpm/vitest@4.0.16_@types+node@24.19.0_@vitest+browser-playwright@4.0.16_happy-dom@20.0.11_j_8f629b38793e3195b4d58844886cddd8/node_modules/vitest/dist/chunks/coverage.BuJUwVtg.js:line 2629` -- updateSnapshot is none when CI else new

### EM-108 · The 2,789 committed Linux baselines are only valid for the Chromium...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: high
First seen: 2026-12-03
Evidence: `.github/workflows/visual-regression.yml:lines 38 and 69`, `.github/workflows/visual-regression-update.yml:lines 37 and 77`, `apps/next/package.json:lines 58 and 68-69` (3 refs)

The 2,789 committed Linux baselines are only valid for the Chromium build that the lockfile's @playwright/test (^1.61.1) installs, on the floating ubuntu-latest runner. Workflows run 'pnpm exec playwright install chromium' with no --with-deps, no browser/version pin and no container image, so a Playwright bump or runner-image change can shift anti-aliasing or fonts across many baselines at once.

**Why it matters:** A routine dependency or runner update can invalidate the whole baseline set, and the only sanctioned regeneration path is the manual dispatch workflow.

**Evidence notes:**
- `.github/workflows/visual-regression.yml:lines 38 and 69` -- runs-on ubuntu-latest; playwright install chromium from apps/next with no pin
- `.github/workflows/visual-regression-update.yml:lines 37 and 77` -- same floating runner and unpinned chromium install for regenerating baselines
- `apps/next/package.json:lines 58 and 68-69` -- @playwright/test ^1.61.1, @vitest/browser ^4.0.16 are caret ranges; git history shows PR #1041 'update playwright to fix ci issue' regenerated snapshots in the same change

### EM-109 · Screenshot matching is configured with pixelmatch and only alpha 0.5,...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `apps/next/vitest.config.js:lines 76-83`, `apps/next/node_modules/@vitest/browser/dist/index.js:lines 2022-2024 and 2055-2059` (2 refs)

Screenshot matching is configured with pixelmatch and only alpha 0.5, so Vitest defaults apply: per-pixel colour threshold 0.1 and zero mismatched pixels allowed. The visual project has no retry or quarantine, so a single drifting pixel fails a test and only a baseline update clears it.

**Why it matters:** Flakiness from sub-pixel rendering will present as hard failures rather than tolerated noise, pushing teams toward blanket baseline regeneration.

**Evidence notes:**
- `apps/next/vitest.config.js:lines 76-83` -- toMatchScreenshot sets comparatorName pixelmatch and comparatorOptions alpha 0.5 only
- `apps/next/node_modules/@vitest/browser/dist/index.js:lines 2022-2024 and 2055-2059` -- defaults allowedMismatchedPixelRatio undefined, allowedMismatchedPixels undefined, threshold .1; unset tolerance resolves to 0 allowed pixels

### EM-111 · Interactive-state baselines are partly synthesized, not real...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `apps/next/src/visual-regression/vitest/test-builder/interactive.tsx:lines 62-71`, `apps/next/src/visual-regression/vitest/test-builder/interactive.tsx:lines 87-94`, `apps/next/src/features/slider/slider.visual.tsx:lines 281-285` (3 refs)

Interactive-state baselines are partly synthesized, not real interactions: 'pressed' is produced by setting data-pressed directly, hover silently falls back to setting data-hovered when userEvent.hover fails within 3s, and the slider tooltip test skips the hover entirely if its CSS-module class selector [class*=thumb] finds nothing. Baselines therefore prove the CSS variants, not that react-aria press/hover handling works.

**Why it matters:** A broken real press/hover path (an accessibility-adjacent interaction) can ship with every visual test green.

**Evidence notes:**
- `apps/next/src/visual-regression/vitest/test-builder/interactive.tsx:lines 62-71` -- hover try/catch with data-hovered fallback and no failure signal
- `apps/next/src/visual-regression/vitest/test-builder/interactive.tsx:lines 87-94` -- pressed sets data-pressed because browser mode has no mouseDown and usePress ignores untrusted events
- `apps/next/src/features/slider/slider.visual.tsx:lines 281-285` -- if (thumb) guard around hover; missing thumb still screenshots

### EM-112 · Selector fallback behaviour contradicts its documentation. The VRT...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `apps/next/src/visual-regression/README.md:line 125`, `apps/next/src/visual-regression/lib/selectors.ts:lines 22-38`, `apps/next/src/visual-regression/vitest/test-builder/static.tsx:lines 120-126`, `apps/next/src/visual-regression/vitest/test-builder/interactive.tsx:lines 195-206 and 279` (4 refs)

Selector fallback behaviour contradicts its documentation. The VRT README says unsupported scenario selectors fall back to the full container with a warning; getTargetFromSelector returns null, createVisualTestScenarios passes that null straight to expect.element (likely an error, not a fallback), while the interactive builder does fall back (to the wrapper, and after a 40x50ms portal poll it warns and screenshots the wrapper), baking the wrong element into a baseline.

**Why it matters:** Authors following the README get a different outcome in each builder, and a missing portal element produces a plausible-looking but wrong baseline instead of a failure.

**Evidence notes:**
- `apps/next/src/visual-regression/README.md:line 125` -- Other formats fall back to full container with a warning
- `apps/next/src/visual-regression/lib/selectors.ts:lines 22-38` -- only [role] and [data-testid] supported; otherwise warns and returns null
- `apps/next/src/visual-regression/vitest/test-builder/static.tsx:lines 120-126` -- target from getTargetFromSelector used with no null fallback
- `apps/next/src/visual-regression/vitest/test-builder/interactive.tsx:lines 195-206 and 279` -- logger.warn then return wrapper; screenshotSelector uses ?? wrapperLocator

### EM-113 · menu.visual.tsx globally monkey-patches HTMLElement.prototype.focus...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `apps/next/src/features/menu/menu.visual.tsx:lines 38-58` (1 ref)

menu.visual.tsx globally monkey-patches HTMLElement.prototype.focus (never restored) so React Aria's FocusScope cannot focus role=menuitem elements unless focusVisible is passed, and forces pointer interaction modality. Menu baselines therefore deliberately hide the first-item focus-visible styling that a real keyboard-opened menu shows.

**Why it matters:** Focus-visible regressions on menu items (a keyboard accessibility affordance) cannot be caught by these screenshots.

**Evidence notes:**
- `apps/next/src/features/menu/menu.visual.tsx:lines 38-58` -- setInteractionModality('pointer') and replacement of HTMLElement.prototype.focus skipping menuitems

### EM-114 · createVisualTests forces its container to 100vw x 100vh, so all 11...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `apps/next/src/visual-regression/vitest/test-builder/static.tsx:lines 61-65`, `apps/next/src/features/avatar/__screenshots__/avatar.visual.tsx/avatar-variants-dark-chromium-linux.png:image dimensions` (2 refs)

createVisualTests forces its container to 100vw x 100vh, so all 11 'variants' baselines are exactly 1280x720 images. Variants that render below 720px height are silently outside the screenshot.

**Why it matters:** Adding variants to a Variants component can leave the new rows uncovered while tests stay green.

**Evidence notes:**
- `apps/next/src/visual-regression/vitest/test-builder/static.tsx:lines 61-65` -- container.style.width 100vw and height 100vh before toMatchScreenshot
- `apps/next/src/features/avatar/__screenshots__/avatar.visual.tsx/avatar-variants-dark-chromium-linux.png:image dimensions` -- 1280x720; badge, breadcrumbs and action-bar baselines are also 1280x720

### EM-115 · Visual tests install a fake global 'process' with env VIRT_ON='1' and...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `apps/next/src/visual-regression/vitest/setup.ts:lines 15-22`, `node_modules/.pnpm/react-stately@3.46.0_react@19.2.3/node_modules/react-stately/dist/private/virtualizer/Virtualizer.mjs:line 104`, `apps/next/package.json:lines 38 and 44` (3 refs)

Visual tests install a fake global 'process' with env VIRT_ON='1' and NODE_ENV='test' to flip react-stately's Virtualizer into real-layout mode (its isTestEnv check is NODE_ENV==='test' && !VIRT_ON). This relies on a private, undocumented react-stately/react-aria switch; the versions are tilde-pinned (react-aria ~3.48, react-stately ~3.46) with no note about the coupling.

**Why it matters:** A react-aria upgrade that renames or removes this flag would change virtualized list/select rendering in baselines with no obvious cause.

**Evidence notes:**
- `apps/next/src/visual-regression/vitest/setup.ts:lines 15-22` -- polyfills process.env with NODE_ENV test and VIRT_ON 1
- `node_modules/.pnpm/react-stately@3.46.0_react@19.2.3/node_modules/react-stately/dist/private/virtualizer/Virtualizer.mjs:line 104` -- isTestEnv = process.env.NODE_ENV === 'test' && !process.env.VIRT_ON
- `apps/next/package.json:lines 38 and 44` -- react-aria ~3.48.0, react-stately ~3.46.0 pinned by tilde

### EM-117 · The visual-regression and MemLab workflows fire only on pull_request...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `.github/workflows/visual-regression.yml:lines 15-21`, `.github/workflows/memlab.yml:lines 15-22`, `packages/design-toolkit/package.json:lines 9-14` (3 refs)

The visual-regression and MemLab workflows fire only on pull_request path filters for design-toolkit, design-foundation, apps/next and the workflow file itself. Changes to @accelint/icons, core or bus (all dependencies of design-toolkit), tooling/vitest-config, or pnpm-lock.yaml (Playwright/Chromium bumps) do not trigger them, and there is no push-to-main or scheduled run.

**Why it matters:** Baseline drift caused by icons/core changes or a browser bump is only discovered on the next unrelated design-toolkit PR.

**Evidence notes:**
- `.github/workflows/visual-regression.yml:lines 15-21` -- pull_request only, paths limited to design-toolkit, design-foundation, apps/next
- `.github/workflows/memlab.yml:lines 15-22` -- same four path filters, no other trigger
- `packages/design-toolkit/package.json:lines 9-14` -- depends on @accelint/bus, core and icons via workspace

### EM-118 · The snapshot-update workflow checks out and runs 'git push' with the...

Confidence: CONFIRMED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `.github/workflows/visual-regression-update.yml:lines 47-50`, `.github/workflows/visual-regression-update.yml:lines 86-93`, `.github/workflows/visual-regression-update.yml:lines 168-172`, `.github/workflows/visual-regression-update.yml:lines 47-51 and 165-172`, `.github/workflows/visual-regression.yml:lines 15-17`, `apps/next/src/visual-regression/README.md:lines 39-45` (6 refs)

The snapshot-update workflow checks out and runs 'git push' with the default GITHUB_TOKEN (no PAT or app token). GitHub does not start new workflow runs for GITHUB_TOKEN pushes, so after regeneration the PR's visual-regression check will probably not re-run until another commit is pushed. It also only accepts failed_files matching src/features/[a-zA-Z0-9/_-]+.visual.tsx (no dots) and only targets branches in this repo.

**Why it matters:** Reviewers may see a stale red check after baselines were correctly updated, and fork or irregular-filename cases cannot use the update path.

**Evidence notes:**
- `.github/workflows/visual-regression-update.yml:lines 47-50` -- actions/checkout with ref only, no token override
- `.github/workflows/visual-regression-update.yml:lines 86-93` -- regex ^src/features/[a-zA-Z0-9/_-]+\.visual\.tsx$ validates each input path
- `.github/workflows/visual-regression-update.yml:lines 168-172` -- git add, git commit and git push of PNGs as github-actions[bot]
- `.github/workflows/visual-regression-update.yml:lines 47-51 and 165-172` -- actions/checkout default credentials then git commit and git push as github-actions[bot]
- `.github/workflows/visual-regression.yml:lines 15-17` -- only triggers on pull_request opened, synchronize, reopened
- `apps/next/src/visual-regression/README.md:lines 39-45` -- describes the workflow committing baselines to the branch with no note about re-running checks

### EM-119 · The generic MemLab test builder passes when the MemLab analysis...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `apps/next/src/memlab/playwright/test-builder.ts:lines 126-130`, `apps/next/src/memlab/lib/analyzer.ts:lines 596-622`, `apps/next/src/features/button/button.memlab.ts:lines 13-15` (3 refs)

The generic MemLab test builder passes when the MemLab analysis itself fails. It asserts only leakCount <= (expectedLeaks ?? 0), but analyzeSnapshots returns status 'error' with leakCount 0 and passed false on a missing snapshot dir, a 120s analysis timeout, or a thrown detection error, which satisfies that assertion. Only the bespoke tests that assert result.passed (dialog, floating-card, notice, intentional-leak) would notice.

**Why it matters:** A broken heap-analysis step produces a green memory gate, which is the exact failure the gate exists to catch.

**Evidence notes:**
- `apps/next/src/memlab/playwright/test-builder.ts:lines 126-130` -- expect(result.leakCount).toBeLessThanOrEqual(maxLeaks) with no status or passed check
- `apps/next/src/memlab/lib/analyzer.ts:lines 596-622` -- timeout and failure paths return status error, leakCount 0, passed false
- `apps/next/src/features/button/button.memlab.ts:lines 13-15` -- button, accordion, avatar, badge etc. use createComponentTests

### EM-120 · MemLab has two uncoordinated pass/fail rules. The CI exit code comes...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `apps/next/src/memlab/playwright/test-builder.ts:lines 127-130 and 140-144`, `apps/next/src/features/dialog/dialog.memlab.ts:line 53`, `apps/next/src/memlab/config/thresholds.json:lines 19-28`, `apps/next/src/memlab/config/.memlab-baseline.json:lastUpdated and tooltip entry`, `.github/workflows/memlab.yml:lines 79-82 and 191-193` (5 refs)

MemLab has two uncoordinated pass/fail rules. The CI exit code comes from Playwright assertions using per-scenario expectedLeaks (default 0, stress scenarios default 5, tooltip 0), while thresholds.json drives report.passed, which the PR comment shows (tooltip allows 0). The comment can show a failure with a green job. Baseline comparison only logs, and the committed baseline (2026-11-19) records tooltip as leakCount 0, passed true.

**Why it matters:** Nobody can tell from CI alone which of the two thresholds is authoritative, so leak budgets can be loosened in one file without the other noticing. Update 2026-12-15: tooltip is now 0 in both files, but dialog still diverges (expectedLeaks 3 in dialog.memlab.ts against maxLeakedObjects 2 in thresholds.json).

**Evidence notes:**
- `apps/next/src/memlab/playwright/test-builder.ts:lines 127-130 and 140-144` -- assertion uses expectedLeaks; stress default 5
- `apps/next/src/features/dialog/dialog.memlab.ts:line 53` -- expectedLeaks 3 with a portal tolerance comment
- `apps/next/src/memlab/config/thresholds.json:lines 19-28` -- tooltip maxLeakedObjects 0; dialog maxLeakedObjects 2
- `apps/next/src/memlab/config/.memlab-baseline.json:lastUpdated and tooltip entry` -- lastUpdated 2026-11-19; tooltip leakCount 0 passed true
- `.github/workflows/memlab.yml:lines 79-82 and 191-193` -- job fails only when pnpm memlab:ci exits non-zero; comment status comes from report.passed

### EM-121 · MemLab writes one report file per component...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `apps/next/src/memlab/lib/analyzer.ts:lines 699-703`, `.github/workflows/memlab.yml:lines 107-108`, `apps/next/src/features/button/button.memlab.ts:lines 15-60` (3 refs)

MemLab writes one report file per component (reports/<component>.json), so with several scenarios per component each later scenario overwrites the earlier one (workers is 1, so the stress test usually wins). The PR comment reads one JSON per component and therefore reflects only the last scenario's leak count and status.

**Why it matters:** A leak in an earlier scenario can disappear from the PR summary even when the job fails.

**Evidence notes:**
- `apps/next/src/memlab/lib/analyzer.ts:lines 699-703` -- reportPath is outputDir/<componentName>.json written per analysis
- `.github/workflows/memlab.yml:lines 107-108` -- comment script reads every *.json except results.json, one row per component
- `apps/next/src/features/button/button.memlab.ts:lines 15-60` -- three scenarios share the component name

### EM-123 · Ports and servers are hard-coded and shared: both Playwright configs...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `apps/next/playwright.config.ts:lines 41 and 69-75`, `apps/next/src/memlab/config/playwright.config.ts:lines 62 and 105-111`, `apps/next/README.md:line 40` (3 refs)

Ports and servers are hard-coded and shared: both Playwright configs use http://localhost:3000, and webServer has reuseExistingServer: !CI, so locally a running 'pnpm dev' server is silently reused and integration/MemLab tests then run against dev mode instead of the production build. In CI the config runs only 'pnpm start' and assumes the earlier root 'pnpm run build' produced the .next output; the web server timeout is 60s in CI and 180s locally including a full build.

**Why it matters:** Local leak or integration results can differ from CI for reasons that are invisible, and a port clash or missing build produces confusing webServer timeouts.

**Evidence notes:**
- `apps/next/playwright.config.ts:lines 41 and 69-75` -- baseURL and webServer url localhost:3000; reuseExistingServer !CI; CI command pnpm start
- `apps/next/src/memlab/config/playwright.config.ts:lines 62 and 105-111` -- same port and reuse logic; comment says CI build already happened via pnpm run build
- `apps/next/README.md:line 40` -- dev server is documented as served at http://localhost:3000

### EM-124 · The map integration tests appear to need outbound network and...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/base-map/constants.ts:lines 17-18 and 24-25`, `apps/next/src/features/map/client.tsx:lines 33-39`, `apps/next/playwright.config.ts:lines 53-61`, `apps/next/src/features/map/map.integration.ts:lines 17-18` (4 refs)

The map integration tests appear to need outbound network and software GL. The demo BaseMap sets no mapStyle, so the toolkit default CARTO style URLs (tiles.basemaps.cartocdn.com) load at runtime; readiness waits for the first map:viewport event, and WebGL works only via SwiftShader launch flags in the Playwright config.

**Why it matters:** In a network-restricted or air-gapped CI/dev environment these tests may hang or fail for reasons unrelated to the code under test.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/base-map/constants.ts:lines 17-18 and 24-25` -- DARK and LIGHT base map styles are cartocdn.com URLs
- `apps/next/src/features/map/client.tsx:lines 33-39` -- BaseMap rendered with only id, className and initialViewState
- `apps/next/playwright.config.ts:lines 53-61` -- --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist
- `apps/next/src/features/map/map.integration.ts:lines 17-18` -- waitForFunction on window.__mapTest.ready with no network mocking

### EM-125 · React Compiler is disabled (reactCompiler: false, also stated in...

Confidence: CONFLICTING
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `apps/next/next.config.ts:line 23`, `apps/next/package.json:line 30`, `apps/next/app/README.md:line 9`, `.agents/skills/accelint-react-best-practices/AGENTS.md:line 18`, `ARCHITECTURE.md:section 3.2` (5 refs)

React Compiler is disabled (reactCompiler: false, also stated in ARCHITECTURE.md) with no recorded reason, yet babel-plugin-react-compiler stays in dependencies and app/README.md rule 5 encourages turning React Compiler on 'as you see fit'. Tooling that detects the compiler by searching package.json, as the repo's react-best-practices skill does, will wrongly assume it is active here.

**Why it matters:** Manual memoization advice and memory/render behaviour in this harness may differ from consumers who enable the compiler, and no one knows if the disablement is intentional for testing the libraries uncompiled.

**Evidence notes:**
- `apps/next/next.config.ts:line 23` -- reactCompiler: false
- `apps/next/package.json:line 30` -- babel-plugin-react-compiler ^1.0.0 is a dependency
- `apps/next/app/README.md:line 9` -- Turn on ... experimental features such as Partial Prerendering and React Compiler as you see fit
- `.agents/skills/accelint-react-best-practices/AGENTS.md:line 18` -- checks for babel-plugin-react-compiler in package.json to decide whether the compiler is enabled
- `ARCHITECTURE.md:section 3.2` -- React Compiler disabled

### EM-126 · next.config.ts sets typescript.ignoreBuildErrors: true, so 'next...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `apps/next/next.config.ts:lines 36-38`, `apps/next/package.json:lines 77-99`, `.github/workflows/ci.yml:line 54`, `apps/next/tsconfig.json:lines 4-10` (4 refs)

next.config.ts sets typescript.ignoreBuildErrors: true, so 'next build' (run by root 'pnpm run build' and CI) does not type-check apps/next, and neither apps/next/package.json nor ci.yml has a tsc step for it (typecheck:scripts covers only scripts/). Type errors in the demo and test harness (including .visual.tsx and .memlab.ts, which are not excluded in tsconfig) are not caught by any gate.

**Why it matters:** A new team cannot assume the harness compiles under strict TypeScript, and a broken test helper surfaces only at runtime in CI.

**Evidence notes:**
- `apps/next/next.config.ts:lines 36-38` -- typescript: { ignoreBuildErrors: true }
- `apps/next/package.json:lines 77-99` -- scripts include build, lint, format, tests but no typecheck or tsc
- `.github/workflows/ci.yml:line 54` -- only typecheck:scripts, which runs tsc -p scripts
- `apps/next/tsconfig.json:lines 4-10` -- include **/*.ts and **/*.tsx; exclude only *.test.ts, *.test-d.ts and bench files

### EM-128 · The geodesy patch hard-codes empirical limits (UTM northing bounds...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `patches/geodesy@2.4.0.patch:lines 10 and 22-25`, `pnpm-workspace.yaml:line 16`, `packages/geo/package.json:line 9`, `packages/geo/node_modules/geodesy/utm.js:line 283`, `packages/geo/src/index.test.ts:lines 69-70` (5 refs)

The geodesy patch hard-codes empirical limits (UTM northing bounds 9331738 and 1116914, and a toFixed(12) float guard in the MGRS band lookup) with no derivation, upstream issue link, or removal criteria. It is keyed to exactly geodesy@2.4.0 while package.json allows ^2.4.0, and only mgrs.js got the band-lookup fix: utm.js line 283 keeps the same Math.floor(lat/8+10) used for the Norway/Svalbard zone exceptions. The widened northing bound also lets UTM strings up to about 84.02N parse (executed: '31 N 465005 9331000' gives LAT 84.0178 with valid true) although coord.utm()/coord.mgrs() then throw.

**Why it matters:** A geodesy version bump can make the patch stop applying (pnpm reports unused patches) or silently drop the fix, and nobody can tell from the repo when the patch can be deleted.

**Evidence notes:**
- `patches/geodesy@2.4.0.patch:lines 10 and 22-25` -- latlong.lat.toFixed(12)/8 in mgrs.js; northing<9331738 and 1116914<northing in utm.js
- `pnpm-workspace.yaml:line 16` -- patch key is the exact version geodesy@2.4.0
- `packages/geo/package.json:line 9` -- dependency range is ^2.4.0
- `packages/geo/node_modules/geodesy/utm.js:line 283` -- mgrsLatBands.charAt(Math.floor(this.lat/8+10)) not patched
- `packages/geo/src/index.test.ts:lines 69-70` -- comment says the patch is back-porting the upstream master fixes; no tracking issue or version is named

### EM-129 · The published ESM output imports geodesy with extensionless subpaths...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/geo/src/coordinates/utm/parts.ts:line 13`, `packages/geo/src/coordinates/mgrs/parts.ts:line 13`, `packages/geo/src/geodesy/to-spherical-points.ts:line 13`, `packages/geo/tsdown.config.ts:lines 27-29`, `packages/geo/node_modules/geodesy/package.json:whole file` (5 refs)

The published ESM output imports geodesy with extensionless subpaths (geodesy/utm, geodesy/mgrs, geodesy/latlon-spherical) and geodesy has no exports map, so native Node ESM cannot resolve them. Executing node against dist/geodesy/index.js fails with ERR_MODULE_NOT_FOUND ('Did you mean geodesy/latlon-spherical.js'); the root barrel statically reaches the same imports.

**Why it matters:** Consumers must resolve through a bundler; Node scripts, SSR externalized dependencies, or any native-ESM runtime break at import time, and Vitest in this repo (Vite resolver) cannot catch it.

**Evidence notes:**
- `packages/geo/src/coordinates/utm/parts.ts:line 13` -- import { LatLon } from 'geodesy/utm'
- `packages/geo/src/coordinates/mgrs/parts.ts:line 13` -- import { LatLon } from 'geodesy/mgrs'
- `packages/geo/src/geodesy/to-spherical-points.ts:line 13` -- import LatLonSpherical from 'geodesy/latlon-spherical'
- `packages/geo/tsdown.config.ts:lines 27-29` -- unbundle true and platform neutral, so geodesy stays an external bare import
- `packages/geo/node_modules/geodesy/package.json:whole file` -- no exports field, files are plain .js at the package root

### EM-130 · createCoordinate never re-validates numbers produced from DDM/DMS...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/geo/src/coordinates/coordinate.ts:lines 207-242 versus 244-256`, `packages/geo/src/coordinates/latlon/internal/in-range.ts:line 44`, `packages/geo/src/coordinates/latlon/degrees-decimal-minutes/system.ts:lines 56-65`, `packages/geo/src/coordinates/latlon/degrees-minutes-seconds/parser.ts:lines 34-48` (4 refs)

createCoordinate never re-validates numbers produced from DDM/DMS strings (only tuple and object input call validateNumericCoordinate), so invalid values come back with valid true. Executed: DDM degrees-only input '10 N / 20 E' or '10° N / 20° E' gives raw LAT and LON of NaN and dd() 'NaN N / NaN E'; at the degree maximum any minutes or seconds pass ('90 30 0 N / 0 0 0 E' gives LAT 90.5, '0 0 0 N / 180 30 0 W' gives LON -180.5).

**Why it matters:** Typed user input crosses a trust boundary and yields NaN or out-of-range coordinates that downstream formatters, map layers, and UTM/MGRS conversion consume without error.

**Evidence notes:**
- `packages/geo/src/coordinates/coordinate.ts:lines 207-242 versus 244-256` -- normalizeString has no numeric range check; only normalizeNumeric calls validateNumericCoordinate
- `packages/geo/src/coordinates/latlon/internal/in-range.ts:line 44` -- value !== '' guard lets an empty minutes string through as valid
- `packages/geo/src/coordinates/latlon/degrees-decimal-minutes/system.ts:lines 56-65` -- toFloat does Number.parseFloat(minutes) with no default, so '' becomes NaN
- `packages/geo/src/coordinates/latlon/degrees-minutes-seconds/parser.ts:lines 34-48` -- degrees checked against the limit alone; minutes and seconds ranges are independent of degrees

### EM-131 · fixBearings flips hemispheres silently when only the second half of a...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/geo/src/coordinates/latlon/internal/pipes/fix-bearings.ts:lines 88-93`, `packages/geo/src/coordinates/latlon/internal/pipes/fix-bearings.ts:lines 82-87`, `packages/geo/src/index.test.ts:lines 340-357` (3 refs)

fixBearings flips hemispheres silently when only the second half of a coordinate string carries an N/S/E/W letter: in the rightHasBearing branch the first half's hemisphere is chosen from the sign of right[0] (the second half's number) instead of left[0]. Executed: '-40 / 74 W' parses to LAT +40, '40 / -74 W' to LAT -40, and LONLAT '-74 / 40 N' to LON +74.

**Why it matters:** A user-typed southern latitude or western longitude can be silently inverted or invented, against the package rule to prefer errors over permissive heuristics for ambiguous coordinates.

**Evidence notes:**
- `packages/geo/src/coordinates/latlon/internal/pipes/fix-bearings.ts:lines 88-93` -- leftBearing = orthogonal[rightBearing][+NEGATIVE_SIGN.test(right[0])] uses the right half's sign
- `packages/geo/src/coordinates/latlon/internal/pipes/fix-bearings.ts:lines 82-87` -- the mirror leftHasBearing branch correctly tests right[0] for the right half
- `packages/geo/src/index.test.ts:lines 340-357` -- parser tables cover no case with a negative number on one half and a letter only on the other

### EM-132 · A coordinate created with coordinateSystems.utm seeds its output...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/geo/src/coordinates/coordinate.ts:lines 221-229`, `packages/geo/src/index.test.ts:lines 469-477`, `packages/geo/src/index.test.ts:lines 31-35` (3 refs)

A coordinate created with coordinateSystems.utm seeds its output cache with the lexed lat/lon tokens, so coord.utm() on it returns a lat/lon string (executed: '51.17199279600467 N / 1.7790080009934 W') instead of a UTM string. Only MGRS is special-cased, and there the raw user text is cached, so coord.mgrs() echoes the input verbatim (spacing, case, reduced precision).

**Why it matters:** Round-tripping a UTM string through createCoordinate(...).utm() returns text in the wrong notation and no test would flag it.

**Evidence notes:**
- `packages/geo/src/coordinates/coordinate.ts:lines 221-229` -- createCache(initFormat, initSystem === systemMGRS ? input : tokens.join(' ')) for every system
- `packages/geo/src/index.test.ts:lines 469-477` -- the UTM-as-input test only asserts dd()
- `packages/geo/src/index.test.ts:lines 31-35` -- the conversion matrix has dd, ddm, dms and mgrs input rows but no utm input row

### EM-133 · When a DD/DDM/DMS string passes the validators but fails the final...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/geo/src/coordinates/latlon/internal/parse-format.ts:lines 131-141`, `packages/geo/src/coordinates/coordinate.ts:lines 211-219`, `packages/geo/src/coordinates/latlon/internal/index.ts:lines 110 and 128-138`, `openspec/specs/coordinate-formatting/spec.md:lines 281-282`, `packages/geo/src/index.test.ts:line 35` (5 refs)

When a DD/DDM/DMS string passes the validators but fails the final composed regex, parseWithConfig throws a generic Error and createCoordinate returns it as coord.errors typed string[], so errors is an Error instance rather than an array. The usual trigger is more than 10 fractional digits (executed: DD '89.99999999999 N / 0 E', DDM minutes with 12 decimals). The 10-decimal cap is a recorded decision, but MGRS/UTM-derived DD output carries about 14 digits and cannot be fed back into a DD parser.

**Why it matters:** Callers that iterate coord.errors crash on exactly the high-precision GPS or survey inputs, and the library's own high-precision output is not round-trippable through DD input.

**Evidence notes:**
- `packages/geo/src/coordinates/latlon/internal/parse-format.ts:lines 131-141` -- throw new Error('A validation check seems to be missing ...')
- `packages/geo/src/coordinates/coordinate.ts:lines 211-219` -- catch (errors) returns { valid: false, errors: errors as string[] }
- `packages/geo/src/coordinates/latlon/internal/index.ts:lines 110 and 128-138` -- regex pieces cap decimals at 10 digits
- `openspec/specs/coordinate-formatting/spec.md:lines 281-282` -- Parser precision caps (e.g. DD's 10 decimal places) are unchanged
- `packages/geo/src/index.test.ts:line 35` -- MGRS input expects dd '1.7790080009934 W' (13 digits)

### EM-135 · MGRS and UTM parsing bypass the lexer (no case normalization) and...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/geo/src/coordinates/mgrs/parser.ts:lines 61-91 and 117-124`, `packages/geo/src/coordinates/utm/parser.ts:lines 61-83 and 109-122`, `packages/geo/src/coordinates/latlon/internal/lexer.ts:lines 118-122`, `packages/geo/src/index.test.ts:lines 376-386` (4 refs)

MGRS and UTM parsing bypass the lexer (no case normalization) and swallow every geodesy exception into a regex fallback that cannot explain what geodesy rejected. Executed: lowercase MGRS '30u wb 85358 69660' and nonexistent zones 34X/36X return 'Uncaught error condition.', UTM '18N,585628,4511644' returns 'Invalid Zone number (undefined)', while the nonexistent MGRS zone 32X is accepted and converted.

**Why it matters:** End-user error text for common valid-looking pasted input (lowercase MGRS) is meaningless, and MGRS zones that do not exist are accepted as valid positions.

**Evidence notes:**
- `packages/geo/src/coordinates/mgrs/parser.ts:lines 61-91 and 117-124` -- detailedErrors uses /i patterns, so inputs geodesy rejects on case reach 'Uncaught error condition.'
- `packages/geo/src/coordinates/utm/parser.ts:lines 61-83 and 109-122` -- catch (_) discards the geodesy RangeError and re-derives errors from a regex
- `packages/geo/src/coordinates/latlon/internal/lexer.ts:lines 118-122` -- DD/DDM/DMS input is uppercased in the lexer; MGRS/UTM never pass through it
- `packages/geo/src/index.test.ts:lines 376-386` -- MGRS error table has no lowercase or nonexistent-zone case

### EM-136 · Several common input forms are rejected or misread: UTM must be zone...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/geo/src/coordinates/utm/parser.ts:lines 66-72 and 114`, `packages/geo/src/coordinates/latlon/internal/lexer.ts:lines 27 and 44-62`, `packages/geo/src/coordinates/latlon/internal/parse.ts:lines 44-55`, `packages/geo/src/coordinates/mgrs/parser.ts:line 119` (4 refs)

Several common input forms are rejected or misread: UTM must be zone plus hemisphere N/S, so band-letter UTM ('18T 585628 4511644') errors with 'Invalid Latitude band letter'; typographic primes (′ ’), spelled-out directions ('North'), and decimal commas are not accepted (a comma is always a divider, producing a misleading 'Mismatched formats: LATLATLON found' message); reduced-precision MGRS ('18T WL 8000 0000') is accepted and resolves to the cell's south-west corner, not its centre.

**Why it matters:** Teams wiring free-text coordinate inputs must pre-normalize pasted text and will see confusing errors; reduced-precision MGRS positions are biased by up to a cell.

**Evidence notes:**
- `packages/geo/src/coordinates/utm/parser.ts:lines 66-72 and 114` -- only /[NS]/i is accepted as the hemisphere token; error text calls it a latitude band letter
- `packages/geo/src/coordinates/latlon/internal/lexer.ts:lines 27 and 44-62` -- DIVIDERS includes the comma; TOKENS only recognise ASCII ° ' " and single-letter NSEW
- `packages/geo/src/coordinates/latlon/internal/parse.ts:lines 44-55` -- documented assumptions: '.' decimals, ° ' " indicators, positional numbers
- `packages/geo/src/coordinates/mgrs/parser.ts:line 119` -- Mgrs.parse(input).toUtm().toLatLon() with no cell-centre handling for short digit groups

### EM-137 · Docs for bearing, distance, midpoint, greatCirclePoints and...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/geo/src/geodesy/distance.ts:lines 33-36`, `packages/geo/src/geodesy/to-spherical-points.ts:lines 21-24`, `packages/geo/node_modules/geodesy/dms.js:lines 294-303`, `packages/geo/src/geodesy/distance.test.ts:lines 172-182` (4 refs)

Docs for bearing, distance, midpoint, greatCirclePoints and toSphericalPoints say neither latitude nor longitude is range-checked because 'the spherical math is periodic'. That is tested and true for longitude only: geodesy wraps latitude with a triangle wave and does not flip longitude, so distance([0,0],[0,91]) equals the distance to latitude 89 (9,896 km) rather than the true 91 degrees (about 10,119 km).

**Why it matters:** Out-of-range latitude from a map drag handler or corrupt data returns a plausible but wrong distance or bearing with no error.

**Evidence notes:**
- `packages/geo/src/geodesy/distance.ts:lines 33-36` -- Longitude and latitude are not range-checked ... out-of-range values still produce the correct distance
- `packages/geo/src/geodesy/to-spherical-points.ts:lines 21-24` -- same claim for the shared preamble
- `packages/geo/node_modules/geodesy/dms.js:lines 294-303` -- wrap90 reflects latitude as a triangle wave and returns 89 for 91
- `packages/geo/src/geodesy/distance.test.ts:lines 172-182` -- only wrapped longitude is tested; no out-of-range latitude test exists in any geodesy test

### EM-138 · Bearing, distance and midpoint use geodesy LatLonSpherical on a 6371...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/geo/src/geodesy/distance.ts:lines 17 and 20-23`, `packages/geo/README.md:line 310`, `packages/geo/src/coordinates/utm/parts.ts:lines 13 and 136` (3 refs)

Bearing, distance and midpoint use geodesy LatLonSpherical on a 6371 km sphere, while UTM/MGRS silently use geodesy's default WGS84 datum and no API accepts a datum; the words WGS84, datum and ellipsoid appear nowhere in packages/geo source, README, ARCHITECTURE.md, AGENTS.md or the bearing-range-measurement and coordinate-formatting specs.

**Why it matters:** Sphere versus ellipsoid results differ by up to a few tenths of a percent (kilometres on long legs), and input in NAD27 or local datums is treated as WGS84 with no warning, which matters for tactical range and grid products.

**Evidence notes:**
- `packages/geo/src/geodesy/distance.ts:lines 17 and 20-23` -- EARTH_RADIUS_METERS = 6371e3 and Haversine via the spherical model
- `packages/geo/README.md:line 310` -- uses the spherical Earth model from the geodesy library
- `packages/geo/src/coordinates/utm/parts.ts:lines 13 and 136` -- new LatLon(lat, lon).toUtm() with the geodesy default datum, no datum parameter

### EM-145 · Test coverage has specific blind spots: fast-check property tests...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `packages/geo/src/geodesy/__fixtures__/arbitraries.ts:lines 13-30`, `packages/geo/src/index.test.ts:lines 116-128`, `packages/geo/src/index.test.ts:lines 31-35 and 376-386` (3 refs)

Test coverage has specific blind spots: fast-check property tests exist only for the geodesy functions (none for parse/format round-trips, hemisphere handling or precision), and nothing asserts Norway/Svalbard zone numbers (31V/32V, 31X-37X exceptions are delegated entirely to geodesy), lowercase MGRS, DDM degrees-only input, right-half-only hemisphere letters, out-of-range latitude in geodesy functions, or the facade RangeError. The package has no skipped or todo tests and no TODO/FIXME markers, so their absence does not mean these cases are covered.

**Why it matters:** The defects found in this map (hemisphere flip, NaN coordinates, UTM output) sit exactly in the untested seams, and a new team will assume green tests mean parser correctness.

**Evidence notes:**
- `packages/geo/src/geodesy/__fixtures__/arbitraries.ts:lines 13-30` -- the only fast-check arbitraries in the package, used by geodesy tests only
- `packages/geo/src/index.test.ts:lines 116-128` -- Svalbard rows (84N at lon 9, 20, 33) only assert ok true, not zone or band
- `packages/geo/src/index.test.ts:lines 31-35 and 376-386` -- input matrix and MGRS error table lack utm input, lowercase and nonexistent-zone cases

### EM-146 · Coordinate parsing/formatting is a designated hot path and the...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `packages/geo/package.json:line 96`, `packages/geo/AGENTS.md:line 11`, `openspec/specs/bearing-range-measurement/spec.md:lines 332-339`, `packages/geo/src/geodesy/to-spherical-points.ts:lines 66-69` (4 refs)

Coordinate parsing/formatting is a designated hot path and the package AGENTS.md says to benchmark changes, and package.json defines a bench script, yet packages/geo contains no *.bench.ts file. The bearing-range spec sets a 16.67 ms budget for geo.bearing + geo.distance with no measurement behind it, and each bearing/distance call allocates two LatLonSpherical objects.

**Why it matters:** There is no baseline to run the required before/after comparison against, so any parser or geodesy change cannot be performance-reviewed as the repo rules demand.

**Evidence notes:**
- `packages/geo/package.json:line 96` -- bench script: pnpm vitest bench --run --dir src
- `packages/geo/AGENTS.md:line 11` -- Benchmark parser or formatter hot-path changes instead of guessing about performance
- `openspec/specs/bearing-range-measurement/spec.md:lines 332-339` -- total execution time less than 16.67ms via geo.bearing() and geo.distance()
- `packages/geo/src/geodesy/to-spherical-points.ts:lines 66-69` -- two new LatLonSpherical per call

### EM-147 · Tuple order is inconsistent across the API and the type system cannot...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/geo/src/coordinates/latlon/internal/normalize.ts:lines 19-25`, `packages/geo/src/geodesy/bearing.ts:line 48`, `packages/geo/src/coordinates/utm/parts.ts:lines 127-130`, `packages/geo/README.md:lines 204 and 312` (4 refs)

Tuple order is inconsistent across the API and the type system cannot catch swaps: geodesy functions take readonly [longitude, latitude], toUtmParts/toMgrsParts/format* take mutable [latitude, longitude], and createCoordinate tuple order depends on its format argument. LatLonTuple and LonLatTuple are structurally identical readonly [number, number], so named elements are only IDE hints; a swapped in-range pair (for example 40, -74 versus -74, 40) is still a valid coordinate and passes silently.

**Why it matters:** Passing an order-mismatched tuple between createCoordinate output, formatters, grid parts and geodesy functions produces silently wrong positions rather than a compile or runtime error.

**Evidence notes:**
- `packages/geo/src/coordinates/latlon/internal/normalize.ts:lines 19-25` -- LatLonTuple and LonLatTuple differ only in element labels
- `packages/geo/src/geodesy/bearing.ts:line 48` -- bearing(origin: LonLatTuple, destination: LonLatTuple)
- `packages/geo/src/coordinates/utm/parts.ts:lines 127-130` -- toUtmParts takes [lat, lon] as a mutable [number, number]
- `packages/geo/README.md:lines 204 and 312` -- claims named tuple elements prevent lat/lon mix-ups; separately warns the geodesy order is reversed

### EM-148 · The published API surface is larger than the README describes: tsdown...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/geo/tsdown.config.ts:lines 27-31`, `packages/geo/package.json:lines 36-56`, `scripts/build-index.ts:lines 83-90`, `packages/geo/src/index.ts:lines 36-44` (4 refs)

The published API surface is larger than the README describes: tsdown exports:true publishes every source module as a subpath (including latlon/internal/* and internal/pipes/*), the '// __private-exports' marker only keeps a file out of the generated barrel, and the root barrel still exports internals such as formatCoordinateSystem, createFormatter, tupleToLatLon and normalizeObjectToLatLon.

**Why it matters:** Renaming or deleting an 'internal' helper is a semver-breaking change for anyone who deep-imported it, and any new file becomes public automatically.

**Evidence notes:**
- `packages/geo/tsdown.config.ts:lines 27-31` -- unbundle true with exports true generates a subpath for each file
- `packages/geo/package.json:lines 36-56` -- exports include coordinates/latlon/internal/pipes/genome, check-ambiguous and other internals
- `scripts/build-index.ts:lines 83-90` -- __private-exports only opts a file out of barrel hoisting
- `packages/geo/src/index.ts:lines 36-44` -- barrel exports formatCoordinateSystem, createFormatter, tupleToLatLon

### EM-149 · Longitude normalization is deliberately outside geo (the...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `openspec/specs/coordinate-formatting/spec.md:lines 256-269`, `packages/geo/src/coordinates/latlon/internal/validate.ts:line 16 and line 133`, `packages/geo/src/coordinates/utm/parts.ts:lines 70-73`, `packages/geo/src/geodesy/distance.ts:line 34` (4 refs)

Longitude normalization is deliberately outside geo (the coordinate-formatting spec keeps normalizeLongitude in map-toolkit and makes wrapping the caller's job), but geo layers disagree on out-of-range longitude: createCoordinate validation rejects values beyond +/-180, the UTM/MGRS parts reject exactly +180 yet accept -180, and the geodesy functions accept longitudes beyond +/-180 because map callers hand them wrapped values.

**Why it matters:** Callers must know which of three behaviours applies to each function and do their own wrapping, and nothing in the package states the rule in one place.

**Evidence notes:**
- `openspec/specs/coordinate-formatting/spec.md:lines 256-269` -- geo does not wrap or normalize longitude; normalization stays the caller's job via map-toolkit normalizeLongitude
- `packages/geo/src/coordinates/latlon/internal/validate.ts:line 16 and line 133` -- LON_LIMIT = 180; longitude must be -180 to 180
- `packages/geo/src/coordinates/utm/parts.ts:lines 70-73` -- only exactly +180 is excluded; -180 and values beyond +/-180 project normally
- `packages/geo/src/geodesy/distance.ts:line 34` -- callers hand this function longitudes beyond +/-180 when the map wraps

### EM-152 · ValidEnumStructures and IsLiteralEnum are tagged @internal and...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/core/src/safe-enum/valid-enum-structures/index.ts:lines 13 and 18`, `scripts/build-index.ts:line 90`, `packages/core/src/index.ts:lines 83 and 85`, `apps/docs/content/docs/packages/core/index.mdx:lines 77-78`, `packages/bus/src/react/ponyfill.ts:line 1` (5 refs)

ValidEnumStructures and IsLiteralEnum are tagged @internal and ValidEnumStructures carries the // __private-exports opt-out marker, but the marker sits on line 13 below the license header while the barrel generator only honors it as the very first characters of the file, so both types are exported from the root barrel and as published subpaths, and the docs site lists them as public.

**Why it matters:** Types intended to be private are now public API at 0.x, so removing or reshaping them is a semver event, and any license-header regeneration can keep the marker ineffective.

**Evidence notes:**
- `packages/core/src/safe-enum/valid-enum-structures/index.ts:lines 13 and 18` -- marker on line 13 after the license block; JSDoc @internal on line 18
- `scripts/build-index.ts:line 90` -- contents.startsWith('// __private-exports\n') only matches a marker at byte 0
- `packages/core/src/index.ts:lines 83 and 85` -- export type IsLiteralEnum and export type ValidEnumStructures are in the generated barrel
- `apps/docs/content/docs/packages/core/index.mdx:lines 77-78` -- docs list IsLiteralEnum and ValidEnumStructures as exported types
- `packages/bus/src/react/ponyfill.ts:line 1` -- other packages place the marker on line 1, where it works

### EM-153 · The public UniqueId type is Tagged<string,'UUID'> from type-fest, and...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `packages/core/src/utility/uuid/index.ts:lines 14-16`, `packages/core/package.json:lines 7-11 and 90-92`, `packages/core/dist/utility/uuid/index.d.ts:line 13`, `packages/map-toolkit/src/viewport/store.ts:lines 37 and 63` (4 refs)

The public UniqueId type is Tagged<string,'UUID'> from type-fest, and the emitted .d.ts files import 'type-fest', but type-fest is only a devDependency of core (uuid is the only peer), so consumers must happen to have a compatible type-fest installed.

**Why it matters:** A consumer without type-fest (or with a different major) can see UniqueId collapse to any or error, silently losing the ID branding that map-toolkit, design-toolkit and bus depend on.

**Evidence notes:**
- `packages/core/src/utility/uuid/index.ts:lines 14-16` -- import type { Tagged } from 'type-fest'; export type UniqueId = Tagged<string, 'UUID'>
- `packages/core/package.json:lines 7-11 and 90-92` -- type-fest ^5.3.1 listed under devDependencies; peerDependencies contains only uuid
- `packages/core/dist/utility/uuid/index.d.ts:line 13` -- built declaration contains import { Tagged } from 'type-fest'
- `packages/map-toolkit/src/viewport/store.ts:lines 37 and 63` -- import type UniqueId from @accelint/core; UniqueId is imported in dozens of map-toolkit, design-toolkit and bus files

### EM-156 · associateDeep, lensProp and lensOptionalProp silently require the...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/core/src/object/associate/index.ts:line 76`, `apps/docs/content/docs/packages/core/object/associate.mdx:line 87`, `packages/core/ARCHITECTURE.md:line 78` (3 refs)

associateDeep, lensProp and lensOptionalProp silently require the input to be structured-cloneable and need a global structuredClone: I confirmed in node that a function-valued property throws DataCloneError, a class instance comes back as a plain object without its prototype methods, and symbol keys are dropped. Nothing in the JSDoc or docs states these limits, and the ARCHITECTURE claim of running in any JavaScript runtime does not mention them.

**Why it matters:** Lenses over stores that hold callbacks, class instances, deck.gl objects or DOM-adjacent values will throw at runtime or quietly degrade the object, and older runtimes without structuredClone fail outright.

**Evidence notes:**
- `packages/core/src/object/associate/index.ts:line 76` -- structuredClone(obj) with no guard or fallback
- `apps/docs/content/docs/packages/core/object/associate.mdx:line 87` -- only says it uses structuredClone() internally, no limitations listed
- `packages/core/ARCHITECTURE.md:line 78` -- claims it runs inline in any JavaScript runtime that imports the package

### EM-157 · lensOptionalProp has a null-safe getter but a setter that throws when...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/core/src/object/lens/index.ts:lines 105 and 201-207`, `packages/core/src/object/lens/index.test.ts:lines 37-41 and 117-124`, `packages/core/src/object/lens/__fixtures__/lens-objects.ts:lines 35-41` (3 refs)

lensOptionalProp has a null-safe getter but a setter that throws when the parent is absent (structuredClone(undefined) returns undefined, then assigning a property throws TypeError), and composeLens.set therefore throws whenever an optional intermediate such as person.address is undefined. The tests only exercise fully populated stores and cast away the optionality.

**Why it matters:** Setting through a missing optional branch (the main reason to use an optional lens) crashes instead of creating or ignoring the branch, and the intended behavior is not defined anywhere.

**Evidence notes:**
- `packages/core/src/object/lens/index.ts:lines 105 and 201-207` -- composeLens.set calls bc.set(ab.get(a)); lensOptionalProp setter is associateDeep(obj)(prop)(value as T[K])
- `packages/core/src/object/lens/index.test.ts:lines 37-41 and 117-124` -- cityLens setter casts address as Address; composed set only tested with an existing address
- `packages/core/src/object/lens/__fixtures__/lens-objects.ts:lines 35-41` -- personStore always has an address

### EM-158 · Array-index handling in property and optionalProperty (and so...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/core/src/object/property/index.ts:lines 37-39 and 70-72`, `packages/core/src/object/associate/index.ts:line 78`, `packages/core/src/object/property/index.test.ts:lines 70-74`, `apps/docs/content/docs/packages/core/object/property.mdx:line 190` (4 refs)

Array-index handling in property and optionalProperty (and so lensProp) has undocumented edge semantics: the index is read with parseInt so '1abc', '1e3' and 1.9 all resolve to index 1, negative indices read via .at() while the lens set path writes a literal '-1' key (SetGet law fails, verified in node), and the array-index branch of optionalProperty is never tested because its test calls property.

**Why it matters:** Anyone using negative or non-integer keys through a lens gets reads and writes that disagree, with no test to flag it.

**Evidence notes:**
- `packages/core/src/object/property/index.ts:lines 37-39 and 70-72` -- Array.isArray(obj) && Number.isFinite(parseInt(prop)) ? obj.at(parseInt(prop)) : obj[prop]
- `packages/core/src/object/associate/index.ts:line 78` -- x[prop] = val, so a negative index becomes a plain property and length is unchanged
- `packages/core/src/object/property/index.test.ts:lines 70-74` -- inside describe optionalProperty, the index test calls property(person.projects)(1)
- `apps/docs/content/docs/packages/core/object/property.mdx:line 190` -- documents negative index support for reads only

### EM-159 · lookup, property, optionalProperty and associate use plain bracket...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/core/src/utility/lookup/index.ts:line 54`, `packages/core/src/object/property/index.ts:lines 39 and 72`, `packages/core/src/object/associate/index.ts:lines 39 and 78`, `packages/core/src/utility/lookup/index.ts:line 38` (4 refs)

lookup, property, optionalProperty and associate use plain bracket access/assignment, so inherited keys resolve for untrusted input: lookup(table)('toString') returns Object.prototype.toString and lookup(table)('__proto__') returns Object.prototype instead of falling to the default, and associateDeep with '__proto__' changes the clone's prototype.

**Why it matters:** Table lookups keyed by data coming from features, files or users can return functions or Object.prototype where a styling or default value is expected.

**Evidence notes:**
- `packages/core/src/utility/lookup/index.ts:line 54` -- return fn(obj[prop]) with no own-property check
- `packages/core/src/object/property/index.ts:lines 39 and 72` -- falls through to obj[prop] / obj?.[prop]
- `packages/core/src/object/associate/index.ts:lines 39 and 78` -- computed-key spread and x[prop] = val
- `packages/core/src/utility/lookup/index.ts:line 38` -- doc example feeds external data.value into the lookup

### EM-160 · lookup's default function is applied to every lookup result, found or...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/core/src/utility/lookup/index.ts:lines 23 and 52-54`, `apps/docs/content/docs/packages/core/utility/lookup.mdx:line 49`, `packages/core/src/utility/lookup/index.test.ts:lines 18-21 and 32` (3 refs)

lookup's default function is applied to every lookup result, found or not (fn = def ?? identity; return fn(obj[prop])), while the JSDoc and docs site say it only handles the case where the lookup returns undefined; the tests pass only because their default function is written as val ?? x.

**Why it matters:** A caller who passes a constant-style fallback such as () => gray replaces every hit, not just misses.

**Evidence notes:**
- `packages/core/src/utility/lookup/index.ts:lines 23 and 52-54` -- JSDoc says used if lookup returns undefined; code always calls fn on the result
- `apps/docs/content/docs/packages/core/utility/lookup.mdx:line 49` -- def described as handling default values when lookup returns undefined
- `packages/core/src/utility/lookup/index.test.ts:lines 18-21 and 32` -- defaultVal returns val ?? x, so pass-through hides the always-called behavior

### EM-162 · slice(start)(end)(arr) does not follow Array.prototype.slice for...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/core/src/array/slice/index.ts:lines 38-45`, `apps/docs/content/docs/packages/core/array/slice.mdx:line 105`, `packages/core/src/array/slice/index.test.ts:line 19` (3 refs)

slice(start)(end)(arr) does not follow Array.prototype.slice for out-of-range input, and the failures differ: negative start returns an undefined-padded array (slice(-2)(5) on 5 items gives length 7 starting with two undefined), while start >= length, end < start or a negative end throws RangeError from new Array(negative). Docs cover only end exceeding the length.

**Why it matters:** Callers porting from native slice or computing indices dynamically get silently wrong arrays or crashes at the edges.

**Evidence notes:**
- `packages/core/src/array/slice/index.ts:lines 38-45` -- minY = Math.min(end, arr.length); new Array(minY - start); loop from i = start
- `apps/docs/content/docs/packages/core/array/slice.mdx:line 105` -- only documents end exceeding array length
- `packages/core/src/array/slice/index.test.ts:line 19` -- single in-range test, title copy-pasted from shift

### EM-163 · Array helper callbacks have inconsistent arity: every and some call...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/core/src/array/every/index.ts:line 40`, `packages/core/src/array/filter/index.ts:line 41`, `packages/core/src/array/map/index.ts:line 43`, `packages/core/src/types.ts:lines 61, 76, 92 and 108` (4 refs)

Array helper callbacks have inconsistent arity: every and some call comparator(x) with no index, filter/find/findIndex/findLast/findLastIndex and map pass (x, i), reduce and reduceRight pass (acc, x) with no index, and the Predicate and MapFn types declare idx as optional even though it is always supplied.

**Why it matters:** Swapping a predicate between filter and every, or passing a multi-argument function such as parseInt, behaves differently, and consumers must defend against an index that is never actually undefined.

**Evidence notes:**
- `packages/core/src/array/every/index.ts:line 40` -- comparator(arr[i]) without index
- `packages/core/src/array/filter/index.ts:line 41` -- predicate(arr[i], i)
- `packages/core/src/array/map/index.ts:line 43` -- map(arr[i], i)
- `packages/core/src/types.ts:lines 61, 76, 92 and 108` -- Comparator (x), Predicate (x, idx?), Accumulator (acc, x), MapFn (x, idx?)

### EM-164 · Several array helpers reuse native names with different edge...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/core/src/array/includes/index.ts:lines 14 and 38`, `packages/core/src/array/find/index.ts:line 46`, `packages/core/src/array/map/index.ts:lines 40-43` (3 refs)

Several array helpers reuse native names with different edge semantics: includes and indexOf use === (so NaN is never found), find and findLast return null rather than undefined (a stored null element is indistinguishable from not-found), and index-loop helpers such as map, push, unshift and reverse turn sparse-array holes into real undefined entries (map even invokes the callback on holes, verified in node).

**Why it matters:** Consumers who assume parity with Array.prototype behavior will mis-handle NaN, null elements and sparse input.

**Evidence notes:**
- `packages/core/src/array/includes/index.ts:lines 14 and 38` -- Uses strict equality: arr[i] === x
- `packages/core/src/array/find/index.ts:line 46` -- return null when nothing matches
- `packages/core/src/array/map/index.ts:lines 40-43` -- new Array(len) filled by index, calling the mapper on every index

### EM-166 · once sets its done flag only after fn returns, so a throwing fn is...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/core/src/utility/once/index.ts:lines 36-45`, `packages/core/src/utility/once/index.test.ts:lines 28-36`, `apps/docs/content/docs/packages/core/utility/once.mdx:lines 41 and 54-64` (3 refs)

once sets its done flag only after fn returns, so a throwing fn is retried on the next call and a re-entrant call from inside fn runs it again; the wrapper also discards fn's return value (typed void), so a promise or computed result from an initializer cannot be reused or awaited by later callers.

**Why it matters:** Using once for singleton or async initialization can run setup twice after an error or leave later callers with no result.

**Evidence notes:**
- `packages/core/src/utility/once/index.ts:lines 36-45` -- if (!done) { fn(...args); done = true; }
- `packages/core/src/utility/once/index.test.ts:lines 28-36` -- only asserts the side effect count, not throw, re-entry or return behavior
- `apps/docs/content/docs/packages/core/utility/once.mdx:lines 41 and 54-64` -- promotes once for initializeDatabase-style setup but lists only 'subsequent calls do nothing'

### EM-167 · uuid({path}) builds stable ids with v5(path.join('::'), namespace):...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/core/src/utility/uuid/index.ts:lines 63-66`, `packages/core/src/utility/uuid/index.test.ts:lines 24-47`, `apps/docs/content/docs/packages/core/utility/uuid.mdx:line 223` (3 refs)

uuid({path}) builds stable ids with v5(path.join('::'), namespace): different paths can collide (['a::b','c'] equals ['a','b::c']), 1, '1', undefined, null and '' segments collapse together (verified), the default namespace is the shared v5.URL namespace so any app using the same path gets the same id, and a non-UUID namespace string throws TypeError (the namespace type is branded but docs examples pass plain strings).

**Why it matters:** Stable ids derived from entity paths can collide or clash across apps, and a caller that computes an empty path silently gets a fresh random id each call.

**Evidence notes:**
- `packages/core/src/utility/uuid/index.ts:lines 63-66` -- namespace = v5.URL default; path.length ? v5(path.join('::'), namespace) : v4()
- `packages/core/src/utility/uuid/index.test.ts:lines 24-47` -- tests cover distinct paths and stable repeats only, no separator or type collisions
- `apps/docs/content/docs/packages/core/utility/uuid.mdx:line 223` -- documents deterministic v5 and the empty-path v4 fallback but not collisions or namespace validation

### EM-168 · autoCurry decides when to call fn using fn.length, so default or rest...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/core/src/composition/curry/index.ts:lines 45-55`, `apps/docs/content/docs/packages/core/composition/curry.mdx:line 107`, `packages/core/src/composition/curry/index.test.ts:line 19` (3 refs)

autoCurry decides when to call fn using fn.length, so default or rest parameters shrink the arity (autoCurry((a, b = 2) => a + b)(1) runs immediately) and a zero-arity function runs on the first call; the internal accumulator _args is also exposed as a public second parameter of the exported function.

**Why it matters:** Wrapping functions with defaults, rest args or bound functions yields premature or wrong calls, and the _args parameter is part of the public signature that must be kept stable.

**Evidence notes:**
- `packages/core/src/composition/curry/index.ts:lines 45-55` -- rest.length >= fn.length ? fn(...rest) : autoCurry(fn, rest); signature accepts _args
- `apps/docs/content/docs/packages/core/composition/curry.mdx:line 107` -- says it executes once all required arguments are provided, with no mention of fn.length
- `packages/core/src/composition/curry/index.test.ts:line 19` -- single test covering argument grouping only

### EM-169 · Performance of core helpers is assumed, not measured: compose copies...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/core/src/composition/compose/index.ts:line 157`, `packages/core/src/composition/pipe/index.ts:line 157`, `packages/predicates/src/is-not-in/index.ts:line 45`, `packages/core/tsdown.config.ts:line 20` (4 refs)

Performance of core helpers is assumed, not measured: compose copies and reverses the function list on every invocation and pipe re-destructures per call, the array helpers are hand-rolled loops, and there are no benchmark files in the package, although predicates builds on compose/andFn for per-item filtering.

**Why it matters:** Per-feature and per-frame callers pay hidden allocations, and nobody can tell whether the manual loops are intentional optimizations or safe to replace with native methods.

**Evidence notes:**
- `packages/core/src/composition/compose/index.ts:line 157` -- const [lastFn, ...restFns] = [...fns].reverse() inside the returned function
- `packages/core/src/composition/pipe/index.ts:line 157` -- const [firstFn, ...restFns] = fns inside the returned function
- `packages/predicates/src/is-not-in/index.ts:line 45` -- isNotIn = compose(not, isIn(array)), meant to be passed to Array.filter
- `packages/core/tsdown.config.ts:line 20` -- bench file pattern is reserved but no *.bench.* file exists in the package

### EM-170 · Several JSDoc examples and descriptions contradict the...

Confidence: CONFLICTING
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/core/src/array/shift/index.ts:lines 28-29`, `packages/core/src/array/unshift/index.ts:line 28`, `packages/core/src/object/lens/index.ts:lines 17 and 47-54`, `packages/core/src/safe-enum/safe-enum/index.ts:line 25`, `packages/core/src/logical/equality/index.ts:lines 14 and 33`, `packages/core/src/array/concat/index.ts:lines 17-18` (6 refs)

Several JSDoc examples and descriptions contradict the implementation: shift example shows a 4-element input yielding [1,[2,3,4,5]], unshift and some examples call push and every, the lens() examples use an uncurried (obj, value) setter while the Lens type is curried, the SafeEnum example imports from the non-existent @accelint-private/core/safe-enum, lookup's example calls tableLookup, concat's param descriptions are swapped, and equality is labelled XNOR though it is strict ===.

**Why it matters:** Copy-pasting editor-hover examples fails or misleads, and the XNOR label suggests truthiness semantics that equality does not have.

**Evidence notes:**
- `packages/core/src/array/shift/index.ts:lines 28-29` -- shift([1,2,3,4]) shown as [1, [2, 3, 4, 5]]
- `packages/core/src/array/unshift/index.ts:line 28` -- example calls push instead of unshift
- `packages/core/src/object/lens/index.ts:lines 17 and 47-54` -- LenseSet is (source) => (value) => T but examples use (person, name) => ...
- `packages/core/src/safe-enum/safe-enum/index.ts:line 25` -- import from '@accelint-private/core/safe-enum'
- `packages/core/src/logical/equality/index.ts:lines 14 and 33` -- described as Logical Equality (XNOR) but implemented as a === b
- `packages/core/src/array/concat/index.ts:lines 17-18` -- concatable and newValue descriptions are reversed

### EM-171 · The docs index does not match the core docs: apps/docs/.index.json...

Confidence: CONFLICTING
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `apps/docs/.index.json:lines 166-168`, `apps/docs/content/docs/packages/core/array/concat.mdx:file location`, `AGENTS.md:section Before making changes` (3 refs)

The docs index does not match the core docs: apps/docs/.index.json lists only 13 core sources, and none of their doc paths exist (they point at apps/docs/content/packages/core/... while the 49 real pages live under apps/docs/content/docs/packages/core/...), although AGENTS.md tells agents to consult the index before creating or moving docs.

**Why it matters:** Tooling or an agent trusting the index will create duplicate parallel core doc pages or miss 36 pages that already exist.

**Evidence notes:**
- `apps/docs/.index.json:lines 166-168` -- core concat entry has doc path apps/docs/content/packages/core/array/concat/index.mdx
- `apps/docs/content/docs/packages/core/array/concat.mdx:file location` -- actual page lives under content/docs/packages/core with no index folder
- `AGENTS.md:section Before making changes` -- check apps/docs/.index.json before creating or moving docs

### EM-172 · isBetween and isNotBetween normalise their bounds with...

Confidence: CONFLICTING
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/predicates/src/is-between/index.ts:line 41`, `packages/predicates/src/is-between/index.ts:line 26`, `apps/docs/content/docs/packages/predicates/is-between.mdx:line 109`, `packages/predicates/src/is-between/index.test.ts:lines 22-27` (4 refs)

isBetween and isNotBetween normalise their bounds with Array.prototype.sort() and no comparator, which orders numbers as strings, so tuples such as [2, 10] or [5, 100] become [10, 2] and [100, 5] and the range matches nothing (isNotBetween matches everything). The documented guarantee that bound order does not matter only holds when string order happens to equal numeric order, as in every docs example such as [0, 100] and [18, 28].

**Why it matters:** Any caller passing bounds with different digit counts (e.g. a 5 to 100 range) silently gets always-false or always-true results with no error, and a fix (adding a numeric comparator) changes observable behavior for existing callers.

**Evidence notes:**
- `packages/predicates/src/is-between/index.ts:line 41` -- const sorted = [...bounds].sort() as [number, number]; no comparator, default sort is lexicographic (verified in node: [2,10].sort() gives [10,2])
- `packages/predicates/src/is-between/index.ts:line 26` -- remarks claim 'Automatically sorts bounds, so order doesn't matter in the tuple'
- `apps/docs/content/docs/packages/predicates/is-between.mdx:line 109` -- states isBetween([100, 0]) and isBetween([0, 100]) are equivalent
- `packages/predicates/src/is-between/index.test.ts:lines 22-27` -- oracle repeats the same [...bounds].sort(), so the property test agrees with the bug; isNotBetween test lines 23-27 does the same

### EM-173 · The fast-check suites give less assurance than 1000 runs per property...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `packages/predicates/src/is-in/index.test.ts:lines 20-23`, `packages/predicates/src/is-like/index.test.ts:lines 24-27`, `packages/predicates/src/is-greater/index.test.ts:lines 19-20`, `packages/predicates/src/test.setup.ts:line 15`, `packages/predicates/node_modules/fast-check/lib/types/check/runner/configuration/Parameters.d.ts:lines 86 and 96` (5 refs)

The fast-check suites give less assurance than 1000 runs per property suggests. Most oracles re-implement the code under test (sort() for isBetween/isNotBetween, array.includes for isIn/isNotIn, new RegExp(pattern).test for isLike/isNotLike, === for isEqual); every numeric generator is fc.integer() (32-bit ints), so NaN, -0, Infinity, floats, strings, empty arrays and the RegExp-object branch of isLike are never generated; the global config sets numRuns 1000 with interruptAfterTimeLimit 5000 and no seed, and fast-check marks a time-interrupted run as success unless markInterruptAsFailure is set, so a slow CI machine can silently run fewer cases.

**Why it matters:** Green property tests and high coverage are not evidence that edge-input semantics are right; new owners must add example-based or differential tests for NaN, -0, floats, strings and boxed values before relying on them.

**Evidence notes:**
- `packages/predicates/src/is-in/index.test.ts:lines 20-23` -- fc.array(fc.integer()) and oracle array.includes(value), same call as the implementation
- `packages/predicates/src/is-like/index.test.ts:lines 24-27` -- pattern is always a generated string; oracle is new RegExp(pattern).test(input) mirroring the implementation
- `packages/predicates/src/is-greater/index.test.ts:lines 19-20` -- fc.integer() only; string-comparison branch (T extends number | string) untested
- `packages/predicates/src/test.setup.ts:line 15` -- fc.configureGlobal({ numRuns: 1000, interruptAfterTimeLimit: 5000 }), no seed, no markInterruptAsFailure
- `packages/predicates/node_modules/fast-check/lib/types/check/runner/configuration/Parameters.d.ts:lines 86 and 96` -- interrupted run is marked as success unless markInterruptAsFailure is true

### EM-174 · In the four does-start-with, does-not-start-with, does-end-with and...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `packages/predicates/src/does-start-with/index.test.ts:lines 17-18 and 22-26`, `packages/predicates/src/does-start-with/index.test.ts:lines 32-35`, `packages/predicates/src/does-end-with/index.test.ts:lines 17-26` (3 refs)

In the four does-start-with, does-not-start-with, does-end-with and does-not-end-with property tests the generators are bound in the wrong order: the first generator (16 chars) feeds the parameter named prefix and the second (4 chars) feeds input, so the needle is always longer than the haystack and the predicate is always false. The 1000 generated cases never reach the true branch; only the two hand-written examples (one positive, one negative) do.

**Why it matters:** The does* family looks property-tested but effectively relies on two examples each, so a regression in affix handling could pass CI.

**Evidence notes:**
- `packages/predicates/src/does-start-with/index.test.ts:lines 17-18 and 22-26` -- STRING_GEN 16 chars bound to prefix, TESTER_GEN 4 chars bound to input; oracle input.startsWith(prefix)
- `packages/predicates/src/does-start-with/index.test.ts:lines 32-35` -- only manual examples b7a7 against b7a70c6346b5 and 471aead1ae80 exercise a true or realistic case
- `packages/predicates/src/does-end-with/index.test.ts:lines 17-26` -- same generator order and sizes

### EM-175 · Equality semantics are inconsistent across sibling predicates and the...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/predicates/src/is-in/index.ts:lines 22-24 and 46`, `apps/docs/content/docs/packages/predicates/is-not-in.mdx:line 107`, `packages/core/src/logical/equality/index.ts:line 33`, `packages/predicates/src/is-not-between/index.ts:lines 40-41` (4 refs)

Equality semantics are inconsistent across sibling predicates and the docs call them all strict equality: isEqual and isNotEqual use === (so NaN never equals NaN), but isIn and isNotIn use Array.prototype.includes, which uses SameValueZero, so isIn([NaN])(NaN) is true and isNotIn([NaN])(NaN) is false. Ordered comparisons (isGreater, isLesser and their Equal variants) are all false for NaN, which makes isNotBetween(NaN) true, i.e. NaN is treated as an outlier. None of this is documented or tested.

**Why it matters:** Filtering data that can contain NaN gives different answers depending on whether isEqual or isIn is used, and the docs promise === everywhere.

**Evidence notes:**
- `packages/predicates/src/is-in/index.ts:lines 22-24 and 46` -- docs say 'Uses strict equality (===)' but implementation is array.includes(value) (verified in node: [NaN].includes(NaN) is true)
- `apps/docs/content/docs/packages/predicates/is-not-in.mdx:line 107` -- says includes() 'uses strict equality (===)'
- `packages/core/src/logical/equality/index.ts:line 33` -- equality = (a) => (b) => a === b, backing isEqual and isNotEqual
- `packages/predicates/src/is-not-between/index.ts:lines 40-41` -- compose(not, isBetween(bounds)), so NaN (false from every comparison) becomes true

### EM-176 · isNumeric and isFiniteNumeric are declared as type guards (val is...

Confidence: CONFLICTING
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/predicates/src/is-number/index.ts:lines 61-65 and 80-90`, `apps/docs/content/docs/packages/predicates/is-number.mdx:lines 170 and 227`, `packages/predicates/src/is-number/index.test.ts:lines 31-36` (3 refs)

isNumeric and isFiniteNumeric are declared as type guards (val is number) but return true for numeric strings, so TypeScript narrows a string such as '42' to number in the true branch. The docs describe them as 'Type guard narrowing to number' and in the same sentence say they accept numeric strings.

**Why it matters:** Consumers who trust the narrowing can call number methods on a string at runtime with no compile error, and changing the signature to a plain boolean is a semver-visible change.

**Evidence notes:**
- `packages/predicates/src/is-number/index.ts:lines 61-65 and 80-90` -- isFiniteNumeric and isNumeric return val is number while parsing strings and returning true for them
- `apps/docs/content/docs/packages/predicates/is-number.mdx:lines 170 and 227` -- 'Type guard narrowing to number. Accepts numeric strings'
- `packages/predicates/src/is-number/index.test.ts:lines 31-36` -- table expects isNumeric and isFiniteNumeric true for '-1', '0xFF', '05' strings

### EM-177 · Boxed primitives and cross-realm values are handled inconsistently...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/predicates/src/is-number/index.ts:lines 29 and 45`, `packages/predicates/src/is-string/index.ts:line 30`, `packages/predicates/src/is-string/index.test.ts:lines 17-23`, `packages/predicates/src/is-number/index.test.ts:lines 21-60` (4 refs)

Boxed primitives and cross-realm values are handled inconsistently and are untested: isNumber and isString accept boxed Number and String via instanceof, but isFiniteNumber uses Number.isFinite so isFiniteNumber(new Number(1)) is false while isNumber(new Number(1)) is true, and instanceof fails for objects from another realm (iframe, vm context) so those are rejected. isString has no positive test at all (its suite only checks non-string fixtures), and -0, empty string and null-prototype objects are not covered in is-number or is-string.

**Why it matters:** Code that mixes isNumber and isFiniteNumber on values from wrappers or other frames will see contradictory results, and the isString JSDoc promise that String objects return true is unverified by any test.

**Evidence notes:**
- `packages/predicates/src/is-number/index.ts:lines 29 and 45` -- isNumber uses typeof or instanceof Number; isFiniteNumber is Number.isFinite(val) (verified in node: Number.isFinite(new Number(1)) is false)
- `packages/predicates/src/is-string/index.ts:line 30` -- typeof val === 'string' || val instanceof String
- `packages/predicates/src/is-string/index.test.ts:lines 17-23` -- only it.each over nonStringPairs asserting falsy; no assertion that any string, primitive or boxed, returns true
- `packages/predicates/src/is-number/index.test.ts:lines 21-60` -- table has no boxed Number, -0, or cross-realm row

### EM-178 · isFiniteNumeric and isNumeric validate strings with parseFloat, which...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/predicates/src/is-number/index.ts:line 62`, `packages/predicates/src/is-number/index.test.ts:lines 69-80`, `packages/predicates/README.md:line 468`, `packages/predicates/src/is-number/index.ts:lines 71-90` (4 refs)

isFiniteNumeric and isNumeric validate strings with parseFloat, which accepts any numeric prefix, so '7.2abc', '5px' and '0xFF' (parsed as 0) all pass; the only record is a NOTE comment in a test. The README's own config-parsing recipe pairs isFiniteNumeric with Number(...), which is strict, so '8080abc' passes the check and then becomes NaN, and '0xFF' becomes 255. Separately isNumeric('1e999') is false although its docs say strings that parse to infinities are included.

**Why it matters:** Config and form validation built on these helpers can accept malformed input that later parses to NaN or a different value than the validator saw.

**Evidence notes:**
- `packages/predicates/src/is-number/index.ts:line 62` -- const parsed = isString(val) ? Number.parseFloat(val as string) : val
- `packages/predicates/src/is-number/index.test.ts:lines 69-80` -- NOTE: these differ from it.each testing above; parseFloat will convert value to 7.2 just fine
- `packages/predicates/README.md:line 468` -- port: isFiniteNumeric(config.PORT) ? Number(config.PORT) : 3000 (Number('8080abc') is NaN)
- `packages/predicates/src/is-number/index.ts:lines 71-90` -- isNumeric only whitelists the literal strings Infinity, -Infinity, NaN, so a string like 1e999 parses to Infinity but returns false

### EM-179 · The is-noyes helpers stringify any input with a template literal and...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/predicates/src/is-noyes/index.ts:lines 18-27`, `packages/predicates/src/is-noyes/index.test.ts:lines 31-32 and 36-44` (2 refs)

The is-noyes helpers stringify any input with a template literal and match it against fixed word lists, which has unstated consequences: arrays, -0 and 0n coerce silently ([] and [null] become '' so isFalse([]) and isAnyFalsy([]) are true, -0 is '0'), while Symbol values and null-prototype objects throw TypeError because they cannot be stringified, despite the boolean-returning contract. The false-word list also includes 'nan', 'null' and 'undefined' as text.

**Why it matters:** Passing arbitrary user or config objects can throw or classify empty arrays as 'false', which matters because isTrue and isAnyTruthy are advertised for config parsing.

**Evidence notes:**
- `packages/predicates/src/is-noyes/index.ts:lines 18-27` -- listFalse = ['', '0', 'false', 'nan', 'null', 'undefined']; test = list.includes(`${val}`.trim().toLowerCase())
- `packages/predicates/src/is-noyes/index.test.ts:lines 31-32 and 36-44` -- fixtures cover 0, '', null, undefined, NaN and strings; {} and [] appear only in isTrue's negative list, never for isFalse; no Symbol, null-prototype, -0 or BigInt case

### EM-180 · The published JSDoc for isTrue says isTrue('yes') returns true, but...

Confidence: CONFLICTING
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/predicates/src/is-noyes/index.ts:lines 19 and 228`, `apps/docs/content/docs/packages/predicates/is-noyes.mdx:line 80` (2 refs)

The published JSDoc for isTrue says isTrue('yes') returns true, but the implementation only accepts '1' and 'true' (yes belongs to isYes), the unit tests never assert it, and the docs site states isTrue('yes') is false.

**Why it matters:** TypeDoc output generated from the source comment teaches the wrong behavior, and the spec for what counts as 'true' has two conflicting statements.

**Evidence notes:**
- `packages/predicates/src/is-noyes/index.ts:lines 19 and 228` -- listTrue = ['1', 'true'] versus example comment isTrue('yes'); // true
- `apps/docs/content/docs/packages/predicates/is-noyes.mdx:line 80` -- isTrue('yes'); // false (use isYes for this)

### EM-181 · isLike is documented as a pure function but is stateful and can...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/predicates/src/is-like/index.ts:lines 20 and 48`, `packages/predicates/src/is-like/index.test.ts:lines 21-30`, `packages/predicates/src/does-start-with/index.ts:line 35` (3 refs)

isLike is documented as a pure function but is stateful and can throw: a RegExp argument with the g or y flag keeps lastIndex between calls, so reusing it in filter alternates results (verified in node: four 'a' inputs against /a/g return two matches); a string pattern is compiled with new RegExp on every call and an invalid pattern throws SyntaxError at call time, not at factory time; and a non-string input is coerced (undefined matches /undefined/) while the does* predicates throw TypeError on null input.

**Why it matters:** Callers who share a global-flag regex across array filters get intermittent wrong answers, and invalid user-supplied patterns surface as exceptions inside what is documented as a boolean predicate.

**Evidence notes:**
- `packages/predicates/src/is-like/index.ts:lines 20 and 48` -- 'Pure function with no side effects' versus (pattern instanceof RegExp ? pattern : new RegExp(pattern)).test(input)
- `packages/predicates/src/is-like/index.test.ts:lines 21-30` -- only string patterns generated from simple word regexes; no g/y flag, invalid pattern, or non-string input case
- `packages/predicates/src/does-start-with/index.ts:line 35` -- input.startsWith(prefix) with no guard, throws on null or undefined

### EM-182 · isWorker and isSharedWorker evaluate val instanceof Worker and val...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/predicates/src/is-worker/index.ts:lines 30 and 50`, `packages/predicates/src/is-worker/index.test.ts:lines 13-15`, `packages/predicates/package.json:engines and sideEffects fields` (3 refs)

isWorker and isSharedWorker evaluate val instanceof Worker and val instanceof SharedWorker against browser globals with no typeof guard, so they throw ReferenceError in environments where the global does not exist (Node and other non-DOM runtimes the package targets with engines node >=22, and any runtime without SharedWorker). Tests only pass because @vitest/web-worker polyfills both globals.

**Why it matters:** Importing the package barrel is safe but calling these predicates during SSR, in Node tests or in a runtime without SharedWorker crashes instead of returning false.

**Evidence notes:**
- `packages/predicates/src/is-worker/index.ts:lines 30 and 50` -- return val instanceof Worker; return val instanceof SharedWorker; no environment check
- `packages/predicates/src/is-worker/index.test.ts:lines 13-15` -- imports '@vitest/web-worker' to supply Worker and SharedWorker under the no-DOM vitest config
- `packages/predicates/package.json:engines and sideEffects fields` -- node >=22 declared; nothing documents a browser-only requirement

### EM-183 · Which predicates act as TypeScript type guards is decided by compiler...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/predicates/src/is-string/index.ts:line 29`, `packages/predicates/src/is-something/index.ts:line 37`, `packages/predicates/dist/is-string/index.d.ts:line 18`, `apps/docs/content/docs/packages/predicates/is-string.mdx:line 27`, `apps/docs/content/docs/packages/predicates/is-something.mdx:lines 67-83` (5 refs)

Which predicates act as TypeScript type guards is decided by compiler inference, not by declared signatures, and the docs disagree with the emitted types. isString, isNothing, isWorker and isSharedWorker have no explicit 'val is T' in source, so the built d.ts relies on TS 5.5+ inferred predicates (isString emits val is string | String while its docs say val is string; isWorker emits val is Worker while its docs say boolean); isSomething is compose(not, isNothing) and emits plain boolean, so it never narrows even though its docs page has a 'Type narrowing' example.

**Why it matters:** A refactor or compiler upgrade can silently change consumer-visible narrowing (a semver surprise), and consumers expecting isSomething to narrow out null get no help.

**Evidence notes:**
- `packages/predicates/src/is-string/index.ts:line 29` -- export function isString(val: unknown) with no return type predicate
- `packages/predicates/src/is-something/index.ts:line 37` -- export const isSomething = compose(not, isNothing)
- `packages/predicates/dist/is-string/index.d.ts:line 18` -- local build output declares isString(val: unknown): val is string | String; dist/is-something/index.d.ts line 23 declares (val: unknown) => boolean; dist/is-nothing/index.d.ts line 23 declares val is null | undefined
- `apps/docs/content/docs/packages/predicates/is-string.mdx:line 27` -- documents function isString(val: unknown): val is string
- `apps/docs/content/docs/packages/predicates/is-something.mdx:lines 67-83` -- 'Type narrowing for optional properties' example uses isSomething but the function returns boolean

### EM-185 · Five exported predicates have no test file at all: is-bbox,...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `packages/predicates/src/is-latitude/index.ts:directory listing`, `packages/predicates/src/is-latitude/index.ts:lines 15 and 40-42` (2 refs)

Five exported predicates have no test file at all: is-bbox, is-latitude, is-longitude, is-nothing and is-something. The geospatial validators therefore have no executable record of their boundary behavior (inclusive plus or minus 90 and 180, -0, NaN, Infinity, boxed numbers).

**Why it matters:** Changes to coordinate validation, which feeds map input handling, ship with no regression net, and AGENTS.md asks for strong edge-case coverage when predicate behavior changes.

**Evidence notes:**
- `packages/predicates/src/is-latitude/index.ts:directory listing` -- only index.ts present; likewise is-longitude, is-bbox, is-nothing, is-something contain no index.test.ts
- `packages/predicates/src/is-latitude/index.ts:lines 15 and 40-42` -- MAX_ABSOLUTE_VALUE = 90; abs >= 0 && abs <= 90 after isFiniteNumber

### EM-186 · isLatitude and isLongitude hard-code the closed ranges [-90, 90] and...

Confidence: INFERRED
Category: business-scope
Severity: medium
First seen: 2026-12-03
Evidence: `packages/predicates/src/is-longitude/index.ts:lines 15 and 40-42`, `packages/map-toolkit/src/cursor-coordinates/format-coordinate.ts:lines 40-48`, `packages/predicates/src/is-bbox/index.ts:line 26` (3 refs)

isLatitude and isLongitude hard-code the closed ranges [-90, 90] and [-180, 180] in degrees and reject any unnormalised longitude (isLongitude(190) is false). Elsewhere in the repo longitudes are routinely unwrapped and then normalised with math.wrap (190 becomes -170), and 180 and -180 are both accepted so the antimeridian is ambiguous; the predicates also take no stance on lon/lat versus lat/lon order for isBbox beyond a JSDoc comment.

**Why it matters:** Validating a pan or drag result before normalising it rejects legitimate wrapped-world longitudes, so call order matters and is not documented.

**Evidence notes:**
- `packages/predicates/src/is-longitude/index.ts:lines 15 and 40-42` -- MAX_ABSOLUTE_VALUE = 180; abs <= 180; JSDoc 'Assumes degrees as the unit of measure'
- `packages/map-toolkit/src/cursor-coordinates/format-coordinate.ts:lines 40-48` -- normalizeLongitude(190) returns -170 via wrap(-MAX_LONGITUDE, MAX_LONGITUDE, lon), showing out-of-range longitudes occur
- `packages/predicates/src/is-bbox/index.ts:line 26` -- bbox order (minLon, minLat, maxLon, maxLat) appears only in a code comment

### EM-187 · Benchmarks are not part of any automated check and one does not test...

Confidence: INFERRED
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `packages/predicates/src/is-noyes/index.bench.ts:lines 13-40`, `turbo.json:lines 56-58`, `packages/math/package.json:scripts bench entry` (3 refs)

Benchmarks are not part of any automated check and one does not test shipped code. Every package defines a bench script and root turbo has a bench task, but no CI workflow runs it; math and constants have no *.bench.ts files at all; and is-noyes/index.bench.ts imports only vitest and times inline re-implementations (regex, array lookup, cached literals), never the real is-noyes module, so it records a design choice rather than detecting regressions.

**Why it matters:** Performance claims for predicates (the repo treats hot paths as sensitive) cannot be reproduced from CI, and a slowdown in is-noyes would go unnoticed.

**Evidence notes:**
- `packages/predicates/src/is-noyes/index.bench.ts:lines 13-40` -- only import is { bench, describe } from 'vitest'; benchmarks locally defined isTrue/isFalse variants
- `turbo.json:lines 56-58` -- bench task exists with dependsOn ^build; no workflow under .github/workflows references bench
- `packages/math/package.json:scripts bench entry` -- bench script present although no bench file exists in math/src or constants/src

### EM-188 · The color validators disagree on what a valid value is and the shared...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/constants/src/color/index.ts:lines 17-27`, `packages/predicates/src/is-css-rgba-string/index.test.ts:line 30`, `packages/predicates/src/is-valid-255-channel/index.ts:line 20` (3 refs)

The color validators disagree on what a valid value is and the shared regexes are narrower than CSS. isCssRgbaString accepts rgb(256, 128, 64) and rgb(255, 128, 64, 2) (the test says 'Regex doesn't validate value ranges') while isCssRgbaObject, isRgba255Tuple and isValid255Channel enforce 0-255; the regexes reject valid CSS such as rgba(0,0,0,.5), negative numbers and the none keyword; and HEX_REGEX makes the hash optional, so plain words and digits such as 'cafe', 'decade' or '2024' pass isHexColor.

**Why it matters:** Code that treats isCssRgbaString or isHexColor as 'safe to pass to a renderer' can accept out-of-range or non-color text, and valid CSS written with a leading-dot alpha is rejected.

**Evidence notes:**
- `packages/constants/src/color/index.ts:lines 17-27` -- numeric parts are (\d+(?:\.\d+)?%?) with no range check and no leading-dot decimals; HEX_REGEX has an optional # (verified in node: rgba(0,0,0,.5) is rejected, 2024 and cafe match)
- `packages/predicates/src/is-css-rgba-string/index.test.ts:line 30` -- ['rgb(256, 128, 64)', true], // Regex doesn't validate value ranges
- `packages/predicates/src/is-valid-255-channel/index.ts:line 20` -- Number.isFinite(n) && n >= 0 && n <= 255, used by isCssRgbaObject and isRgba255Tuple

### EM-190 · DEFAULT_COORDINATE is an ordinary mutable number[] holding [NaN, NaN]...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/constants/src/coordinates/index.ts:line 18`, `apps/docs/content/docs/packages/constants/coordinates.mdx:lines 28, 46-49 and 75-80`, `packages/constants/README.md:lines 89-93 DEFAULT_COORDINATE section` (3 refs)

DEFAULT_COORDINATE is an ordinary mutable number[] holding [NaN, NaN] (no as const, no freeze), shared by reference to every importer, while the docs site declares it a [number, number] tuple and shows it assigned to a [number, number] field and used as React state. In-place mutation by any consumer would corrupt the default for all others, and nothing in the repo's packages currently imports it, so no code path exercises it. Coordinate order is not stated (the docs geolocation example resolves [latitude, longitude]).

**Why it matters:** The documented examples do not typecheck against the shipped type, and a shared mutable default is a latent cross-component bug if any layer or store mutates it.

**Evidence notes:**
- `packages/constants/src/coordinates/index.ts:line 18` -- export const DEFAULT_COORDINATE = [Number.NaN, Number.NaN]; (inferred type number[])
- `apps/docs/content/docs/packages/constants/coordinates.mdx:lines 28, 46-49 and 75-80` -- documents const DEFAULT_COORDINATE: [number, number]; assigns to center: [number, number]; resolves [position.coords.latitude, position.coords.longitude]
- `packages/constants/README.md:lines 89-93 DEFAULT_COORDINATE section` -- says 'Default empty coordinate value [NaN, NaN]' with no mention of mutability or order

### EM-191 · METERS_PER_UNIT hard-codes the international definitions (nautical...

Confidence: INFERRED
Category: business-scope
Severity: medium
First seen: 2026-12-03
Evidence: `packages/constants/src/units/index.ts:lines 44 and 61-67`, `node_modules/.pnpm/@turf+helpers@7.3.1/node_modules/@turf/helpers/dist/esm/index.js:lines 2-16`, `packages/constants/README.md:line 125`, `packages/formatters/src/bearing/index.ts:lines 59-63` (4 refs)

METERS_PER_UNIT hard-codes the international definitions (nautical mile 1852 m, statute mile 1609.344 m, foot 0.3048 m) with no source cited in code; US survey mile and foot differ by about 2 ppm. The JSDoc calls the unit names 'Turf.js-compatible', but the numeric factors are not Turf's: Turf's feet factor is earthRadius * 3.28084 (a rounded constant, about 3e-8 relative difference from 1/0.3048). The README calls the factors 'Exact'. Consumers (formatters bearing/distance, map-toolkit viewport scale text) divide by these values directly.

**Why it matters:** Anyone mixing these displayed distances with Turf-computed values, or needing US survey units for surveying or legal output, will see small unexplained discrepancies.

**Evidence notes:**
- `packages/constants/src/units/index.ts:lines 44 and 61-67` -- 'Turf.js-compatible unit names'; kilometers 1000, meters 1, nauticalmiles 1852, miles 1609.344, feet 0.3048, no citation
- `node_modules/.pnpm/@turf+helpers@7.3.1/node_modules/@turf/helpers/dist/esm/index.js:lines 2-16` -- earthRadius = 6371008.8; feet: earthRadius * 3.28084; miles: earthRadius / 1609.344; nauticalmiles: earthRadius / 1852
- `packages/constants/README.md:line 125` -- 'Exact number of meters in one of each unit'
- `packages/formatters/src/bearing/index.ts:lines 59-63` -- round(1, meters / METERS_PER_UNIT[unit]) consumes the table directly

### EM-192 · random and randomInt do not honor their documented inclusive bounds....

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/math/src/random/index.ts:line 36`, `packages/math/src/random/index.ts:lines 57-65`, `packages/math/README.md:lines 39-41 Random section`, `packages/math/src/random/index.test.ts:lines 25-34 and 69-77` (4 refs)

random and randomInt do not honor their documented inclusive bounds. random computes Math.random() * (max - min + Number.EPSILON) + min; adding EPSILON is a no-op for any range of 2 or more (10 + Number.EPSILON === 10), so max is effectively exclusive there, and random(0, 0) can return a tiny nonzero value (the test uses toBeCloseTo for that reason). randomInt only validates min > max, so when no integer lies in the range (randomInt(0.2, 0.8)) it returns ceil(min) = 1, which is above max.

**Why it matters:** Callers relying on the documented inclusive upper bound or on an in-range integer get off-by-one or out-of-range values, and random is not seedable (Math.random) so such cases are hard to reproduce.

**Evidence notes:**
- `packages/math/src/random/index.ts:line 36` -- return Math.random() * (max - min + Number.EPSILON) + min;
- `packages/math/src/random/index.ts:lines 57-65` -- minCeil = Math.ceil(min); maxFloor = Math.floor(max); returns floor(random * (maxFloor - minCeil + 1) + minCeil); verified in node randomInt(0.2, 0.8) returns 1
- `packages/math/README.md:lines 39-41 Random section` -- 'Generate a random number within the given bounds (inclusive)'
- `packages/math/src/random/index.test.ts:lines 25-34 and 69-77` -- min equals max cases use toBeCloseTo; floating boundary test only covers 0.5 to 10.5; no max-reachability or empty-integer-range test

### EM-193 · round is Math.round(value * 10**precision) / 10**precision, so it...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/math/src/round/index.ts:lines 30-37`, `packages/math/src/round/index.test.ts:lines 17-47`, `packages/formatters/src/bearing/index.ts:lines 53 and 63` (3 refs)

round is Math.round(value * 10**precision) / 10**precision, so it inherits binary floating-point and Math.round tie behavior that no doc or test records: round(2, 1.005) returns 1, ties go toward +Infinity (round(-2, -150) is -100 but round(-2, 150) is 200), round(2, 1e308) overflows to Infinity, and precision of 400 or -400 yields NaN (Infinity/Infinity or 0/0). Only positive 1.2345 and 12345.6789 are tested.

**Why it matters:** Displayed bearings and distances use this helper, so tie and representation behavior shows up in user-visible numbers and in tests that compare against decimal expectations.

**Evidence notes:**
- `packages/math/src/round/index.ts:lines 30-37` -- Number.isInteger(precision) is the only guard; multiplier = 10 ** precision; Math.round(value * multiplier) / multiplier
- `packages/math/src/round/index.test.ts:lines 17-47` -- cases limited to two positive values at precisions 5 to -5; no negatives, ties, large magnitudes or extreme precision
- `packages/formatters/src/bearing/index.ts:lines 53 and 63` -- wrap(0, 360, round(0, degrees)) and round(1, meters / METERS_PER_UNIT[unit]) rely on this behavior for displayed values

### EM-194 · The math helpers validate argument order only and never finiteness,...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/math/src/clamp/index.ts:lines 31-44`, `packages/math/src/wrap/index.ts:lines 44-52`, `packages/math/ARCHITECTURE.md:line 129`, `packages/map-toolkit/src/camera/store.ts:line 226` (4 refs)

The math helpers validate argument order only and never finiteness, so NaN and Infinity propagate silently: clamp(0, 1, NaN) returns NaN, clamp with a NaN bound returns the value unclamped, wrap(0, 360, NaN) and wrap(0, Infinity, 5) return NaN, and the three clamp tests and the wrap table contain no non-finite case. The package ARCHITECTURE nonetheless lists 'input guardrails through explicit argument validation' as a security practice.

**Why it matters:** A NaN coming from a bad gesture or parse step flows through camera, bearing and longitude normalisation without any error, and the README does not warn callers to pre-validate.

**Evidence notes:**
- `packages/math/src/clamp/index.ts:lines 31-44` -- throws only when min > max; comparisons with NaN are false so NaN falls through
- `packages/math/src/wrap/index.ts:lines 44-52` -- throws only when min >= max; ((value - min) % range + range) % range + min yields NaN for non-finite inputs (verified in node)
- `packages/math/ARCHITECTURE.md:line 129` -- Key Security Tools / Practices: Input guardrails through explicit argument validation in helpers
- `packages/map-toolkit/src/camera/store.ts:line 226` -- pitch: clamp(0, MAX_PITCH, partial?.pitch ?? 60) shows clamp applied to optional user-driven state

### EM-195 · The math package ARCHITECTURE has drifted from the code: its...

Confidence: CONFLICTING
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `packages/math/ARCHITECTURE.md:lines 14-17 and 41`, `packages/math/src/index.ts:line 20`, `packages/math/README.md:lines 80-82 Wrap section` (3 refs)

The math package ARCHITECTURE has drifted from the code: its project-structure tree, diagram, component descriptions and glossary list only clamp, random and round, but src/wrap exists, is exported from the root barrel and the exports map, is documented in the README, and is imported by formatters, map-toolkit and design-toolkit. Its header date (2026-09-10) does not reflect the wrap addition.

**Why it matters:** Agents and engineers who follow ARCHITECTURE.md as the map of this package will miss the module used for angle and longitude normalisation across three consuming packages.

**Evidence notes:**
- `packages/math/ARCHITECTURE.md:lines 14-17 and 41` -- tree lists clamp, random, round and index.ts; diagram line 41 shows clamp random round only
- `packages/math/src/index.ts:line 20` -- export { wrap } from './wrap';
- `packages/math/README.md:lines 80-82 Wrap section` -- documents wrap(min, max, value) as half-open [min, max)

### EM-199 · The validator checks shape only: numeric metadata fields (minZoom,...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/dataset/src/validation.ts:lines 76-96 and 110-125`, `packages/dataset/src/types/datasets.ts:lines 407-408`, `packages/dataset/src/types/datasets.ts:line 565`, `packages/dataset/src/validation.test.ts:line 42` (4 refs)

The validator checks shape only: numeric metadata fields (minZoom, maxZoom, maxRequests, refetchInterval, batchSize) are bare z.number() with no range, integer, or ordering checks, and nothing cross-checks defaultFields, geometryProperty, idProperty, or presentationTypes keys against fields, or serviceType against dataType, even though the types document such constraints.

**Why it matters:** Config that is structurally valid but semantically broken (negative request limits, minZoom above maxZoom, defaultFields naming nonexistent fields, ARROW over VTS) passes the validator and fails later inside map or service code.

**Evidence notes:**
- `packages/dataset/src/validation.ts:lines 76-96 and 110-125` -- metadata and dataset schemas are flat z.object definitions with no refine or superRefine
- `packages/dataset/src/types/datasets.ts:lines 407-408` -- maxRequests documented as @minimum 1 and @defaultValue 6
- `packages/dataset/src/types/datasets.ts:line 565` -- dataType documented as 'Must be compatible with the specified serviceType'
- `packages/dataset/src/validation.test.ts:line 42` -- shared fixture uses maxRequests: -1 and is expected to validate without throwing

### EM-201 · validateDatasetConfig returns a re-parsed copy built from default...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/dataset/src/validation.ts:lines 57, 76, 110`, `packages/dataset/README.md:lines 198-199` (2 refs)

validateDatasetConfig returns a re-parsed copy built from default z.object schemas (no passthrough or strict), so unknown keys on the dataset, fields, and metadata objects are silently stripped; the README example assigns the validated result but then keeps reading the original config.

**Why it matters:** Any extra property a consumer attaches to a dataset or its metadata disappears after validation without an error, and only vendorParams keeps arbitrary keys.

**Evidence notes:**
- `packages/dataset/src/validation.ts:lines 57, 76, 110` -- fieldSchema, metadataSchema, and anyDatasetSchema are plain z.object calls; schema.parse output is returned at line 156
- `packages/dataset/README.md:lines 198-199` -- const validated = validateDatasetConfig(config); then datasetVisible(config) uses the unvalidated object

### EM-202 · validateSchema flattens failures into a plain Error whose message is...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/dataset/src/validation.ts:lines 153-172`, `packages/dataset/src/validation.test.ts:lines 364-413`, `packages/dataset/package.json:peerDependencies block` (3 refs)

validateSchema flattens failures into a plain Error whose message is newline-joined 'path: message' text and discards the ZodError (no cause or issues), and it does so only when the thrown error is instanceof the package's own zod import, so a consumer on a different zod copy or major gets the raw error shape instead.

**Why it matters:** Programmatic error handling (mapping failures to form fields or telemetry) must parse message text, and error handling breaks silently if zod is duplicated in a consumer's dependency tree.

**Evidence notes:**
- `packages/dataset/src/validation.ts:lines 153-172` -- catch branch checks error instanceof z.ZodError, builds a string, throws new Error(...); other errors are rethrown unchanged
- `packages/dataset/src/validation.test.ts:lines 364-413` -- tests assert message text and that non-Zod errors are rethrown; no test covers a foreign zod instance
- `packages/dataset/package.json:peerDependencies block` -- zod ^4.1.12 is a peer dependency, so the consumer's zod copy supplies the schema errors

### EM-203 · Lens getters assume pre-validated input: composed lenses ending in...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/dataset/src/lenses.ts:lines 496-497 and 541-542`, `packages/dataset/src/lenses.ts:lines 508-509`, `packages/dataset/src/lenses.test.ts:line 725`, `packages/core/src/object/property/index.ts:lines 34-39 and 67-72` (4 refs)

Lens getters assume pre-validated input: composed lenses ending in strict leaf lenses (datasetTable, datasetDefaultFields) throw TypeError when metadata is missing while optional ones silently return undefined, and datasetIdProperty and datasetGeometryProperty cast string-or-undefined to keyof T, so the idProperty accessor returns undefined at runtime despite a return type that excludes it.

**Why it matters:** Callers indexing features with the returned key can silently use undefined as a property name, and unvalidated datasets fail in inconsistent ways depending on which accessor they hit.

**Evidence notes:**
- `packages/dataset/src/lenses.ts:lines 496-497 and 541-542` -- datasetIdProperty and datasetGeometryProperty cast the lens result 'as keyof T'
- `packages/dataset/src/lenses.ts:lines 508-509` -- geometryProperty is required in the schema but read through lensOptionalProp
- `packages/dataset/src/lenses.test.ts:line 725` -- datasetIdProperty test 'should return undefined when not present' asserts undefined for a typed keyof T result
- `packages/core/src/object/property/index.ts:lines 34-39 and 67-72` -- property uses obj[prop] (throws on undefined obj) while optionalProperty uses obj?.[prop]

### EM-204 · Defaults documented on the types (positionFormat 'XY', maxRequests 6,...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/dataset/src/types/datasets.ts:lines 393, 408, 446, 463`, `packages/dataset/src/validation.ts:lines 88-95`, `packages/dataset/src/lenses.ts:lines 697-701` (3 refs)

Defaults documented on the types (positionFormat 'XY', maxRequests 6, batchSize 10000, filterDialect 'cql') are not applied by the schema or the lenses, which return undefined; consumers must re-implement them, and the JSDoc examples do so with || (which also overrides a legitimate 0).

**Why it matters:** Different consumers can apply different defaults to the same dataset, and a 0 value is silently replaced.

**Evidence notes:**
- `packages/dataset/src/types/datasets.ts:lines 393, 408, 446, 463` -- @defaultValue tags for positionFormat, maxRequests, batchSize, filterDialect
- `packages/dataset/src/validation.ts:lines 88-95` -- optional fields use .optional() with no .default(...)
- `packages/dataset/src/lenses.ts:lines 697-701` -- example computes 'const limit = maxReq || 6' in the consumer

### EM-208 · zxyToBbox hard-codes slippy-map XYZ addressing (y=0 at the north...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/converters/src/zxy-to-bbox/index.ts:lines 26-34 and 52-61`, `packages/converters/README.md:line 113`, `packages/converters/src/zxy-to-bbox/index.test.ts:lines 58-89` (3 refs)

zxyToBbox hard-codes slippy-map XYZ addressing (y=0 at the north edge, Web Mercator) with no TMS y-flip option and does no validation of zoom or tile indices, so TMS tiles come out mirrored north-south and out-of-range or fractional x/y/z produce wrong coordinates (for example x=5 at z=2 gives longitudes 270 to 360) instead of an error.

**Why it matters:** Tiles sourced from TMS services (bottom-origin y) or from wrapped map coordinates yield plausible-looking but wrong bounding boxes.

**Evidence notes:**
- `packages/converters/src/zxy-to-bbox/index.ts:lines 26-34 and 52-61` -- tileToLon and tileToLat use y counted from the top with no range checks or TMS handling
- `packages/converters/README.md:line 113` -- states it follows the OpenStreetMap Slippy Map tile naming convention, nothing about TMS or valid ranges
- `packages/converters/src/zxy-to-bbox/index.test.ts:lines 58-89` -- edge-case tests cover only in-range tiles; the z=10 case asserts toBeDefined and length

### EM-210 · Color converters have no consistent validation or rounding policy:...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/converters/src/hex/index.ts:lines 28-30 and 137-140`, `packages/converters/src/glsl/index.ts:lines 46-51 and 73-78`, `packages/converters/src/css-rgba/index.ts:lines 56, 216, 284`, `packages/converters/src/hex/index.test.ts:lines 54-80` (4 refs)

Color converters have no consistent validation or rounding policy: rgba255TupleToHex does no range or integer checks (numberToHex(256) yields '0', -1 yields 'F', 127.6 truncates to '7F', giving malformed or short hex), rgba255TupleToGlsl neither clamps nor rounds while glslToRgba255Tuple does both, and the CSS tuple and object parsers validate range but pass fractional RGB through unrounded while the string parser rounds.

**Why it matters:** These per-frame color helpers silently emit malformed hex or non-integer channels for out-of-spec input, and the performance-motivated omission of checks is not stated as a contract anywhere.

**Evidence notes:**
- `packages/converters/src/hex/index.ts:lines 28-30 and 137-140` -- numberToHex uses n >> 4 and n & 0x0f into a 16-char lookup; out-of-range input charAt returns an empty string
- `packages/converters/src/glsl/index.ts:lines 46-51 and 73-78` -- rgba255TupleToGlsl divides by 255 unclamped; glslToRgba255Tuple uses Math.round(clamp(0, 255, v * 255))
- `packages/converters/src/css-rgba/index.ts:lines 56, 216, 284` -- parseCssValue rounds RGB; cssRgbaTupleToRgba255Tuple and cssRgbaObjectToRgba255Tuple return r, g, b unrounded
- `packages/converters/src/hex/index.test.ts:lines 54-80` -- rgba255TupleToHex tests cover only integer in-range tuples

### EM-213 · Nothing states whether alpha is straight or premultiplied: every...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/predicates/src/is-rgba-255-tuple/index.ts:lines 13-22`, `packages/converters/src/css-rgba/index.ts:lines 158-170`, `packages/converters/src/glsl/index.ts:lines 15-24` (3 refs)

Nothing states whether alpha is straight or premultiplied: every converter just rescales channels, and the packages mix alpha scales (0-255 in Rgba255Tuple and hex, 0-1 in CssRgbaTuple, CssRgbaObject and GLSL tuples), so callers must know which pipeline a color is headed to.

**Why it matters:** Feeding these tuples into a premultiplied-alpha consumer (shader blend, canvas, MapLibre style) will darken or fringe semi-transparent colors with no guard or documentation to warn the new team.

**Evidence notes:**
- `packages/predicates/src/is-rgba-255-tuple/index.ts:lines 13-22` -- Rgba255Tuple is 'deck.gl standard format', all channels 0-255, with no alpha-mode note
- `packages/converters/src/css-rgba/index.ts:lines 158-170` -- CssRgbaTuple RGB 0-255 and alpha 0-1
- `packages/converters/src/glsl/index.ts:lines 15-24` -- GlslRgbaTuple all channels normalized 0-1, no premultiplication mention

### EM-214 · toBoolean treats any value whose leading numeric prefix parses to 0...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/converters/src/to-boolean/index.ts:lines 40-46`, `packages/converters/src/to-boolean/index.test.ts:lines 14-45`, `packages/converters/src/boolean-to-number/index.ts:line 34` (3 refs)

toBoolean treats any value whose leading numeric prefix parses to 0 as false ('0abc', '0 apples') while 'off', 'no', and whitespace-only strings are true, and booleanToNumber is a bare '| 0' cast with no runtime guard, so a non-boolean that slips past the types is silently coerced ('true' becomes 0, 2.5 becomes 2).

**Why it matters:** Flags read from query strings, env values, or user config can silently flip, and the prefix-parse behavior is not described in the function docs.

**Evidence notes:**
- `packages/converters/src/to-boolean/index.ts:lines 40-46` -- false if falsy, 'false' after trim/lowercase, or Number.parseFloat(String(val)) === 0
- `packages/converters/src/to-boolean/index.test.ts:lines 14-45` -- falsy and truthy tables contain no prefix-numeric or whitespace-only strings
- `packages/converters/src/boolean-to-number/index.ts:line 34` -- return (val as unknown as number) | 0

### EM-217 · IFF formatters are documented as octal codes but only left-pad the...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/formatters/src/iff/index.ts:lines 38-39 and 60-61`, `packages/formatters/README.md:lines 65-67`, `packages/formatters/src/iff/index.test.ts:lines 99-110` (3 refs)

IFF formatters are documented as octal codes but only left-pad the stringified input: digits 8 and 9, letters, negative numbers, and overlong values pass through unchanged (formatM3A(9999) returns '9999', formatM1(100) returns '100'), so output is not guaranteed to be a valid fixed-width code.

**Why it matters:** Display layers can show invalid squawk or mode codes for bad upstream data without any error or warning.

**Evidence notes:**
- `packages/formatters/src/iff/index.ts:lines 38-39 and 60-61` -- padStart on the string form of the value, with no octal, range, or length validation
- `packages/formatters/README.md:lines 65-67` -- M1, M2, M3A described as 2- or 4-digit octal codes
- `packages/formatters/src/iff/index.test.ts:lines 99-110` -- test expects formatM1(100) to equal '100' (no truncation)

### EM-219 · formatBearing assumes the caller supplies an azimuth clockwise from...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/formatters/src/bearing/index.ts:lines 22-26 and 48-55`, `packages/geo/src/geodesy/bearing.ts:lines 25 and 57-58`, `packages/formatters/README.md:line 39` (3 refs)

formatBearing assumes the caller supplies an azimuth clockwise from true north and cannot represent magnetic or grid reference; it always renders north as '000' (never 360) and rounds to whole degrees, and geo.bearing returns 0 for coincident points, so formatBearing(bearing(a, a)) shows the same '000' as due north with no sign the bearing was undefined.

**Why it matters:** Display of undefined or reference-frame-dependent headings can look like a valid due-north bearing, which matters in tactical readouts.

**Evidence notes:**
- `packages/formatters/src/bearing/index.ts:lines 22-26 and 48-55` -- 'Uses true north reference per NTDS/C2 tactical display conventions'; wrap(0, 360, round(0, degrees))
- `packages/geo/src/geodesy/bearing.ts:lines 25 and 57-58` -- returns 0 when origin and destination coincide, documented as clockwise from true north 0-360
- `packages/formatters/README.md:line 39` -- formatBearing(360) renders '000°' as documented behavior

### EM-220 · formatDistance hard-codes one decimal via toFixed(1) with a '.'...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/formatters/src/bearing/index.ts:lines 63-65`, `packages/formatters/src/bearing/index.test.ts:lines 100-108`, `packages/constants/src/units/index.ts:DISTANCE_UNIT_SYMBOLS definition` (3 refs)

formatDistance hard-codes one decimal via toFixed(1) with a '.' separator, no digit grouping, fixed English unit symbols, and no locale or precision option, so sub-unit values collapse (42 m in kilometers shows '0.0 km'), negative distances are accepted, and values at or above 1e21 render in exponent notation; tests only cover non-negative values up to 1e12.

**Why it matters:** Non-English locales, very small or very large ranges, and signed values produce output that may not match what a localized or precision-sensitive UI expects.

**Evidence notes:**
- `packages/formatters/src/bearing/index.ts:lines 63-65` -- round(1, meters / METERS_PER_UNIT[unit]) then value.toFixed(1) plus DISTANCE_UNIT_SYMBOLS
- `packages/formatters/src/bearing/index.test.ts:lines 100-108` -- property test domain is min 0, max 1e12
- `packages/constants/src/units/index.ts:DISTANCE_UNIT_SYMBOLS definition` -- fixed symbols km, m, NM, mi, ft with no localization

### EM-221 · DrawShapeLayer's unit prop is meant to set the radius unit of drawn...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/index.tsx:lines 87-95`, `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/store.ts:lines 312-319`, `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/store.ts:lines 108-114`, `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/utils/feature-conversion.ts:lines 252-264`, `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/store.test.ts:whole file` (5 refs)

DrawShapeLayer's unit prop is meant to set the radius unit of drawn circles, but the sync is effectively a no-op in the normal call order: setDrawDistanceUnit only writes while a drawing is active, its only caller is a mount/unit-change effect, and startDrawing never sets distanceUnit, so convertFeatureToShape usually receives null and falls back to kilometers.

**Why it matters:** Circles drawn with a non-km unit prop are probably stored with kilometer radii, so consumers that assume the stored unit matches the configured unit will mislabel or mis-scale until this is traced.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/index.tsx:lines 87-95` -- effect calls setDrawDistanceUnit(actualMapId, unit ?? null) only on mount or when unit changes, and again with null on cleanup
- `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/store.ts:lines 312-319` -- setDrawDistanceUnit sets distanceUnit only if drawStore.get(mapId).activeShapeType is truthy
- `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/store.ts:lines 108-114` -- startDrawing setState omits distanceUnit, so it stays at the null default
- `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/utils/feature-conversion.ts:lines 252-264` -- null distanceUnit resolves to undefined and computeCircleProperties uses the default unit
- `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/store.test.ts:whole file` -- no reference to distanceUnit or setDrawDistanceUnit, so the sync is untested

### EM-222 · Ellipses created by the draw flow always get their semi-axes stamped...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/utils/feature-conversion.ts:lines 159-167`, `packages/map-toolkit/src/shared/units.ts:line 18`, `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/modes/draw-ellipse-mode-with-tooltip.ts:lines 85-96` (3 refs)

Ellipses created by the draw flow always get their semi-axes stamped with DEFAULT_DISTANCE_UNITS (kilometers); the unit field the library writes into editProperties is ignored, so correctness depends on the library emitting kilometers regardless of the layer unit prop.

**Why it matters:** A library upgrade or a change to the default unit would silently rescale saved ellipse dimensions with no type error or failing test.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/utils/feature-conversion.ts:lines 159-167` -- xSemiAxis and ySemiAxis use units DEFAULT_DISTANCE_UNITS and never read editProps.xSemiAxis.unit
- `packages/map-toolkit/src/shared/units.ts:line 18` -- DEFAULT_DISTANCE_UNITS is kilometers
- `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/modes/draw-ellipse-mode-with-tooltip.ts:lines 85-96` -- tooltip distances use modeConfig distanceUnits, independent of the stored unit

### EM-223 · Draw and edit mode instances are module-level singletons shared by...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/modes/index.ts:lines 31-44`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/index.ts:lines 26-64`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/utils/session-cache.ts:lines 14-25`, `packages/map-toolkit/src/deckgl/shapes/shared/utils/layer-config.ts:lines 42-44 and 68-74`, `packages/map-toolkit/AGENTS.md:line 10` (5 refs)

Draw and edit mode instances are module-level singletons shared by every map on the page and they hold per-session mutable state (tooltips, click sequences, single-slot SessionCache, OrientationLock, drag state); getDefaultEditableLayerProps also keeps a single-slot module-level cache keyed by unit symbol. This conflicts with the package rule to avoid cross-map singleton state.

**Why it matters:** Two maps drawing or editing at once, or using different unit props, share and overwrite each other's mode state and config cache, and the module-level caching cannot simply be removed because it is a stated requirement.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/modes/index.ts:lines 31-44` -- CRITICAL comment requires MODE_INSTANCES at module level to avoid deck.gl assertion failures
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/index.ts:lines 26-64` -- EDIT_MODE_INSTANCES created once at module scope for all maps
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/utils/session-cache.ts:lines 14-25` -- single-slot cache keyed on shapeId, so two concurrent sessions evict each other
- `packages/map-toolkit/src/deckgl/shapes/shared/utils/layer-config.ts:lines 42-44 and 68-74` -- module-level let cachedSymbol, cachedProps, hasCache shared across all layers and maps
- `packages/map-toolkit/AGENTS.md:line 10` -- Preserve per-map instance state; avoid introducing cross-map singleton state

### EM-224 · Edit scaling depends on private fields and methods of the library...

Confidence: CONFLICTING
Category: vendor-external-dependency
Severity: high
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/utils/scale-mode-internals.ts:lines 15-34`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/scale-mode-with-free-transform.ts:lines 106-114 and 160-190`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/rectangle-scale-mode.ts:lines 111-112 and 138-146`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/ellipse-scale-mode.ts:lines 121-122 and 148-156`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/rotate-mode-with-snap.ts:line 101`, `packages/map-toolkit/package.json:line 24` (6 refs)

Edit scaling depends on private fields and methods of the library ScaleMode (_isScaling, _selectedEditHandle, _geometryBeingScaled, _cursor, _getUpdatedData, _getOppositeScaleHandle, _cornerGuidePoints). scale-mode-internals.ts claims the as any boundary is centralized in that one file, but at least five other mode files cast this as any directly, no test pins the private fields, and the dependency range is ~9.2.

**Why it matters:** A patch release that renames or restructures ScaleMode internals would silently disable or break scaling (the _isScaling guard just returns early) with no compile error or failing test.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/utils/scale-mode-internals.ts:lines 15-34` -- documents private fields as the only seam and says the as any boundary stays in this one file
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/scale-mode-with-free-transform.ts:lines 106-114 and 160-190` -- const self = this as any then reads self._isScaling, self._cursor, self._getOppositeScaleHandle
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/rectangle-scale-mode.ts:lines 111-112 and 138-146` -- writes this._cornerGuidePoints via as any and reads parent scratch fields
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/ellipse-scale-mode.ts:lines 121-122 and 148-156` -- same direct private-field access
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/rotate-mode-with-snap.ts:line 101` -- const self = this as any on a library mode
- `packages/map-toolkit/package.json:line 24` -- @deck.gl-community/editable-layers declared as ~9.2, so patch releases are allowed

### EM-225 · Resetting per-session edit state is a duck-typed protocol:...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/index.tsx:lines 491-510`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/vertex-transform-mode.ts:line 205`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/rectangle-transform-mode.ts:line 352`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/ellipse-transform-mode.ts:line 319` (4 refs)

Resetting per-session edit state is a duck-typed protocol: EditShapeLayer checks whether the active mode instance has a resetLockedAnchor method inside a post-render effect and calls it. There is no shared interface, and only the currently active mode is reset.

**Why it matters:** A new or renamed mode that keeps session state but misses the method name will leak rotate anchors or accumulated rotation angles from one edit session into the next without any error.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/index.tsx:lines 491-510` -- 'resetLockedAnchor' in mode check with typeof cast, run when editingShapeId or editMode changes
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/vertex-transform-mode.ts:line 205` -- one of three modes that implement resetLockedAnchor by convention
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/rectangle-transform-mode.ts:line 352` -- implements resetLockedAnchor
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/ellipse-transform-mode.ts:line 319` -- implements resetLockedAnchor

### EM-226 · feature.properties.shapeId is optional in the types, but the...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/shared/types.ts:line 231`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/ellipse-transform-mode.ts:lines 372-398`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/rectangle-transform-mode.ts:lines 414-437`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/utils/orientation-lock.ts:lines 86-90`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/store.ts:lines 196-202` (5 refs)

feature.properties.shapeId is optional in the types, but the edit-mode session locks (rotate handle anchor for rectangles and ellipses, cumulative rotation angle for polygons and lines) are keyed on it. The edit store passes shape.feature through unchanged, so externally supplied shapes without shapeId silently lose the locks; the code describes that fallback as for legacy or test fixtures only.

**Why it matters:** Shapes loaded from an API (the stated use case) can show a jumping rotate handle and axis-aligned scaling after rotation with no warning.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/shared/types.ts:line 231` -- shapeId?: ShapeId is optional on StyledFeatureProperties
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/ellipse-transform-mode.ts:lines 372-398` -- no shapeId means the most-northern endpoint is recomputed every frame so the handle hops
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/rectangle-transform-mode.ts:lines 414-437` -- same fallback for the edge index
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/utils/orientation-lock.ts:lines 86-90` -- readShapeId returns undefined when properties.shapeId is not a string, so no cumulative angle is tracked
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/store.ts:lines 196-202` -- featureBeingEdited is shape.feature as supplied, shapeId is not injected

### EM-227 · Draw and edit stores commit their own state and emit events without...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/store.ts:lines 95-127`, `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/store.ts:lines 230-251`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/store.ts:lines 338-340`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/edit-shape-layer.docs.mdx:lines 359-367` (4 refs)

Draw and edit stores commit their own state and emit events without waiting for the map-mode authorization decision; neither listens for changeDecision. Only the draw store answers authorization requests (rejects while drawing), and edit is deliberately neutral, so calling draw() during an edit session leaves a pending mode request while DrawShapeLayer is already rendering.

**Why it matters:** Host UIs must arbitrate draw-versus-edit conflicts themselves; store state and map-mode ownership can diverge and leave requests pending.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/store.ts:lines 95-127` -- startDrawing sets state, requests mode and cursor, emits drawing, with no wait for approval
- `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/store.ts:lines 230-251` -- only emits an unapproved decision while activeShapeType is set
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/store.ts:lines 338-340` -- EditShapeLayer is neutral and never rejects or auto-cancels mode changes
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/edit-shape-layer.docs.mdx:lines 359-367` -- pending mode change stays pending until the edit is saved or canceled

### EM-228 · createShapeLabelLayer is called on every renderLayers pass; it builds...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/shape-label-layer.ts:lines 30-45 and 111-114`, `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/shape-label-layer.ts:line 83`, `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 745-774 and 1142`, `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:line 242` (4 refs)

createShapeLabelLayer is called on every renderLayers pass; it builds a fresh WeakMap position cache and a new filtered data array each call, so the 'computed once per shape' caching only lasts one call and deck.gl receives a new data array on every hover change when showLabels is always.

**Why it matters:** This is a per-hover O(N) cost in a frame-budget-sensitive layer, and it undercuts the stability work done for the main layer; profile before trusting the caching claim.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/shape-label-layer.ts:lines 30-45 and 111-114` -- cache created inside the function per call; validData = data.filter(...) allocates a new array
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/shape-label-layer.ts:line 83` -- JSDoc claims positions are computed once per shape using a WeakMap cache
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 745-774 and 1142` -- renderLabelsLayer builds a new layer from props.data each renderLayers
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:line 242` -- hover setState re-triggers renderLayers

### EM-229 · DisplayShapeLayer keys its caches (features, shapeId-to-index,...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 347-350 and 385-390`, `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 354-357`, `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 629-633 and 756-761`, `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 241-243` (4 refs)

DisplayShapeLayer keys its caches (features, shapeId-to-index, normalized line colors, elevation, indicators) on the identity of the data prop array, and hover state is stored as a numeric index into that array (labels and the radius label read data[hoverIndex]). Nothing states that data must be a stable, immutable array with unique shape ids and consistent order.

**Why it matters:** In-place mutation will not refresh the layer, a fresh array per render rebuilds everything each frame, duplicate ids collapse, and replacing data while the pointer rests can highlight or label the wrong shape until the next pick.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 347-350 and 385-390` -- cache hit only when this.featuresCache.data === data
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 354-357` -- shapeIdToIndex Map set per shape id, duplicates overwrite
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 629-633 and 756-761` -- line color cache and hover label are indexed by info.index and data[hoverIndex]
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 241-243` -- hoverIndex is only updated on a pick event

### EM-230 · The main layer's getLineWidth accessor reads...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 644-656`, `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 720-734` (2 refs)

The main layer's getLineWidth accessor reads this.props.enableElevation, but its updateTriggers (features and hoverIndex) do not include enableElevation, and deck.gl re-evaluates accessors only when data or update triggers change.

**Why it matters:** Toggling enableElevation without changing data may leave elevated LineString widths stale; this is unverified and should be checked in Storybook before relying on live toggling.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 644-656` -- accessor skips hover width for elevated LineStrings when this.props.enableElevation is true
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:lines 720-734` -- getLineWidth trigger is [features, this.state?.hoverIndex] only

### EM-231 · Label, radius-label and tooltip text hard-code the font family...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: low
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/shape-label-layer.ts:line 138`, `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:line 826`, `packages/map-toolkit/src/deckgl/shapes/shared/constants.ts:line 215`, `packages/design-foundation/src/tokens/tokens.css:line 213` (4 refs)

Label, radius-label and tooltip text hard-code the font family 'Roboto MonoVariable, monospace' in three places. No @font-face or font loading exists in map-toolkit, and the design tokens name the font 'Roboto Mono', so the literal name is not defined anywhere in the repo.

**Why it matters:** Unless the host app defines a font-family with that exact name, text silently renders in the generic monospace fallback and glyph metrics used for label offsets may be off.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/shape-label-layer.ts:line 138` -- fontFamily Roboto MonoVariable, monospace
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/index.ts:line 826` -- radius label TextLayer repeats the same literal
- `packages/map-toolkit/src/deckgl/shapes/shared/constants.ts:line 215` -- TOOLTIP_SUBLAYER_PROPS repeats the same literal
- `packages/design-foundation/src/tokens/tokens.css:line 213` -- --font-display is 'Roboto Mono', monospace, a different family name

### EM-232 · convertFeatureToShape casts its result as Shape even when...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/utils/feature-conversion.ts:lines 71-82`, `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/utils/feature-conversion.ts:lines 260-264 and 286-297`, `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/utils/radius-label.ts:line 56`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/store.ts:lines 405-408`, `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/utils/feature-conversion.test.ts:lines 192-195` (5 refs)

convertFeatureToShape casts its result as Shape even when circleProperties could not be computed (invalid or degenerate circle geometry returns undefined after a warning), but the Circle type and the isCircleShape guard promise circleProperties is present and callers dereference it without checks.

**Why it matters:** A degenerate drawn circle yields a shape that passes the type guard and then throws a TypeError on hover or on the first edit event.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/utils/feature-conversion.ts:lines 71-82` -- computeCircleProperties logs a warning and returns undefined on invalid geometry
- `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/utils/feature-conversion.ts:lines 260-264 and 286-297` -- circleProperties may be undefined and the return value is cast as Shape
- `packages/map-toolkit/src/deckgl/shapes/display-shape-layer/utils/radius-label.ts:line 56` -- shape.feature.properties.circleProperties.radius dereferenced unguarded on hover
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/store.ts:lines 405-408` -- getCircularShapeUnits dereferences circleProperties.radius.units unguarded
- `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/utils/feature-conversion.test.ts:lines 192-195` -- only the valid-circle case asserts circleProperties is defined

### EM-233 · Map pan and zoom are toggled with plain enable/disable bus events...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/shared/hooks/use-shift-zoom-disable.ts:lines 51-80 and 99-102`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/store.ts:lines 210, 263, 307, 349, 537, 570`, `packages/map-toolkit/src/deckgl/base-map/controls.tsx:lines 69-100`, `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/index.tsx:line 101` (4 refs)

Map pan and zoom are toggled with plain enable/disable bus events with no ownership or ref-counting. The edit store emits enablePan/disablePan on start, save, cancel, cleanup and space-hold panning, and useShiftZoomDisable listens on document for any Shift keydown (not scoped to the map) from both DrawShapeLayer (Rectangle) and EditShapeLayer; the last event wins.

**Why it matters:** Host code or another layer that also disables pan or zoom can be overridden, and holding Shift in an unrelated field while editing disables map zoom.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/shared/hooks/use-shift-zoom-disable.ts:lines 51-80 and 99-102` -- boolean ref per hook instance, document-level keydown and keyup with no target check, cleanup always emits enableZoom
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/store.ts:lines 210, 263, 307, 349, 537, 570` -- unconditional enablePan or disablePan emits
- `packages/map-toolkit/src/deckgl/base-map/controls.tsx:lines 69-100` -- handlers simply apply the latest enable or disable event
- `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/index.tsx:line 101` -- second consumer of useShiftZoomDisable

### EM-234 · EditShapeLayer binds Enter (save) and Escape (cancel) as...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/use-edit-action-hotkey.ts:lines 60-80`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/index.tsx:lines 420-424 and 434-454`, `packages/hotkey-manager/src/actions/handle-on-key-up/index.ts:lines 39-45` (3 refs)

EditShapeLayer binds Enter (save) and Escape (cancel) as document-level key-up hotkeys per mounted layer, ignoring focus and which map is hovered, and calls globalBind() without ever unbinding it.

**Why it matters:** With two maps both in edit mode one Enter press saves both, and the bindings can collide with host-app Enter or Escape hotkeys outside input fields.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/use-edit-action-hotkey.ts:lines 60-80` -- handler fires when this map has an editingShape; registered as id-mapId so every map registers its own
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/index.tsx:lines 420-424 and 434-454` -- globalBind in an effect with no cleanup, Enter and Escape hotkeys registered
- `packages/hotkey-manager/src/actions/handle-on-key-up/index.ts:lines 39-45` -- key-ups in inputs are skipped unless allowInputFields is set

### EM-235 · Continuous edit updates are deferred with requestAnimationFrame, but...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/index.tsx:lines 587-603`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/use-edit-action-hotkey.ts:lines 60-66`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/store.ts:lines 451-489`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/use-edit-shape.ts:line 102` (4 refs)

Continuous edit updates are deferred with requestAnimationFrame, but only the Enter/Escape hotkey path cancels the pending frame. The exported updateFeature store function has no editing-session guard, so a queued frame can write featureBeingEdited and emit a feature-editing event after save or cancel triggered through the hook or store actions.

**Why it matters:** A narrow race can leave a live feature in the store with no editing shape, and consumers can receive an edit event after the session ended.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/index.tsx:lines 587-603` -- RAF callback calls updateFeature then clears pendingUpdateRef
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/use-edit-action-hotkey.ts:lines 60-66` -- cancelPendingUpdate is called only from the hotkey handler
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/store.ts:lines 451-489` -- updateFeature sets featureBeingEdited and emits featureEditing without checking editingShape
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/use-edit-shape.ts:line 102` -- save and cancel come straight from the store and do not touch the RAF ref

### EM-236 · The editType classification behind featureEditing events does not...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/edit-shape-layer.docs.mdx:line 340`, `packages/map-toolkit/src/deckgl/shapes/shared/constants.ts:lines 372-398`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/index.tsx:lines 587-621` (3 refs)

The editType classification behind featureEditing events does not match the documented naming rule: docs say continuous types end in -ing and completion types are past tense, but the code classifies movePosition and unionGeometry as continuous and finishMovePosition, addPosition, removePosition and resized as completion; any editType in neither set is silently ignored by the layer.

**Why it matters:** Consumers that classify by suffix will misread edit events, and a new edit type from a library upgrade is dropped without any signal.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/edit-shape-layer.docs.mdx:line 340` -- Continuous types end in -ing, completion types are past tense
- `packages/map-toolkit/src/deckgl/shapes/shared/constants.ts:lines 372-398` -- CONTINUOUS_EDIT_TYPES and COMPLETION_EDIT_TYPES contents
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/index.tsx:lines 587-621` -- handleEdit only handles continuous, completion and cancelFeature types, everything else falls through

### EM-237 · Edit-mode scale, rotate and bounding-box math is done in Web Mercator...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/README.md:line 74`, `packages/map-toolkit/src/camera/types.ts:lines 19-24`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/utils/mercator.ts:line 29`, `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/edit-shape-layer.stories.tsx:line 63` (4 refs)

Edit-mode scale, rotate and bounding-box math is done in Web Mercator space and documented as matching the projection deck.gl renders into, but the camera system also offers a globe projection. Behavior of edit gestures in globe view is neither stated nor covered by unit tests.

**Why it matters:** Teams enabling shape editing in 3D globe view may see handles or scaled geometry diverge from the pointer with no documented limitation.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/README.md:line 74` -- scale runs in local Mercator frame and matches the projection deck.gl renders into
- `packages/map-toolkit/src/camera/types.ts:lines 19-24` -- ProjectionType is mercator or globe
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/modes/utils/mercator.ts:line 29` -- MAX_MERCATOR_LATITUDE 89.999999 clamp
- `packages/map-toolkit/src/deckgl/shapes/edit-shape-layer/edit-shape-layer.stories.tsx:line 63` -- story exposes a 3D option but no test or doc states globe behavior

### EM-244 · BaseMap and useMapLibre assume the style fetch, tile loading and a...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 75-82 and 827-845`, `packages/map-toolkit/src/maplibre/hooks/use-maplibre.ts:lines 70-77` (2 refs)

BaseMap and useMapLibre assume the style fetch, tile loading and a WebGL2 context always succeed: there is no MapLibre error listener, onError prop, style-load timeout, context-lost handling or fallback UI anywhere in the package outside shapes, and useMapLibre only adds the deck control inside a one-shot style.load listener.

**Why it matters:** A failed or blocked style request (or an unsupported GPU) leaves a blank map and no overlay with no error surfaced to the host app, and WebGL2 as a browser requirement is not stated in README, ARCHITECTURE or the BaseMap docs.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 75-82 and 827-845` -- canvas attributes force contextType webgl2; MapLibre element is given onMove and onLoad only, no error handler
- `packages/map-toolkit/src/maplibre/hooks/use-maplibre.ts:lines 70-77` -- once('style.load') is the only place addControl(deck) runs; cleanup calls removeControl(deck) regardless

### EM-245 · Every createMapStore store attaches its bus listeners only when the...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/shared/create-map-store.ts:lines 115-119 and 368-385`, `packages/map-toolkit/src/map-cursor/use-map-cursor.ts:lines 155-160`, `packages/map-toolkit/src/viewport/store.ts:lines 96-103`, `packages/map-toolkit/src/viewport/viewport.docs.mdx:lines 496-501` (4 refs)

Every createMapStore store attaches its bus listeners only when the first React subscriber mounts and deletes the per-map instance when the last one unsubscribes, so bus events emitted with no mounted subscriber for that map id (camera, map-mode, cursor events, or map:viewport before a consumer exists) are silently dropped and state is reset to defaults.

**Why it matters:** A panel that mounts after the initial viewport event, or code that emits mode/camera events before a hook for that map id is mounted, sees NaN or no effect and no error; the subscribe-first requirement is only visible in factory comments.

**Evidence notes:**
- `packages/map-toolkit/src/shared/create-map-store.ts:lines 115-119 and 368-385` -- bus setup runs when instance.subscribers.size === 0 on first subscribe; last unsubscribe calls cleanupInstance which does instances.delete(mapId)
- `packages/map-toolkit/src/map-cursor/use-map-cursor.ts:lines 155-160` -- hook subscribes with a no-op callback purely 'to ensure bus listeners are set up'
- `packages/map-toolkit/src/viewport/store.ts:lines 96-103` -- viewport state is fed only by a map:viewport listener; default is NaN with no seed from deck's current viewport
- `packages/map-toolkit/src/viewport/viewport.docs.mdx:lines 496-501` -- troubleshooting attributes NaN values only to 'map initializing', not to a late-mounting subscriber

### EM-247 · Map-mode ownership is sticky and authorization decisions are...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/map-mode/store.ts:lines 117-146`, `packages/map-toolkit/src/map-mode/store.ts:lines 270-289`, `packages/map-toolkit/src/deckgl/base-map/provider.tsx:line 74`, `packages/map-toolkit/src/map-mode/use-map-mode.test.tsx:lines 95-152` (4 refs)

Map-mode ownership is sticky and authorization decisions are validated only against the owner of the CURRENT mode; if owner A held 'draw' earlier and the map is back in default, a different requester B asking for 'draw' needs authorization, but any decision from A is ignored because default has no owner, so B stays pending with no timeout or rejection event until some owned mode is entered and exited again.

**Why it matters:** Features that share a mode name, or remount with a new owner id, can lock a mode request permanently; this is derived from reading the state machine, not from an executed repro.

**Evidence notes:**
- `packages/map-toolkit/src/map-mode/store.ts:lines 117-146` -- shouldAutoAcceptRequest only accepts when owners match or neither mode is owned; owned-by-other from default falls through to authorization
- `packages/map-toolkit/src/map-mode/store.ts:lines 270-289` -- decision rejected via logger.warn unless decisionOwner equals modeOwners.get(state.mode); modeOwners never contains default
- `packages/map-toolkit/src/deckgl/base-map/provider.tsx:line 74` -- documents per-mode ownership tracking that persists throughout the session
- `packages/map-toolkit/src/map-mode/use-map-mode.test.tsx:lines 95-152` -- authorization tests only cover the case where the deciding owner holds the current mode

### EM-249 · map:disablePan/enablePan and map:disableZoom/enableZoom are plain...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/base-map/controls.tsx:lines 69-93`, `packages/map-toolkit/src/deckgl/measurement-layer/store.ts:lines 147, 185 and 211`, `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 323 and 818`, `packages/map-toolkit/CHANGELOG.md:line 20` (4 refs)

map:disablePan/enablePan and map:disableZoom/enableZoom are plain on/off switches on MapLibre's dragPan, scrollZoom and boxZoom handlers with no owner or ref-counting, so when measurement, shape tools or app code overlap, the first enable re-enables for everyone; they are also silent no-ops when enableControlEvents is false or the map ref is not yet loaded.

**Why it matters:** Overlapping tools can leave pan or zoom enabled mid-gesture or permanently disabled, and the failure shows up as odd map behaviour rather than an error.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/base-map/controls.tsx:lines 69-93` -- each event directly calls mapRef.current?.getMap().dragPan/scrollZoom/boxZoom enable or disable
- `packages/map-toolkit/src/deckgl/measurement-layer/store.ts:lines 147, 185 and 211` -- emits disablePan on start and enablePan on clear or complete independent of any other emitter
- `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 323 and 818` -- MapControls is only rendered when enableControlEvents is true (default true)
- `packages/map-toolkit/CHANGELOG.md:line 20` -- 6.1.0 notes useShiftZoomDisable is shared with the draw and edit shape layers

### EM-250 · A module-level activeMapId (written on every BaseMap hover) gates...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/AGENTS.md:line 10`, `packages/map-toolkit/src/maplibre/active-map-store.ts:lines 20-29`, `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 557 and 796`, `packages/map-toolkit/src/shared/cleanup.ts:lines 80-100` (4 refs)

A module-level activeMapId (written on every BaseMap hover) gates rubber-band-zoom keyboard activation across maps; this is cross-map singleton state that the package AGENTS.md says to avoid, it is not cleared by clearAllMapStores, and RBZ stays inert for a map until the pointer has hovered it.

**Why it matters:** Keyboard-first or touch users never hover and cannot trigger RBZ, and a stale id can outlive its map in multi-map layouts.

**Evidence notes:**
- `packages/map-toolkit/AGENTS.md:line 10` -- avoid introducing cross-map singleton state
- `packages/map-toolkit/src/maplibre/active-map-store.ts:lines 20-29` -- let activeMapId plus setActiveMap/isActiveMap, no reset function
- `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 557 and 796` -- setActiveMap(id) in handleHover; RbzHandler shouldActivate: () => isActiveMap(id)
- `packages/map-toolkit/src/shared/cleanup.ts:lines 80-100` -- clearAllMapStores resets stores but not the active map id

### EM-252 · CoffinCornerExtension decides whether it supports a host layer with...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: high
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/extensions/coffin-corner/coffin-corner-extension.ts:lines 453, 583 and 591-596`, `packages/map-toolkit/src/deckgl/extensions/coffin-corner/coffin-corner-extension.ts:lines 104-130`, `packages/map-toolkit/src/deckgl/extensions/coffin-corner/coffin-corner-extension.test.ts:lines 37-44`, `packages/map-toolkit/src/shared/logger.ts:lines 20-25` (4 refs)

CoffinCornerExtension decides whether it supports a host layer with instanceof against IconLayer/ScatterplotLayer imported from its own @deck.gl/layers copy and injects GLSL that references host-shader internals (edgePadding, positions, outerRadiusPixels, iconsTexture); a duplicate deck.gl copy or a deck.gl minor bump can silently disable or break it, and unsupported hosts only get a logger.warn that the default log level suppresses.

**Why it matters:** Shader or deck.gl-version breakage would only show up visually in Storybook or production, not in the unit suite.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/extensions/coffin-corner/coffin-corner-extension.ts:lines 453, 583 and 591-596` -- SUPPORTED_LAYERS instanceof check; unsupported layers get logger.warn and return
- `packages/map-toolkit/src/deckgl/extensions/coffin-corner/coffin-corner-extension.ts:lines 104-130` -- vertex injection relies on ScatterplotLayer scope variables still being in scope at #main-end
- `packages/map-toolkit/src/deckgl/extensions/coffin-corner/coffin-corner-extension.test.ts:lines 37-44` -- tests use Object.create(IconLayer.prototype) mock layers; vitest.config.js runs jsdom so shaders are never compiled
- `packages/map-toolkit/src/shared/logger.ts:lines 20-25` -- logger level is 'error', so warn output is suppressed

### EM-253 · Public API and packaging metadata are generated or hand-synced from...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/tsdown.config.ts:lines 19-37, 40-66 and 82`, `packages/map-toolkit/package.json:lines 107 and 209-219`, `packages/map-toolkit/src/deckgl/widgets/html-overlay/index.tsx:line 20`, `packages/map-toolkit/src/deckgl/widgets/html-overlay/use-html-overlay.tsx:line 21` (4 refs)

Public API and packaging metadata are generated or hand-synced from file layout: tsdown exports:true turns every non-excluded src/**/*.{ts,tsx} file into a public subpath (including internals like deckgl/grid-layers/shared/utils), the external list must be hand-synced with optionalDependencies (and still lists the unused @vis.gl/react-maplibre), and html-overlay imports react-dom and react-dom/client although neither is a declared peer or optional dependency.

**Why it matters:** Moving or adding a source file changes the published export map (a semver event), and new optional dependencies get bundled into dist unless someone remembers to extend the external list.

**Evidence notes:**
- `packages/map-toolkit/tsdown.config.ts:lines 19-37, 40-66 and 82` -- entry glob with a few excludes; NOTE that optionalDependencies must be listed in external; exports: true
- `packages/map-toolkit/package.json:lines 107 and 209-219` -- ./deckgl/grid-layers/shared/utils is exported; peerDependencies list react but not react-dom
- `packages/map-toolkit/src/deckgl/widgets/html-overlay/index.tsx:line 20` -- imports createRoot from react-dom/client
- `packages/map-toolkit/src/deckgl/widgets/html-overlay/use-html-overlay.tsx:line 21` -- imports createPortal from react-dom

### EM-254 · package.json sideEffects lists the src fiber files for GARS and MGRS...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/map-toolkit/package.json:lines 246-260`, `packages/map-toolkit/src/deckgl/grid-layers/gars/gars-layer.docs.mdx:line 47`, `packages/map-toolkit/src/deckgl/grid-layers/gars/fiber.ts:lines 17-23` (3 refs)

package.json sideEffects lists the src fiber files for GARS and MGRS but omits dist/deckgl/grid-layers/gars/fiber.js and mgrs/fiber.js (the other fiber entries all have dist paths), while the docs tell consumers to use a bare side-effect import; bundlers that honor sideEffects can drop the extend() registration so <garsLayer> and <mgrsLayer> fail only in production builds. The gars/fiber.ts JSDoc also shows a wrong import path.

**Why it matters:** Grid layers can work in Storybook and dev but render nothing (unknown JSX element) in tree-shaken production bundles; publint and lint:package do not catch it.

**Evidence notes:**
- `packages/map-toolkit/package.json:lines 246-260` -- src gars/mgrs fiber.ts listed at 247-248; dist list at 255-260 has no gars or mgrs entry
- `packages/map-toolkit/src/deckgl/grid-layers/gars/gars-layer.docs.mdx:line 47` -- import '@accelint/map-toolkit/deckgl/grid-layers/gars/fiber' as a bare side-effect import
- `packages/map-toolkit/src/deckgl/grid-layers/gars/fiber.ts:lines 17-23` -- JSDoc example imports @accelint/map-toolkit/deckgl/gars/fiber, which is not an exported path

### EM-257 · The package logger is bootstrapped once with level 'error' and is not...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/shared/logger.ts:lines 16-25`, `packages/map-toolkit/package.json:lines 162-166`, `packages/map-toolkit/src/deckgl/grid-layers/mgrs/renderer.ts:line 232`, `packages/map-toolkit/src/map-mode/store.ts:line 285` (4 refs)

The package logger is bootstrapped once with level 'error' and is not exported, so every logger.warn in the package (grid renderer failures, ignored map-mode authorization decisions, missing saved viewport, unsupported coffin-corner host) is invisible to consumers, even though the in-file NOTE says logging can be controlled explicitly by the consumer.

**Why it matters:** Swallowed grid render errors and rejected mode decisions leave no trace in the console, which makes support issues hard to diagnose and contradicts the documented consumer-control intent.

**Evidence notes:**
- `packages/map-toolkit/src/shared/logger.ts:lines 16-25` -- NOTE about consumer-controlled logging, then bootstrap with enabled true and level error
- `packages/map-toolkit/package.json:lines 162-166` -- shared exports list cleanup, constants, coordinates, create-map-store, units but no logger
- `packages/map-toolkit/src/deckgl/grid-layers/mgrs/renderer.ts:line 232` -- catch block turns a render failure into logger.warn plus an empty result
- `packages/map-toolkit/src/map-mode/store.ts:line 285` -- ignored authorization decision is only logged at warn

### EM-258 · Grid layers compute visible bounds from only the NW and SE corners...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts:lines 48-49, 88-95`, `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.test.ts:lines 84-170`, `packages/map-toolkit/src/deckgl/grid-layers/core/base-grid-layer.ts:lines 167-174`, `openspec/specs/coordinate-grid-layers/spec.md:lines 75-77` (4 refs)

Grid layers compute visible bounds from only the NW and SE corners (unproject [0,0] and [width,height]) and clamp latitude to -80..84 for both GARS and MGRS, so rotated views (BaseMap supports right-drag rotation) or pitched 2.5D views (up to 85 degrees) can leave visible corners without grid lines and GARS inherits MGRS limits; any exception becomes a zero-size bounds, and the spec's 'returns an empty layer array' only holds when the viewport object is missing.

**Why it matters:** Operators rotating or tilting the map may see grid cells missing near screen corners or beyond 80S/84N with no error, which matters for a tactical grid overlay.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts:lines 48-49, 88-95` -- two-corner unproject, latitude clamp commented as MGRS ranges, catch returns EMPTY_BOUNDS
- `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.test.ts:lines 84-170` -- tests cover null, undefined and throwing unproject but no bearing or pitch cases
- `packages/map-toolkit/src/deckgl/grid-layers/core/base-grid-layer.ts:lines 167-174` -- only a missing viewport returns []; failed bounds still flow into the renderers
- `openspec/specs/coordinate-grid-layers/spec.md:lines 75-77` -- scenario says layer returns an empty layer array when viewport bounds cannot be determined

### EM-260 · createSavedViewport registers its hotkey with the hard-coded id...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/saved-viewports/index.ts:line 129`, `packages/hotkey-manager/src/stores/hotkey-store/index.ts:lines 95-100`, `packages/map-toolkit/src/deckgl/saved-viewports/storage.ts:lines 41 and 79-87`, `packages/map-toolkit/src/deckgl/saved-viewports/saved-viewports.docs.mdx:line 20`, `packages/map-toolkit/ARCHITECTURE.md:line 142` (5 refs)

createSavedViewport registers its hotkey with the hard-coded id 'deckgl-saved-viewports' (options.uniqueIdentifier only namespaces the localStorage key) and the hotkey store throws a TypeError on a duplicate id, so the documented multi-map usage fails on the second call; persist() also calls localStorage.setItem unguarded and retrieve() returns whatever JSON is stored without validating its shape.

**Why it matters:** A second map instance, a full or blocked localStorage (quota, private mode), or corrupted stored data can throw inside a hotkey handler or feed bad state to the camera.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/saved-viewports/index.ts:line 129` -- id: STORAGE_ID passed to registerHotkey; options.id is not used
- `packages/hotkey-manager/src/stores/hotkey-store/index.ts:lines 95-100` -- throws TypeError 'Hotkey with id ... has already been registered.'
- `packages/map-toolkit/src/deckgl/saved-viewports/storage.ts:lines 41 and 79-87` -- JSON.parse is guarded but setItem is not; stored object is returned unchecked
- `packages/map-toolkit/src/deckgl/saved-viewports/saved-viewports.docs.mdx:line 20` -- advertises support for multiple independent map instances via unique identifiers
- `packages/map-toolkit/ARCHITECTURE.md:line 142` -- claims guarded localStorage parsing for saved viewports

### EM-261 · The createSavedViewport JSDoc and docs say it returns a React hook...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/saved-viewports/index.ts:lines 65-76 and 124-129`, `packages/map-toolkit/src/deckgl/saved-viewports/saved-viewports.docs.mdx:line 228`, `packages/map-toolkit/src/deckgl/saved-viewports/saved-viewports.stories.tsx:line 181` (3 refs)

The createSavedViewport JSDoc and docs say it returns a React hook that must be called inside a component, but the implementation returns the HotkeyManager from registerHotkey (the story wraps it in useHotkey), so following the documented example (calling the returned value as a function) fails.

**Why it matters:** A new team copying the documented example hits a runtime TypeError; the working pattern exists only in the story.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/saved-viewports/index.ts:lines 65-76 and 124-129` -- JSDoc says returns a React hook function; code returns registerHotkey(...) result
- `packages/map-toolkit/src/deckgl/saved-viewports/saved-viewports.docs.mdx:line 228` -- Returns a React hook function that must be called within a component
- `packages/map-toolkit/src/deckgl/saved-viewports/saved-viewports.stories.tsx:line 181` -- actual working usage is useHotkey(savedViewportHotkey) from @accelint/hotkey-manager/react

### EM-262 · The camera:reset handler never restores latitude or longitude (it...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/camera/store.ts:lines 289-302`, `packages/map-toolkit/src/camera/camera.docs.mdx:line 287`, `packages/map-toolkit/src/camera/store.test.tsx:lines 176-184` (3 refs)

The camera:reset handler never restores latitude or longitude (it copies state.latitude and state.longitude and only resets zoom, pitch and rotation from the cached initial state), although the docs and types describe it as resetting the camera to its initial state; the 'reset to initial state' test starts at defaults, so it passes without exercising this.

**Why it matters:** A 'home' or reset control built on this event leaves the map where the user panned it, and the test suite cannot detect that.

**Evidence notes:**
- `packages/map-toolkit/src/camera/store.ts:lines 289-302` -- buildCameraState uses state.latitude/state.longitude; only zoom, pitch, rotation read initialState
- `packages/map-toolkit/src/camera/camera.docs.mdx:line 287` -- Reset the camera to initial state, with optional preservation of zoom, pitch, or rotation
- `packages/map-toolkit/src/camera/store.test.tsx:lines 176-184` -- reset test runs from default 0,0,0 state and asserts 0s

### EM-263 · getViewportSize uses 156543.03392 m/pixel at zoom 0 (circumference...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/viewport/utils.ts:lines 24-29`, `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts:line 42`, `packages/map-toolkit/src/viewport/utils.test.ts:lines 17-27`, `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 716-724` (4 refs)

getViewportSize uses 156543.03392 m/pixel at zoom 0 (circumference divided by 256-pixel tiles) with the zoom reported by deck.gl/MapLibre viewports, while the grid code in the same package assumes the 512-pixel world-width convention (512 * 2^zoom); if the convention differs the readout is off by a factor of two, and the tests only match a number-format regex so a magnitude error would not be caught.

**Why it matters:** The on-screen viewport size shown to operators (ViewportSize) may overstate ground distance; this is an inference from conventions, not a measured discrepancy.

**Evidence notes:**
- `packages/map-toolkit/src/viewport/utils.ts:lines 24-29` -- constant documented as circumference divided by 256 tile size
- `packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts:line 42` -- worldPixelWidth = 512 * 2 ** viewport.zoom for the same viewport zoom
- `packages/map-toolkit/src/viewport/utils.test.ts:lines 17-27` -- asserts only a regex on the formatted string
- `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 716-724` -- map:viewport zoom, width and height come straight from the deck viewport

### EM-265 · The README advertises things that do not exist in the package:...

Confidence: CONFLICTING
Category: team-process
Severity: low
First seen: 2026-12-03
Evidence: `packages/map-toolkit/README.md:lines 63, 66 and 105-106`, `packages/map-toolkit/package.json:lines 70-175 and 230`, `packages/map-toolkit/src/deckgl/index.ts:lines 12-40` (3 refs)

The README advertises things that do not exist in the package: useCoffinCorner exported from deckgl, an @accelint/map-toolkit/deckgl/fiber entry point, and a bench script, but no useCoffinCorner symbol exists, there is no deckgl/fiber export, and the package has no *.bench.ts files.

**Why it matters:** New developers following the README hit unresolved imports, and the bench instructions point at nothing.

**Evidence notes:**
- `packages/map-toolkit/README.md:lines 63, 66 and 105-106` -- imports useCoffinCorner and deckgl/fiber; documents pnpm bench
- `packages/map-toolkit/package.json:lines 70-175 and 230` -- no ./deckgl/fiber export in the exports map; bench script runs vitest bench over src
- `packages/map-toolkit/src/deckgl/index.ts:lines 12-40` -- barrel exports CoffinCornerExtension but no useCoffinCorner

### EM-266 · The measurement spec requires calculation plus layer update in under...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `openspec/specs/bearing-range-measurement/spec.md:lines 332-339`, `packages/map-toolkit/src/deckgl/measurement-layer/measurement-layer.ts:lines 175-234`, `packages/map-toolkit/src/deckgl/measurement-layer/use-measurement.ts:lines 57-71 and 190`, `packages/map-toolkit/package.json:line 230` (4 refs)

The measurement spec requires calculation plus layer update in under 16.67ms per drag move, but no benchmark or timing test exists anywhere in the package, and the layer recomputes greatCirclePoints (64 segments), distance and bearing in renderLayers and again in the hook on every drag update.

**Why it matters:** The frame-budget requirement is asserted but unverified, so regressions in the drag path would not be caught before users feel them.

**Evidence notes:**
- `openspec/specs/bearing-range-measurement/spec.md:lines 332-339` -- SHALL render within 60fps frame budget; total execution time less than 16.67ms
- `packages/map-toolkit/src/deckgl/measurement-layer/measurement-layer.ts:lines 175-234` -- renderLayers builds great-circle vertices and label via geoDistance and geoBearing each render
- `packages/map-toolkit/src/deckgl/measurement-layer/use-measurement.ts:lines 57-71 and 190` -- deriveMeasurement recomputes distance and bearing on each hook render
- `packages/map-toolkit/package.json:line 230` -- bench script exists but find over src shows no *.bench.ts files

### EM-277 · With size small, SelectField and ComboBoxField drop the visible label...

Confidence: INFERRED
Category: product-user
Severity: high
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/select-field/index.tsx:lines 79-107`, `packages/design-toolkit/src/components/combobox-field/index.tsx:lines 96 and 134-142`, `packages/design-toolkit/src/components/text-field/index.tsx:line 67`, `packages/design-toolkit/src/components/combobox-field/combobox-field.test.tsx:lines 375-383` (4 refs)

With size small, SelectField and ComboBoxField drop the visible label and description but, unlike TextField, TextAreaField, DateField and TimeField, never forward the label prop as aria-label, so a small Select or ComboBox given only a label has no accessible name; the ComboBox small-size test passes only because it also supplies aria-label.

**Why it matters:** Accessibility regression risk: screen reader users get an unnamed select button or combobox in dense layouts unless every caller remembers to pass aria-label.

**Evidence notes:**
- `packages/design-toolkit/src/components/select-field/index.tsx:lines 79-107` -- showLabel is false when small and no aria-label is set anywhere in the file
- `packages/design-toolkit/src/components/combobox-field/index.tsx:lines 96 and 134-142` -- label rendered only when not small; no aria-label
- `packages/design-toolkit/src/components/text-field/index.tsx:line 67` -- aria-label={labelProp} always set on TextField (same in text-area-field line 72, date-field line 145, time-field line 89)
- `packages/design-toolkit/src/components/combobox-field/combobox-field.test.tsx:lines 375-383` -- small-size test passes aria-label explicitly

### EM-278 · AccordionHeader injects a Kebab icon child, icon variant and disabled...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/accordion/header.tsx:lines 66-80`, `packages/design-toolkit/src/components/accordion/accordion.docs.mdx:lines 36-58`, `packages/design-toolkit/src/components/accordion/accordion.stories.tsx:lines 85-91` (3 refs)

AccordionHeader injects a Kebab icon child, icon variant and disabled state into every DTK Button inside it through a non-slotted ButtonContext, so the documented and Storybook MenuTrigger example (a bare Button with no aria-label) renders an icon-only menu button with no accessible name; the Accordion family has no unit tests.

**Why it matters:** Copying the documented pattern ships an unlabeled menu button and nothing in tests or types would flag it.

**Evidence notes:**
- `packages/design-toolkit/src/components/accordion/header.tsx:lines 66-80` -- ButtonContext value sets children Kebab icon, variant icon, isDisabled, className
- `packages/design-toolkit/src/components/accordion/accordion.docs.mdx:lines 36-58` -- With Menu example uses a bare Button inside MenuTrigger
- `packages/design-toolkit/src/components/accordion/accordion.stories.tsx:lines 85-91` -- WithMenu story has Button with no aria-label

### EM-279 · Avatar sets role=img on its root after spreading props, so the role...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/avatar/index.tsx:lines 74-83`, `packages/design-toolkit/src/components/avatar/avatar.docs.mdx:lines 21 and 47`, `packages/design-toolkit/src/components/avatar/avatar.test.tsx:line 21` (3 refs)

Avatar sets role=img on its root after spreading props, so the role cannot be overridden, its children (fallback and badge content) become presentational, and a name exists only if the consumer passes aria-label on the root; the docs steer authors to imageProps.alt on the inner image, which is not expected to name a role=img container.

**Why it matters:** Avatars are likely announced as unnamed images and any status content placed inside is hidden from assistive technology.

**Evidence notes:**
- `packages/design-toolkit/src/components/avatar/index.tsx:lines 74-83` -- Root receives rest then role='img'; no default aria-label
- `packages/design-toolkit/src/components/avatar/avatar.docs.mdx:lines 21 and 47` -- accessibility shown via imageProps alt only
- `packages/design-toolkit/src/components/avatar/avatar.test.tsx:line 21` -- test asserts only that an img role exists

### EM-280 · StatusIndicator uses raw Tailwind utility classes (flex,...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/status-indicator/index.tsx:lines 51 and 57-58`, `packages/design-toolkit/.storybook/globals.css:lines 1-7`, `packages/design-toolkit/src/documentation/upgrades.docs.mdx:lines 243-249`, `packages/design-foundation/src/index.css:lines 79-82` (4 refs)

StatusIndicator uses raw Tailwind utility classes (flex, items-center, gap-s, min-w-m, justify-center) in its TSX and ships a data-testid on a production span, contradicting the Storybook rule that utilities must not be used in DTK components because consumer Tailwind does not scan DTK sources (the v9 upgrade removed the @source requirement).

**Why it matters:** The labelled variant's gap and min-width classes are generated only if the host app happens to use the same utilities, so spacing silently goes missing in consumer apps.

**Evidence notes:**
- `packages/design-toolkit/src/components/status-indicator/index.tsx:lines 51 and 57-58` -- data-testid on span and utility classNames on wrapper divs
- `packages/design-toolkit/.storybook/globals.css:lines 1-7` -- tw utility classes should not be used in DTK components; source(none) mimics app behavior
- `packages/design-toolkit/src/documentation/upgrades.docs.mdx:lines 243-249` -- v9 says remove the @source for design-toolkit from consumer css
- `packages/design-foundation/src/index.css:lines 79-82` -- only a few utilities (motion-safe, animate-*) are safelisted via @source inline

### EM-281 · Pagination renders a nav whose aria-label is hard-coded to Page N of...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/pagination/index.tsx:lines 58-64`, `packages/design-toolkit/src/components/pagination/prev.tsx:line 57`, `packages/design-toolkit/src/components/pagination/next.tsx:line 57`, `packages/design-toolkit/src/components/pagination/pages.tsx:lines 56-72` (4 refs)

Pagination renders a nav whose aria-label is hard-coded to Page N of M after spreading props, so consumers cannot supply their own landmark name, the name changes on every page turn, and the prev and next labels are fixed English strings; page buttons are toggle buttons that also set aria-current.

**Why it matters:** Pages with more than one pagination get indistinguishable landmark names and localization or a custom landmark label requires forking.

**Evidence notes:**
- `packages/design-toolkit/src/components/pagination/index.tsx:lines 58-64` -- nav spreads rest then aria-label with page and total
- `packages/design-toolkit/src/components/pagination/prev.tsx:line 57` -- aria-label Previous page
- `packages/design-toolkit/src/components/pagination/next.tsx:line 57` -- aria-label Next page
- `packages/design-toolkit/src/components/pagination/pages.tsx:lines 56-72` -- ToggleButton isSelected plus aria-current page

### EM-282 · User-facing and assistive strings are hard-coded English across...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/notice/list.tsx:line 168`, `packages/design-toolkit/src/components/video/index.tsx:lines 124 and 155`, `packages/design-toolkit/src/components/audio/index.tsx:line 124`, `packages/design-toolkit/src/components/clock/index.tsx:lines 19-23` (4 refs)

User-facing and assistive strings are hard-coded English across components (Clear All, Loading video, Unable to load audio/video file, Next page, Previous page, Page N of M) and no component in this scope uses react-aria locale utilities or an I18nProvider; only the media-chrome lang prop is wired for localization and Clock defaults to an en-US UTC formatter.

**Why it matters:** Non-English deployments cannot localize these strings without forking, and RAC's localized labels will mix with English DTK labels.

**Evidence notes:**
- `packages/design-toolkit/src/components/notice/list.tsx:line 168` -- Clear All literal
- `packages/design-toolkit/src/components/video/index.tsx:lines 124 and 155` -- Unable to load video file and Loading video aria-label
- `packages/design-toolkit/src/components/audio/index.tsx:line 124` -- Unable to load audio file
- `packages/design-toolkit/src/components/clock/index.tsx:lines 19-23` -- DEFAULT_FORMATTER en-US timeZone UTC hour12 false

### EM-283 · Checkbox and Switch monkey-patch the native focus() method on their...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/hooks/use-prevent-scroll-focus/index.ts:lines 44-80`, `packages/design-toolkit/src/components/checkbox/index.tsx:line 80`, `packages/design-toolkit/src/components/switch/index.tsx:line 47`, `packages/design-toolkit/src/index.ts:line 418` (4 refs)

Checkbox and Switch monkey-patch the native focus() method on their root node and on input elements found at ref-attach time to force preventScroll, swallow any failure silently, never restore the originals on detach and miss inputs rendered later; the publicly exported usePreventScrollFocus hook has no tests.

**Why it matters:** Tabbing to an off-screen checkbox or switch does not scroll it into view, a keyboard-accessibility trade-off nobody recorded, and a change in when RAC renders the input silently disables the patch.

**Evidence notes:**
- `packages/design-toolkit/src/hooks/use-prevent-scroll-focus/index.ts:lines 44-80` -- assigns node.focus and input.focus wrappers inside try/catch; any-cast ref assignment
- `packages/design-toolkit/src/components/checkbox/index.tsx:line 80` -- usePreventScrollFocus(ref) passed to AriaCheckbox
- `packages/design-toolkit/src/components/switch/index.tsx:line 47` -- usePreventScrollFocus(ref)
- `packages/design-toolkit/src/index.ts:line 418` -- hook is part of the public root export

### EM-284 · TooltipTrigger assumes its children are exactly [trigger element,...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/tooltip/trigger.tsx:lines 37-52`, `packages/design-toolkit/package.json:line 492` (2 refs)

TooltipTrigger assumes its children are exactly [trigger element, Tooltip] (read with Children.toArray and cast), that the trigger is a single React element accepting a ref, and keeps a React-version branch (parseInt(version) < 19) that is dead because peers require React 19; violations throw or lose the ref at runtime and two ts-expect-error comments hide the typing.

**Why it matters:** Wrapping a fragment, string or extra sibling inside TooltipTrigger fails in ways the types do not catch.

**Evidence notes:**
- `packages/design-toolkit/src/components/tooltip/trigger.tsx:lines 37-52` -- Children.toArray cast, version check, ts-expect-error on ref handling
- `packages/design-toolkit/package.json:line 492` -- react peer dependency is ^19

### EM-285 · ClassificationBanner and ClassificationBadge are purely...

Confidence: INFERRED
Category: business-scope
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/classification-banner/index.tsx:lines 21-29 and 61-69`, `packages/design-toolkit/src/components/classification-badge/index.tsx:lines 21-30 and 92`, `packages/design-toolkit/src/components/classification-banner/classification-banner.docs.mdx:lines 38-46` (3 refs)

ClassificationBanner and ClassificationBadge are purely presentational: variant (styling) and children (text) are independent, default text is informal title-case (for example Top Secret/SCI), the default variant is missing, nothing validates that the displayed text matches the level or any marking standard, and the banner is a plain div with no landmark role or label.

**Why it matters:** Teams in government environments must supply correctly formatted markings and any compliance logic themselves; the component can show a secret-styled banner with unclassified text without error.

**Evidence notes:**
- `packages/design-toolkit/src/components/classification-banner/index.tsx:lines 21-29 and 61-69` -- fallbackContent map, variant default missing, children || fallback in a div
- `packages/design-toolkit/src/components/classification-badge/index.tsx:lines 21-30 and 92` -- same pattern; docs example overrides text with TOP SECRET//NOFORN
- `packages/design-toolkit/src/components/classification-banner/classification-banner.docs.mdx:lines 38-46` -- variants table presents default text as the label per level

### EM-286 · useCoordinateCopy's fallback path ignores the boolean returned by...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/hooks/coordinate-field/use-coordinate-copy.ts:lines 105-135`, `packages/design-toolkit/src/hooks/coordinate-field/use-coordinate-copy.ts:lines 156-175` (2 refs)

useCoordinateCopy's fallback path ignores the boolean returned by document.execCommand copy and sets the Check feedback state regardless, and any navigator.clipboard rejection (permission denied, insecure context) is swallowed and silently routed to this fallback.

**Why it matters:** Where copying is blocked the user sees a success tick although nothing reached the clipboard.

**Evidence notes:**
- `packages/design-toolkit/src/hooks/coordinate-field/use-coordinate-copy.ts:lines 105-135` -- execCommand return value unused; setCopiedFormat called after it inside try
- `packages/design-toolkit/src/hooks/coordinate-field/use-coordinate-copy.ts:lines 156-175` -- writeText failure caught with catch (_err) and falls back

### EM-287 · The in-package upgrade guide ends at v10, while v11.0.0 (ColorPicker...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/documentation/upgrades.docs.mdx:lines 5-16`, `packages/design-toolkit/CHANGELOG.md:lines 3-7`, `packages/design-toolkit/CHANGELOG.md:lines 49-61`, `AGENTS.md:section Decision Heuristics` (4 refs)

The in-package upgrade guide ends at v10, while v11.0.0 (ColorPicker allowNull renamed to allowEmptySelection; Table controlled-state and callback signature changes) and v12.0.0 (classNames prop changed from string to object) are recorded as breaking changes only in the CHANGELOG, although root AGENTS.md requires a migration path for breaking changes.

**Why it matters:** Consumers upgrading from v10 have no in-repo migration guide for two major versions.

**Evidence notes:**
- `packages/design-toolkit/src/documentation/upgrades.docs.mdx:lines 5-16` -- upgrade guide index lists v10 down to v5 only
- `packages/design-toolkit/CHANGELOG.md:lines 3-7` -- 12.0.0 major: classnames prop from string to object
- `packages/design-toolkit/CHANGELOG.md:lines 49-61` -- 11.0.0 majors: ColorPicker rename and Table controlled-state breaking changes
- `AGENTS.md:section Decision Heuristics` -- changing public APIs requires stating semver implication and migration path

### EM-294 · Pasting a single decimal number such as 40.7128 into one coordinate...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.ts:lines 893 and 917-928`, `packages/design-toolkit/src/hooks/coordinate-field/use-coordinate-paste.ts:lines 184-193`, `packages/design-toolkit/src/components/coordinate-field/coordinate-field.test.tsx:lines 1302-1313` (3 refs)

Pasting a single decimal number such as 40.7128 into one coordinate segment is intercepted and rejected. isCompleteCoordinate counts digit groups with /\d+/g so '40.7128' counts as two numbers, the paste is preventDefault-ed, parsing fails and onError('Invalid coordinate format') fires. The docstring says single-segment pastes are not intercepted, and tests only cover the integer '42'.

**Why it matters:** Users cannot paste a decimal latitude or longitude into an individual segment, and the field raises a misleading format error.

**Evidence notes:**
- `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.ts:lines 893 and 917-928` -- docstring says it avoids intercepting single-segment pastes, code treats numbers.length >= 2 as complete
- `packages/design-toolkit/src/hooks/coordinate-field/use-coordinate-paste.ts:lines 184-193` -- preventDefault when isCompleteCoordinate is true, then parse and onError on zero matches
- `packages/design-toolkit/src/components/coordinate-field/coordinate-field.test.tsx:lines 1302-1313` -- only pastes '42' into a segment and expects it to be kept

### EM-295 · Every parse assumes latitude-first axis order ('LATLON') and an...

Confidence: INFERRED
Category: product-user
Severity: high
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.ts:lines 593, 649 and 966`, `packages/design-toolkit/src/components/coordinate-field/types.ts:lines 66-69`, `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.ts:lines 286-315` (3 refs)

Every parse assumes latitude-first axis order ('LATLON') and an implicit WGS84 datum, with no setting for either. A plain DD paste such as '-74.006, 40.7128' (longitude first, as in GeoJSON) is accepted as lat -74.006, lon 40.7128 with no disambiguation dialog.

**Why it matters:** Reversed or non-WGS84 inputs that happen to be in range silently land at the wrong location instead of being rejected.

**Evidence notes:**
- `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.ts:lines 593, 649 and 966` -- createCoordinate(coordinateSystems[format], 'LATLON') hard-coded for typing and paste
- `packages/design-toolkit/src/components/coordinate-field/types.ts:lines 66-69` -- CoordinateValue is only lat and lon numbers, no datum or axis-order field
- `packages/design-toolkit/src/components/coordinate-field/coordinate-utils.ts:lines 286-315` -- DD regex accepts bare 'a, b' with no hemisphere letters, so axis order cannot be inferred

### EM-296 · CoordinateField docs claim WCAG 2.1 AA, announced errors and...

Confidence: CONFLICTING
Category: product-user
Severity: high
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/coordinate-field/coordinate-field.docs.mdx:lines 726, 741 and 744`, `packages/design-toolkit/src/hooks/coordinate-field/use-coordinate-field.ts:lines 200-226`, `packages/design-toolkit/src/components/coordinate-field/index.tsx:line 453`, `packages/design-toolkit/src/components/coordinate-field/segment.tsx:lines 195-223` (4 refs)

CoordinateField docs claim WCAG 2.1 AA, announced errors and real-time validation feedback, but the code has no live region and exposes state only on the role=group wrapper. Segments carry no aria-invalid or aria-describedby. aria-describedby lists the description id even when the description is not rendered (small size or invalid). aria-required and aria-invalid sit on role=group, and the label htmlFor points at a div.

**Why it matters:** Screen reader users moving between segments are unlikely to hear validation errors, and the published compliance claim cannot be relied on without an audit.

**Evidence notes:**
- `packages/design-toolkit/src/components/coordinate-field/coordinate-field.docs.mdx:lines 726, 741 and 744` -- WCAG 2.1 AA compliant, errors announced via ARIA live regions, validation announced in real-time
- `packages/design-toolkit/src/hooks/coordinate-field/use-coordinate-field.ts:lines 200-226` -- describedByIds includes descriptionId whenever description is truthy, fieldProps puts aria-required and aria-invalid on role group, labelProps htmlFor is the group id
- `packages/design-toolkit/src/components/coordinate-field/index.tsx:line 453` -- description is rendered only when not small and (not invalid or disabled), so the referenced id can be absent
- `packages/design-toolkit/src/components/coordinate-field/segment.tsx:lines 195-223` -- input sets aria-label and aria-disabled only, no aria-invalid, no describedby, readOnly segments get tabIndex -1

### EM-297 · In controlled mode a parent cannot clear half-typed segments by...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/hooks/coordinate-field/use-coordinate-field-state.ts:lines 215-240`, `packages/design-toolkit/src/components/coordinate-field/coordinate-field.test.tsx:lines 700-725` (2 refs)

In controlled mode a parent cannot clear half-typed segments by setting value to null. The echo guard treats a value equal to the last emitted onChange value (including null) as an echo and skips resyncing, so only a different non-echo value, or a remount, resets the segments.

**Why it matters:** A form 'Reset' button wired to value={null} can leave stale text in the field while the model says empty.

**Evidence notes:**
- `packages/design-toolkit/src/hooks/coordinate-field/use-coordinate-field-state.ts:lines 215-240` -- isEchoOfEmit true when value === lastEmitted (null === null) so convertValueToSegmentsOrClear is skipped
- `packages/design-toolkit/src/components/coordinate-field/coordinate-field.test.tsx:lines 700-725` -- tests cover keeping segments on echo, none cover a parent-initiated reset to null after a partial edit

### EM-298 · Table accessibility gaps contradict the docs claims of keyboard...

Confidence: CONFLICTING
Category: product-user
Severity: high
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/table/index.tsx:lines 384-406`, `packages/design-toolkit/src/components/table/row.tsx:lines 54-71`, `packages/design-toolkit/src/components/table/header-cell.tsx:line 78`, `packages/design-toolkit/src/components/table/table.docs.mdx:lines 349-352` (4 refs)

Table accessibility gaps contradict the docs claims of keyboard navigation and screen reader support for selection. The selection checkboxes in the header and rows have no accessible name. Without showCheckbox, row selection is a mouse-only onClick on the tr. Every column header menu button shares the label 'Menu'. Rows expose only data-selected, not aria-selected.

**Why it matters:** Selection and per-column actions are hard to use or unnamed for assistive technology, and the docs overstate current behaviour.

**Evidence notes:**
- `packages/design-toolkit/src/components/table/index.tsx:lines 384-406` -- Checkbox rendered with isSelected and onChange only, no aria-label or children
- `packages/design-toolkit/src/components/table/row.tsx:lines 54-71` -- tr onClick calls row.toggleSelected, no tabIndex, role, key handler or aria-selected
- `packages/design-toolkit/src/components/table/header-cell.tsx:line 78` -- aria-label='Menu' identical for every column
- `packages/design-toolkit/src/components/table/table.docs.mdx:lines 349-352` -- claims keyboard navigation for row actions and screen reader support for selection state

### EM-299 · Row Move Up and Move Down eligibility, and the numeral column, assume...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/table/row-ordering-feature.ts:lines 190-204 and 244-274`, `packages/design-toolkit/src/components/table/index.tsx:line 375`, `packages/design-toolkit/src/components/table/table.test.tsx:lines 138, 152, 169, 184, 203, 230 and 257`, `node_modules/.pnpm/@tanstack+react-table@9.0.0_react-dom@19.2.3_react@19.2.3__react@19.2.3/node_modules/@tanstack/table-core/dist/features/row-sorting/createSortedRowModel.js:compareRows tie-break` (4 refs)

Row Move Up and Move Down eligibility, and the numeral column, assume the displayed order equals data order. They use row.index (the original data index, preserved by sorting) as a position in getRowModel().rows. Every move test runs with enableSorting false and none use pageSize, so sorted or paginated tables are unverified.

**Why it matters:** With the default enableSorting true, Move Up/Down can be wrongly enabled, disabled or no-op, and row numerals scramble after a sort.

**Evidence notes:**
- `packages/design-toolkit/src/components/table/row-ordering-feature.ts:lines 190-204 and 244-274` -- findUnpinnedNeighbor(table.getRowModel().rows, row.index, +/-1)
- `packages/design-toolkit/src/components/table/index.tsx:line 375` -- numeral cell renders row.index + 1
- `packages/design-toolkit/src/components/table/table.test.tsx:lines 138, 152, 169, 184, 203, 230 and 257` -- all manual row order tests pass enableSorting={false}
- `node_modules/.pnpm/@tanstack+react-table@9.0.0_react-dom@19.2.3_react@19.2.3__react@19.2.3/node_modules/@tanstack/table-core/dist/features/row-sorting/createSortedRowModel.js:compareRows tie-break` -- sorted rows keep original row.index, ties resolved with rowA.index - rowB.index

### EM-300 · Table silently reserves identifiers. Row ids fall back to the array...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/table/index.tsx:lines 76-78`, `openspec/specs/table-state-management/spec.md:lines 90-94`, `packages/design-toolkit/src/components/table/constants/table.ts:lines 23-27`, `packages/design-toolkit/src/components/table/utils.ts:lines 42 and 60` (4 refs)

Table silently reserves identifiers. Row ids fall back to the array index when id is falsy (0 or empty string), which can collide with a real id at that index (for example id 0 at index 1 next to id 1) and corrupt selection, pinning and ordering keyed by id. Consumer column ids 'numeral', 'selection' and 'kebab' are treated as meta columns, losing their header menu and column ordering.

**Why it matters:** Numeric id 0 data or a column named selection misbehaves without any error, and nothing in the docs or types forbids either.

**Evidence notes:**
- `packages/design-toolkit/src/components/table/index.tsx:lines 76-78` -- row.id ? row.id.toString() : index.toString()
- `openspec/specs/table-state-management/spec.md:lines 90-94` -- documents the falsy-id index fallback as a limitation but not collisions
- `packages/design-toolkit/src/components/table/constants/table.ts:lines 23-27` -- HeaderColumnAction ids numeral, kebab, selection
- `packages/design-toolkit/src/components/table/utils.ts:lines 42 and 60` -- isMetaColumnId excludes these ids from reorder and header menus

### EM-301 · Stepper accessibility spec is largely unimplemented. The spec...

Confidence: CONFLICTING
Category: product-user
Severity: high
First seen: 2026-12-03
Evidence: `openspec/specs/stepper-accessibility/spec.md:lines 25, 29, 67, 75 and 86`, `packages/design-toolkit/src/components/stepper/panel.tsx:lines 76-83`, `packages/design-toolkit/src/components/stepper/step.tsx:line 88`, `packages/design-toolkit/src/components/stepper/list.tsx:lines 125-154`, `packages/design-toolkit/src/components/stepper/stepper.tsx:line 156` (5 refs)

Stepper accessibility spec is largely unimplemented. The spec requires role=group with aria-label, a nav labelled Steps, an aria-live polite region, focus moving to the new panel, and panels labelled by the step. The code has none of these. StepperPanel sets aria-labelledby to stepper-step-N but no element ever receives that id, and each step's aria-label 'Step N of M' replaces its visible title. Arrow keys call goToStep (navigate) from the current step rather than moving focus.

**Why it matters:** The step panel has a dangling label, step names carry no title, validation blocks are silent, and a team trusting the spec will assume wizard accessibility that does not exist.

**Evidence notes:**
- `openspec/specs/stepper-accessibility/spec.md:lines 25, 29, 67, 75 and 86` -- role group, role navigation with aria-label Steps, aria-live announcements, focus moves to first focusable in panel
- `packages/design-toolkit/src/components/stepper/panel.tsx:lines 76-83` -- aria-labelledby={stepper-step-index} while StepperStep never sets an id attribute
- `packages/design-toolkit/src/components/stepper/step.tsx:line 88` -- aria-label Step N of M overrides the visible label
- `packages/design-toolkit/src/components/stepper/list.tsx:lines 125-154` -- arrow key handler calls goToStep(targetKey) from currentStep, plain nav element without aria-label
- `packages/design-toolkit/src/components/stepper/stepper.tsx:line 156` -- root is a plain div with no role

### EM-302 · Stepper step order is mount (registration) order and a step added...

Confidence: CONFLICTING
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `openspec/specs/stepper-state-management/spec.md:lines 89-90`, `packages/design-toolkit/src/components/stepper/use-stepper-state.ts:line 248`, `packages/design-toolkit/src/components/stepper/use-stepper-state.test.ts:lines 159-170 and 624-633`, `packages/design-toolkit/src/components/stepper/stepper.test.tsx:lines 644-675` (4 refs)

Stepper step order is mount (registration) order and a step added later is appended to the end, contradicting the state-management spec that a step added between others slots in between. Step numbers and Next/Back follow this appended order, and the dynamic-step test passes only because the appended step-3 takes the label 'Step 2 of 3'.

**Why it matters:** Conditionally rendered or reordered steps get wrong numbering and navigation order, and the existing tests encode the divergence instead of catching it.

**Evidence notes:**
- `openspec/specs/stepper-state-management/spec.md:lines 89-90` -- steps [step-1, step-3] with step-2 added between becomes [step-1, step-2, step-3]
- `packages/design-toolkit/src/components/stepper/use-stepper-state.ts:line 248` -- orderedSteps.current.push(key) appends in registration order
- `packages/design-toolkit/src/components/stepper/use-stepper-state.test.ts:lines 159-170 and 624-633` -- tests assert insertion order, e.g. register step-3, step-1, step-2 yields [step-3, step-1, step-2]
- `packages/design-toolkit/src/components/stepper/stepper.test.tsx:lines 644-675` -- conditionally rendered step-2 between step-1 and step-3 only asserts a button named Step 2 of 3 exists

### EM-303 · QueryBuilder's icon-only Remove, Clone and Lock buttons likely have...

Confidence: CONFLICTING
Category: product-user
Severity: high
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/query-builder/actions.tsx:lines 38-47, 65-74 and 96-105`, `packages/design-toolkit/src/components/button/index.tsx:lines 91-92`, `node_modules/.pnpm/react-aria@3.48.0_react-dom@19.2.3_react@19.2.3__react@19.2.3/node_modules/react-aria/dist/private/utils/filterDOMProps.mjs:lines 11-36`, `packages/design-toolkit/src/components/query-builder/query-builder.docs.mdx:lines 74-76` (4 refs)

QueryBuilder's icon-only Remove, Clone and Lock buttons likely have no accessible name and ignore RQB's disabled flag. They spread react-querybuilder's ActionProps (title, disabled) onto the design-toolkit Button, which hands them to react-aria-components Button, and that only forwards id, aria-* and a few global attributes (not title or disabled). The docs promise ARIA labels on all interactive elements. Not verified in a browser.

**Why it matters:** Screen reader users hear 'button' for delete, clone and lock, and locked rules may keep an enabled-looking action button.

**Evidence notes:**
- `packages/design-toolkit/src/components/query-builder/actions.tsx:lines 38-47, 65-74 and 96-105` -- Button with Icon only, {...rest} carries title and disabled from RQB
- `packages/design-toolkit/src/components/button/index.tsx:lines 91-92` -- forwards rest straight to AriaButton
- `node_modules/.pnpm/react-aria@3.48.0_react-dom@19.2.3_react@19.2.3__react@19.2.3/node_modules/react-aria/dist/private/utils/filterDOMProps.mjs:lines 11-36` -- allowed names are id, aria-label family, link props, dir lang hidden inert translate, no title
- `packages/design-toolkit/src/components/query-builder/query-builder.docs.mdx:lines 74-76` -- ARIA labels on all interactive elements

### EM-304 · QueryBuilder value editors have hand-rolled labelling and validation...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/query-builder/value-editor.tsx:lines 72, 109, 132, 162 and 190`, `packages/design-toolkit/src/components/query-builder/value-editor.tsx:lines 163 and 182`, `packages/design-toolkit/src/components/query-builder/value-editor.tsx:lines 265-283`, `packages/design-toolkit/src/components/query-builder/constants.ts:lines 13-21` (4 refs)

QueryBuilder value editors have hand-rolled labelling and validation messages. They set aria-labelledby to the field machine name (an id that normally does not exist) next to aria-label, the two range editors for between-style operators get identical labels, and multiple validation reasons are joined with the literal string '/n' rather than a newline.

**Why it matters:** Accessible names can be wrong or collide with unrelated element ids, and multi-reason errors render as one run-on string.

**Evidence notes:**
- `packages/design-toolkit/src/components/query-builder/value-editor.tsx:lines 72, 109, 132, 162 and 190` -- aria-labelledby={name} alongside aria-label={name}
- `packages/design-toolkit/src/components/query-builder/value-editor.tsx:lines 163 and 182` -- errorMessage={reasons?.join('/n')}
- `packages/design-toolkit/src/components/query-builder/value-editor.tsx:lines 265-283` -- start and end editors both spread the same props for multi-value operators
- `packages/design-toolkit/src/components/query-builder/constants.ts:lines 13-21` -- hard-coded multiValueOperators between, notBetween, during, overlapped, overlaps

### EM-305 · The header Close button on a FloatingCard removes the card inside the...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/floating-card/provider.tsx:lines 116 and 251-256`, `packages/design-toolkit/src/components/floating-card/types.ts:lines 87-96`, `packages/design-toolkit/src/components/floating-card/floating-card.test.tsx:lines 190-247` (3 refs)

The header Close button on a FloatingCard removes the card inside the provider but the card has no onClose or onOpenChange callback. A consumer that owns isOpen is never told, so its state stays true while the panel is gone and a toggle button needs an extra click to reopen.

**Why it matters:** Controlled usage of the documented isOpen prop drifts out of sync with what is on screen as soon as a user clicks the built-in Close.

**Evidence notes:**
- `packages/design-toolkit/src/components/floating-card/provider.tsx:lines 116 and 251-256` -- Close button calls closeCard which only unregisters the layout and ref
- `packages/design-toolkit/src/components/floating-card/types.ts:lines 87-96` -- FloatingCardProps has isOpen but no close callback
- `packages/design-toolkit/src/components/floating-card/floating-card.test.tsx:lines 190-247` -- controlled-visibility test and Close-button test are separate, their combination is untested

### EM-306 · FloatingCard move and resize are pointer-only. There is no keyboard...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/floating-card/panel.tsx:lines 129-152`, `packages/design-toolkit/src/components/floating-card/hooks/use-mouse-interaction.ts:lines 125-127`, `packages/design-toolkit/src/components/floating-card/styles.module.css:whole file`, `packages/design-toolkit/src/components/floating-card/floating-card.docs.mdx:lines 224-228` (4 refs)

FloatingCard move and resize are pointer-only. There is no keyboard handler anywhere in the component (no arrow-key move, no Escape, no focus handling on the dialog), resize handles are aria-hidden, and the CSS sets no touch-action so touch dragging can be taken over by browser scrolling. The a11y docs only vouch for header action buttons.

**Why it matters:** Keyboard and many touch users cannot reposition or resize cards, and the panel can sit over content they need.

**Evidence notes:**
- `packages/design-toolkit/src/components/floating-card/panel.tsx:lines 129-152` -- biome-ignore on pointer-only onPointerDown, handles are aria-hidden divs, role dialog with aria-modal false
- `packages/design-toolkit/src/components/floating-card/hooks/use-mouse-interaction.ts:lines 125-127` -- only pointermove, pointerup and pointercancel listeners
- `packages/design-toolkit/src/components/floating-card/styles.module.css:whole file` -- no touch-action or user-select rules found
- `packages/design-toolkit/src/components/floating-card/floating-card.docs.mdx:lines 224-228` -- accessibility section covers dialog role and action buttons only

### EM-307 · Drawer docs claim built-in ARIA roles and 'Focus management for panel...

Confidence: CONFLICTING
Category: product-user
Severity: high
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/drawer/drawer.docs.mdx:lines 176-179`, `packages/design-toolkit/src/components/drawer/menu-item.tsx:lines 63 and 85`, `packages/design-toolkit/src/components/drawer/view.tsx:line 60`, `packages/design-toolkit/src/components/drawer/close.tsx:line 54`, `packages/design-toolkit/src/components/drawer/index.tsx:lines 136-148` (5 refs)

Drawer docs claim built-in ARIA roles and 'Focus management for panel open/close', but the code has no focus handling, Escape key or inert/aria-hidden logic. Menu items are ToggleButtons forced to role=tab (with aria-pressed) inside a plain nav, views are role=tabpanel with no tablist or labelledby, and an icon-only menu item is unnamed unless the consumer passes aria-label because textValue only feeds the tooltip. DrawerClose has no default accessible name.

**Why it matters:** Keyboard and screen reader behaviour of the drawer is weaker than documented, and tab semantics without a tablist are invalid ARIA.

**Evidence notes:**
- `packages/design-toolkit/src/components/drawer/drawer.docs.mdx:lines 176-179` -- ARIA roles and keyboard support built-in, Focus management for panel open/close
- `packages/design-toolkit/src/components/drawer/menu-item.tsx:lines 63 and 85` -- role='tab' on ToggleButton, textValue only used for the tooltip
- `packages/design-toolkit/src/components/drawer/view.tsx:line 60` -- role='tabpanel' wrapper with no aria-labelledby
- `packages/design-toolkit/src/components/drawer/close.tsx:line 54` -- aria-label passes through only if the consumer supplies it
- `packages/design-toolkit/src/components/drawer/index.tsx:lines 136-148` -- drawer root is a plain div with data-open, no role, label or focus code

### EM-308 · When the Sidenav is collapsed, icon-only items and menus lose their...

Confidence: INFERRED
Category: product-user
Severity: high
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/sidenav/styles.module.css:lines 302-306`, `packages/design-toolkit/src/components/sidenav/item.tsx:lines 62 and 76`, `packages/design-toolkit/src/components/sidenav/menu.tsx:lines 94-106` (3 refs)

When the Sidenav is collapsed, icon-only items and menus lose their text label for assistive technology. Text rendered through TextContext gets the transient class, which is display none in the closed state. The collapsed SidenavMenu trigger renders only its icon, and textValue or title feeds only the tooltip. No aria-label appears anywhere in the sidenav code, stories or docs.

**Why it matters:** The default collapsed navigation rail is a row of unnamed buttons for screen reader users unless every consumer adds aria-label themselves.

**Evidence notes:**
- `packages/design-toolkit/src/components/sidenav/styles.module.css:lines 302-306` -- .transient is hidden under the group-closed variant
- `packages/design-toolkit/src/components/sidenav/item.tsx:lines 62 and 76` -- TextContext className includes transient, textValue rendered only inside Tooltip
- `packages/design-toolkit/src/components/sidenav/menu.tsx:lines 94-106` -- collapsed trigger Button contains only {icon}, title only in Tooltip

### EM-309 · Nine of the ten media-controls test files mock media-chrome's...

Confidence: CONFLICTING
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/media-controls/play-button.test.tsx:line 18`, `packages/design-toolkit/src/components/media-controls/index.tsx:line 67`, `node_modules/.pnpm/media-chrome@4.17.2_react@19.2.3/node_modules/media-chrome/dist/react/media-store.js:lines 56-90`, `packages/design-toolkit/src/components/media-controls/media-controls.docs.mdx:lines 214-219` (4 refs)

Nine of the ten media-controls test files mock media-chrome's media-store, so no test exercises a real media element or store. Only MediaControls throws without a MediaProvider. The individually exported buttons (play, seek, mute and others) silently become no-ops because media-chrome's hooks fall back to an identity dispatch when no store exists. The docs also promise announcements and focus management that the code does not implement.

**Why it matters:** A media-chrome upgrade or a button used outside MediaControls can break playback controls with green tests and no error, and announcement claims are unbacked.

**Evidence notes:**
- `packages/design-toolkit/src/components/media-controls/play-button.test.tsx:line 18` -- vi.mock('media-chrome/react/media-store') present in nine of the ten test files
- `packages/design-toolkit/src/components/media-controls/index.tsx:line 67` -- useMediaProviderGuard is called only inside MediaControls
- `node_modules/.pnpm/media-chrome@4.17.2_react@19.2.3/node_modules/media-chrome/dist/react/media-store.js:lines 56-90` -- useMediaDispatch and useMediaSelector fall back to identity when the context is null
- `packages/design-toolkit/src/components/media-controls/media-controls.docs.mdx:lines 214-219` -- claims focus management and screen reader announcements for state changes

### EM-320 · Gantt sizing (rows, scroll width, header, blocks, elapsed fill)...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: high
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/gantt/components/rows-virtualizer/styles.module.css:lines 19-28`, `packages/design-toolkit/src/components/gantt/components/content-row/styles.module.css:lines 22, 39-40 and 145`, `packages/design-toolkit/src/components/gantt/components/containers/internal/styles.module.css:lines 17 and 24`, `packages/design-toolkit/ARCHITECTURE.md:line 80`, `packages/design-toolkit/src/components/input/styles.module.css:line 17` (5 refs)

Gantt sizing (rows, scroll width, header, blocks, elapsed fill) depends on typed CSS attr() such as --height: attr(data-height px) with no fallback value; typed attr() is a recent CSS feature whose cross-browser support is not verified in this repo (outside knowledge suggests it is limited to recent Chromium-based browsers), and no doc or manifest states a browser requirement.

**Why it matters:** In a browser without typed attr() the Gantt's heights and widths resolve to unset and the chart would collapse or lose scrolling, with nothing telling consumers about the requirement.

**Evidence notes:**
- `packages/design-toolkit/src/components/gantt/components/rows-virtualizer/styles.module.css:lines 19-28` -- width and height come from attr(data-width px) and attr(data-height px) with no fallback
- `packages/design-toolkit/src/components/gantt/components/content-row/styles.module.css:lines 22, 39-40 and 145` -- row height, block height, elapsed percentage and marker min-height all via typed attr()
- `packages/design-toolkit/src/components/gantt/components/containers/internal/styles.module.css:lines 17 and 24` -- virtualized content height and sticky container height via attr()
- `packages/design-toolkit/ARCHITECTURE.md:line 80` -- says only that it runs in the consumer browser runtime; no browser baseline is stated
- `packages/design-toolkit/src/components/input/styles.module.css:line 17` -- same typed attr() pattern (with fallback) also used outside Gantt

### EM-321 · No Gantt file carries 'use client' or import 'client-only', unlike...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `.agents/components.md:lines 60-66 and 198`, `packages/design-toolkit/dist/components/gantt/context/index.js:lines 12-17`, `packages/design-toolkit/dist/components/kanban/kanban.js:line 14`, `packages/design-toolkit/src/components/gantt/utils/generation.ts:lines 25-27`, `packages/design-toolkit/src/components/gantt/hooks/use-root-element-height/index.ts:line 19`, `packages/design-toolkit/src/components/gantt/components/containers/internal/styles.module.css:line 33` (6 refs)

No Gantt file carries 'use client' or import 'client-only', unlike the family convention and the build step that marks client modules; the component also measures the DOM during render (header width yields zero chunks on first render, root clientHeight is read without a ResizeObserver, root uses h-full), so it needs a definite-height parent and a second render to show anything.

**Why it matters:** In a React Server Components app Gantt gets no client-boundary guard, server output is an empty timeline, and a container whose height changes after mount will not re-slice rows until another store update.

**Evidence notes:**
- `.agents/components.md:lines 60-66 and 198` -- components that only run on the client must start with 'use client' and import 'client-only'
- `packages/design-toolkit/dist/components/gantt/context/index.js:lines 12-17` -- built Gantt module has no 'use client' directive (dist is gitignored build output)
- `packages/design-toolkit/dist/components/kanban/kanban.js:line 14` -- built Kanban module has 'use client', showing the marker is added only where client-only is imported
- `packages/design-toolkit/src/components/gantt/utils/generation.ts:lines 25-27` -- returns no chunks when viewableRegionWidth is 0, which is the first-render value
- `packages/design-toolkit/src/components/gantt/hooks/use-root-element-height/index.ts:line 19` -- reads rootElement.clientHeight during render with no resize subscription
- `packages/design-toolkit/src/components/gantt/components/containers/internal/styles.module.css:line 33` -- .root uses h-full max-h-full so the parent must provide a height

### EM-322 · Row virtualization is only partly driven by rowHeightPx: the...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/gantt/store.ts:lines 37-43`, `packages/design-toolkit/src/components/gantt/utils/layout.ts:lines 99-119`, `packages/design-toolkit/src/components/gantt/components/content-row/styles.module.css:lines 23-24 and 145`, `packages/design-toolkit/src/components/gantt/gantt.docs.mdx:line 462`, `packages/design-toolkit/src/components/gantt/store.test.ts:lines 52-60`, `packages/design-toolkit/src/components/gantt/gantt.stories.tsx:lines 68-71` (6 refs)

Row virtualization is only partly driven by rowHeightPx: the rounded-scroll selector floors to the hard-coded 40px constant, marker height is fixed at 30px and row padding at 4.5px, and the slice has one row of overscan below and none above, contradicting the docs' claim of overscan above and below; tests cover only 40px although stories offer 35, 60 and 80.

**Why it matters:** With a non-default row height the rendered slice can lag the true scroll position and fixed-size markers can overflow, so custom row heights are effectively unverified.

**Evidence notes:**
- `packages/design-toolkit/src/components/gantt/store.ts:lines 37-43` -- roundedCurrentRowScrollPx uses GANTT_ROW_HEIGHT_PX constant, not the rowHeightPx prop
- `packages/design-toolkit/src/components/gantt/utils/layout.ts:lines 99-119` -- start index is floor(scroll/rowHeight) with no rows before it; ROW_VIRTUALIZATION_OVERSCAN is 1 and the count is forced odd
- `packages/design-toolkit/src/components/gantt/components/content-row/styles.module.css:lines 23-24 and 145` -- row padding 4.5px and marker min-height from fixed 30px data-height
- `packages/design-toolkit/src/components/gantt/gantt.docs.mdx:line 462` -- docs say a few extra rows are rendered above and below the viewport
- `packages/design-toolkit/src/components/gantt/store.test.ts:lines 52-60` -- rounding test uses the default GANTT_ROW_HEIGHT_PX only
- `packages/design-toolkit/src/components/gantt/gantt.stories.tsx:lines 68-71` -- story control offers rowHeightPx 35, 40, 60, 80

### EM-323 · Panel and content rows are matched only by index, and the virtualizer...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/gantt/components/rows-virtualizer/use-rendered-rows/index.ts:lines 31-43, 72-75 and 86-88`, `packages/design-toolkit/src/components/gantt/components/rows-virtualizer/index.tsx:line 62`, `packages/design-toolkit/src/components/gantt/components/content-row/index.tsx:lines 17-26`, `packages/design-toolkit/src/components/gantt/gantt.docs.mdx:line 474` (4 refs)

Panel and content rows are matched only by index, and the virtualizer clones each direct child to inject absolute positioning through its style prop; nothing validates equal counts or order, Children.count (counts null and false) drives scroll height and thresholds while Children.toArray (drops them) drives rendering, and fragments or wrapper components that do not forward style break layout.

**Why it matters:** Conditional rows, fragments or custom row wrappers produce misaligned panel and content rows, phantom scroll height or rows stacked at the top without any warning.

**Evidence notes:**
- `packages/design-toolkit/src/components/gantt/components/rows-virtualizer/use-rendered-rows/index.ts:lines 31-43, 72-75 and 86-88` -- cloneElement injects position/transform/style; toArray for rows; Children.count for virtualized height
- `packages/design-toolkit/src/components/gantt/components/rows-virtualizer/index.tsx:line 62` -- threshold totalRowsCount uses Children.count(children)
- `packages/design-toolkit/src/components/gantt/components/content-row/index.tsx:lines 17-26` -- relies on spread rest to receive the virtualizer-augmented style prop
- `packages/design-toolkit/src/components/gantt/gantt.docs.mdx:line 474` -- only a best-practice bullet asks for the same number and order of panel and content rows

### EM-324 · Total scroll width is the data span divided by msPerPx applied as a...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/gantt/components/rows-virtualizer/index.tsx:line 59`, `packages/design-toolkit/src/components/gantt/components/rows-virtualizer/styles.module.css:lines 19-20`, `packages/design-toolkit/src/components/gantt/constants.ts:lines 33-45`, `packages/design-toolkit/src/components/gantt/__fixtures__/index.ts:lines 16 and 23` (4 refs)

Total scroll width is the data span divided by msPerPx applied as a single element width; at fine timescales a long range can exceed browser maximum element dimensions (outside knowledge puts this at roughly 17M to 33M px depending on the browser; not verified in this repo), for example 1m is 750 ms per px so about five months reaches roughly 17M px, and no code or doc caps or warns about range and timescale combinations.

**Why it matters:** A consumer passing a multi-month range with a minute timescale may get a clipped or unscrollable timeline, a limit that is neither documented nor tested.

**Evidence notes:**
- `packages/design-toolkit/src/components/gantt/components/rows-virtualizer/index.tsx:line 59` -- width = (endMs - startMs) / msPerPx passed as data-width
- `packages/design-toolkit/src/components/gantt/components/rows-virtualizer/styles.module.css:lines 19-20` -- container width set from attr(data-width px)
- `packages/design-toolkit/src/components/gantt/constants.ts:lines 33-45` -- 1m interval over a fixed 80px chunk width
- `packages/design-toolkit/src/components/gantt/__fixtures__/index.ts:lines 16 and 23` -- largest fixture span is about 3.3 days

### EM-325 · Gantt content has no keyboard or screen reader model: only the panel...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/gantt/components/rows-virtualizer/index.tsx:lines 47 and 76`, `packages/design-toolkit/src/components/gantt/components/panel-row/index.tsx:lines 22-25`, `packages/design-toolkit/src/components/gantt/components/base-elements/range.tsx:lines 56-58`, `packages/design-toolkit/src/components/gantt/gantt.docs.mdx:lines 417-477` (4 refs)

Gantt content has no keyboard or screen reader model: only the panel side exposes list and listitem roles (with a biome-ignore), content rows, blocks and markers are plain divs with no roles, labels or focusability, and since rows are virtualized assistive tech sees only the rendered slice with no aria-setsize or aria-posinset; the docs contain no accessibility guidance.

**Why it matters:** The chart cannot be operated or understood without a pointer and sight unless consumers add roles and labels themselves, against the repo's accessibility-first constraint.

**Evidence notes:**
- `packages/design-toolkit/src/components/gantt/components/rows-virtualizer/index.tsx:lines 47 and 76` -- role list only on the panel virtualizer; content virtualizer passes no role
- `packages/design-toolkit/src/components/gantt/components/panel-row/index.tsx:lines 22-25` -- biome-ignore useSemanticElements and role listitem on a div
- `packages/design-toolkit/src/components/gantt/components/base-elements/range.tsx:lines 56-58` -- range elements are plain divs spreading HTMLAttributes
- `packages/design-toolkit/src/components/gantt/gantt.docs.mdx:lines 417-477` -- Important Notes and Best Practices sections have no accessibility content

### EM-326 · Large-dataset performance is assumed rather than measured: every...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/gantt/components/base-elements/range.tsx:lines 63-64`, `packages/design-toolkit/src/components/gantt/components/base-elements/use-range-element-layout/index.ts:lines 57-60`, `packages/design-toolkit/src/components/gantt/hooks/use-layout-subscription/index.ts:lines 28-45`, `packages/design-toolkit/src/components/gantt/context/temporal-data/index.tsx:lines 119-135`, `packages/design-toolkit/src/components/gantt/__fixtures__/index.ts:lines 48, 1475 and 2512` (5 refs)

Large-dataset performance is assumed rather than measured: every rendered block or marker is its own component that reads TemporalDataContext (so each currentTimeMs tick or region change re-renders all of them) and registers its own store subscription with a requestAnimationFrame per update, while consumers still build an element for every row; fixtures hold only 42 rows across three datasets and no benchmark exists.

**Why it matters:** Dashboards with thousands of rows or a ticking clock may exceed frame budget in ways nobody has profiled, and consumers own both the clock tick and data windowing.

**Evidence notes:**
- `packages/design-toolkit/src/components/gantt/components/base-elements/range.tsx:lines 63-64` -- Range reads renderedRegionBounds from TemporalDataContext on every render
- `packages/design-toolkit/src/components/gantt/components/base-elements/use-range-element-layout/index.ts:lines 57-60` -- each element calls useLayoutSubscription individually
- `packages/design-toolkit/src/components/gantt/hooks/use-layout-subscription/index.ts:lines 28-45` -- per-subscription requestAnimationFrame and cancelAnimationFrame on every store change
- `packages/design-toolkit/src/components/gantt/context/temporal-data/index.tsx:lines 119-135` -- currentTimeMs is part of the memoized context value
- `packages/design-toolkit/src/components/gantt/__fixtures__/index.ts:lines 48, 1475 and 2512` -- three datasets of 14 rows each

### EM-327 · Kanban moveCard builds new column arrays but updatePositions then...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/kanban/context.tsx:lines 180-184`, `packages/design-toolkit/src/components/kanban/context.tsx:lines 371, 383-395` (2 refs)

Kanban moveCard builds new column arrays but updatePositions then assigns card.position on the existing card objects, mutating cards that still belong to the previous state; consumers using frozen or Immer-managed state can hit a TypeError on drop, and memoized or time-travel snapshots see mutated cards.

**Why it matters:** State libraries that freeze objects (Redux Toolkit, Immer) or rely on referential equality can break or show stale cards after a move.

**Evidence notes:**
- `packages/design-toolkit/src/components/kanban/context.tsx:lines 180-184` -- updatePositions does c.position = index inside forEach
- `packages/design-toolkit/src/components/kanban/context.tsx:lines 371, 383-395` -- filter and spread copy arrays but reuse card object references before updatePositions runs

### EM-328 · Kanban drop resolution trusts the card position field stored in the...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/kanban/context.tsx:lines 160-176`, `packages/design-toolkit/src/hooks/kanban/index.ts:lines 57-60 and 124-128`, `packages/design-toolkit/src/components/kanban/kanban.docs.mdx:lines 71 and 263` (3 refs)

Kanban drop resolution trusts the card position field stored in the dnd-kit data rather than the array index, and column ids and card ids share one dnd-kit id space; consumers must keep position equal to index after adding or removing cards and keep ids unique across both, and nothing validates either.

**Why it matters:** Stale positions after consumer-side add or remove, or an id shared by a card and a column, send cards to the wrong slot or confuse collision detection.

**Evidence notes:**
- `packages/design-toolkit/src/components/kanban/context.tsx:lines 160-176` -- parseDropTarget uses overData.position for card drops and overData.cards.length for column drops
- `packages/design-toolkit/src/hooks/kanban/index.ts:lines 57-60 and 124-128` -- useDroppable id is column.id with column data; useSortable id is card.id with card data
- `packages/design-toolkit/src/components/kanban/kanban.docs.mdx:lines 71 and 263` -- position documented as 0-indexed; add-card example sets position to cards.length by hand

### EM-329 · Tree forwards onSelectionChange only when selectedKeys is supplied...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/tree/index.tsx:lines 209-216 and 244`, `packages/design-toolkit/src/components/tree/types.ts:lines 34-37`, `packages/design-toolkit/src/components/tree/tree.docs.mdx:lines 223-231 and 348` (3 refs)

Tree forwards onSelectionChange only when selectedKeys is supplied (controlled) and swallows the 'all' selection, and TreeProps omits defaultSelectedKeys; in an uncontrolled static tree the callback never fires, and select-all gestures are silently ignored, while the docs present onSelectionChange as a plain callback.

**Why it matters:** Consumers who expect selection events from an uncontrolled tree, or from select-all, get silence and out-of-sync state.

**Evidence notes:**
- `packages/design-toolkit/src/components/tree/index.tsx:lines 209-216 and 244` -- handler drops selection === 'all'; onSelectionChange wired only when selectedKeys is truthy
- `packages/design-toolkit/src/components/tree/types.ts:lines 34-37` -- defaultSelectedKeys and selectedKeys omitted from the React Aria props
- `packages/design-toolkit/src/components/tree/tree.docs.mdx:lines 223-231 and 348` -- onSelectionChange documented without the controlled-only condition

### EM-330 · The per-item visibility toggle in TreeItemContent is an icon-only...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/tree/item-content.tsx:lines 100-111`, `packages/design-toolkit/src/components/tree/index.tsx:line 136`, `packages/design-toolkit/src/components/tree/tree.test.tsx:lines 20-43` (3 refs)

The per-item visibility toggle in TreeItemContent is an icon-only Button (Show or Hide icon) with no aria-label or visible text, it renders by default because showVisibility defaults to true, and no test asserts its accessible name.

**Why it matters:** Screen reader users meet an unlabeled button on every row of a default tree, an accessibility gap that is easy to miss without a test.

**Evidence notes:**
- `packages/design-toolkit/src/components/tree/item-content.tsx:lines 100-111` -- Button variant icon with only an Icon child; no aria-label set in this file
- `packages/design-toolkit/src/components/tree/index.tsx:line 136` -- showVisibility = true by default
- `packages/design-toolkit/src/components/tree/tree.test.tsx:lines 20-43` -- single render test asserting only the treegrid role

### EM-331 · CarouselGallery offsets thumbnails by translating every item using...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/carousel/gallery.tsx:lines 30-34 and 65-80`, `packages/design-toolkit/src/components/carousel/gallery.tsx:line 103`, `packages/design-toolkit/src/components/carousel/style.module.css:line 37`, `packages/design-toolkit/src/components/carousel/position.tsx:line 37` (4 refs)

CarouselGallery offsets thumbnails by translating every item using the first thumbnail's measured width, which assumes equal-width thumbnails and ignores the gap-x-s spacing, uses an unexplained constant of 2 leading items, and renders every thumbnail img eagerly with no lazy loading or windowing; the carousel is also controlled-only with no clamping of an out-of-range currentPosition.

**Why it matters:** Selected-thumbnail alignment can drift with custom sizing, large item sets load all thumbnails up front, and a stale currentPosition after items shrink shows an empty viewer and a bad counter.

**Evidence notes:**
- `packages/design-toolkit/src/components/carousel/gallery.tsx:lines 30-34 and 65-80` -- VISIBLE_ITEMS_BEFORE_SELECTED = 2; offset = currentPosition * -width + width * 2 from children[0] rect
- `packages/design-toolkit/src/components/carousel/gallery.tsx:line 103` -- plain img for every item, no loading attribute
- `packages/design-toolkit/src/components/carousel/style.module.css:line 37` -- gallery container uses gap-x-s between items
- `packages/design-toolkit/src/components/carousel/position.tsx:line 37` -- renders currentPosition + 1 over items.length with no bounds check

### EM-332 · ColorPicker builds its label element id with uuid({ path: [label] }),...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/components/color-picker/index.tsx:lines 281, 175, 207 and 369`, `packages/core/src/utility/uuid/index.ts:lines 36-49` (2 refs)

ColorPicker builds its label element id with uuid({ path: [label] }), which is deterministic, so two pickers with the same label text on one page share an id and aria-labelledby resolves ambiguously.

**Why it matters:** Forms with repeated labels such as 'Color' get duplicate DOM ids and one picker may be labelled by another's label text.

**Evidence notes:**
- `packages/design-toolkit/src/components/color-picker/index.tsx:lines 281, 175, 207 and 369` -- labelId = uuid({ path: [label] }) used for Label id and aria-labelledby
- `packages/core/src/utility/uuid/index.ts:lines 36-49` -- docs show identical paths always produce the same id

### EM-334 · Neither generator removes orphaned output. Deleting or renaming a...

Confidence: CONFIRMED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `tooling/smeegl/src/build-react-files.ts:lines 35-36, 64 and 76-90`, `packages/icons/package.json:lines 326-327`, `packages/icons/tsdown.config.ts:lines 18-31`, `packages/ntds/tsdown.config.ts:lines 26-27 and 39` (4 refs)

Neither generator removes orphaned output. Deleting or renaming a source SVG leaves its old generated tsx in src/icons (icons) or src/core (ntds); the regenerated index barrel drops it, but the tsdown entry globs still compile it and the auto-generated exports map still publishes it.

**Why it matters:** A rename that looks like a removal still ships the old subpath, so renames silently stay non-breaking in the wrong direction and dead symbols accumulate in the published surface.

**Evidence notes:**
- `tooling/smeegl/src/build-react-files.ts:lines 35-36, 64 and 76-90` -- creates the output dir and writes files and index.ts; no deletion of stale files
- `packages/icons/package.json:lines 326-327` -- generate and generate:icons (svgr) have no clean or rm step
- `packages/icons/tsdown.config.ts:lines 18-31` -- entry glob src/icons with exports true regenerates package.json exports from whatever files exist
- `packages/ntds/tsdown.config.ts:lines 26-27 and 39` -- entry glob src/**/*.{ts,tsx} with custom exports

### EM-335 · svgr forces viewBox 0 0 24 24 on every icon regardless of the source...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/icons/svgr.config.mjs:lines 56-59`, `packages/icons/src/svg/mercator-projection.svg:line 1`, `packages/icons/src/icons/mercator-projection.tsx:line 31`, `packages/icons/README.md:lines 12, 159 and 180` (4 refs)

svgr forces viewBox 0 0 24 24 on every icon regardless of the source file. mercator-projection.svg is an 18x18 artwork (viewBox 0 0 18 18) so it renders at 75 percent scale pinned top-left, and connection.svg and problem.svg are 24x25 sources forced to 24x24. The 'all icons are 24x24' rule is enforced nowhere.

**Why it matters:** MercatorProjection (published since 3.0.0) is visibly undersized and misaligned next to its siblings, and nothing would catch the next off-grid SVG a designer hands over.

**Evidence notes:**
- `packages/icons/svgr.config.mjs:lines 56-59` -- svgProps: fill none, viewBox 0 0 24 24 applied to all components
- `packages/icons/src/svg/mercator-projection.svg:line 1` -- width 18 height 18 viewBox 0 0 18 18
- `packages/icons/src/icons/mercator-projection.tsx:line 31` -- viewBox 0 0 24 24 with path d starting M18 18H0V0h18z, so artwork fills only 18 of 24 units
- `packages/icons/README.md:lines 12, 159 and 180` -- claims all icons use a 24x24 viewBox and instructs contributors that viewBox must be 0 0 24 24

### EM-337 · Docs for both packages say titleId is auto-generated when omitted,...

Confidence: CONFLICTING
Category: product-user
Severity: high
First seen: 2026-12-03
Evidence: `apps/docs/content/docs/packages/icons/index.mdx:line 62`, `apps/docs/content/docs/packages/ntds/core.mdx:lines 21-26 and 72-74`, `packages/icons/src/icons/add.tsx:lines 32 and 35`, `packages/ntds/src/core/air-friend.tsx:lines 39 and 42`, `tooling/smeegl/src/utils/merge-svg-into-react-template.ts:lines 57-59` (5 refs)

Docs for both packages say titleId is auto-generated when omitted, but neither generator creates an id. Without a titleId the icons template emits aria-labelledby undefined and a title element with no id, and the NTDS template only sets aria-labelledby when hasTitle is true and uses the same undefined titleId. The NTDS docs' own examples pass title with no titleId, and there is no role img.

**Why it matters:** Anyone following the docs gets a title without an explicit accessible-name link, so screen-reader naming depends on browser behavior rather than the documented contract.

**Evidence notes:**
- `apps/docs/content/docs/packages/icons/index.mdx:line 62` -- titleId auto-generated if title is provided without titleId
- `apps/docs/content/docs/packages/ntds/core.mdx:lines 21-26 and 72-74` -- example passes title only; titleId said to default to automatic ID generation
- `packages/icons/src/icons/add.tsx:lines 32 and 35` -- aria-labelledby={titleId} and title element with id={titleId}; no useId
- `packages/ntds/src/core/air-friend.tsx:lines 39 and 42` -- aria-labelledby={hasTitle ? titleId : undefined}; no id generation
- `tooling/smeegl/src/utils/merge-svg-into-react-template.ts:lines 57-59` -- template string injects the same undefined-able titleId

### EM-338 · The icons README teaches named imports from per-icon subpaths (import...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/icons/README.md:lines 27-29, 47, 67 and 115`, `packages/icons/dist/add.js:last lines`, `packages/design-toolkit/src/components/drawer/close.tsx:line 15`, `apps/docs/content/docs/packages/icons/index.mdx:line 3`, `packages/icons/README.md:lines 3 and 137` (5 refs)

The icons README teaches named imports from per-icon subpaths (import { Add } from '@accelint/icons/add'), but every subpath module has only a default export; named exports exist only on the package root barrel. README and docs counts are also stale (README says 230+ icons, docs say 268, the package has 259).

**Why it matters:** A new team copying the README examples gets undefined components or type errors, and the stale counts undermine trust in the rest of the docs.

**Evidence notes:**
- `packages/icons/README.md:lines 27-29, 47, 67 and 115` -- named imports such as import { Add } from '@accelint/icons/add'
- `packages/icons/dist/add.js:last lines` -- export { add_default as default } only
- `packages/design-toolkit/src/components/drawer/close.tsx:line 15` -- real consumers use default import: import Cancel from '@accelint/icons/cancel'
- `apps/docs/content/docs/packages/icons/index.mdx:line 3` -- description says 268 SVG icon components
- `packages/icons/README.md:lines 3 and 137` -- 230+ icons

### EM-339 · The icons package markets itself as tree-shakeable but declares no...

Confidence: CONFIRMED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/icons/package.json:whole file (no sideEffects key)`, `packages/icons/dist/index.js:lines 14-20`, `packages/icons/README.md:line 7`, `apps/docs/content/docs/packages/icons/index.mdx:lines 14 and 139`, `packages/design-toolkit/src/icons/catalog.tsx:line 13` (5 refs)

The icons package markets itself as tree-shakeable but declares no sideEffects field (ntds does). dist/index.js imports all 266 icon modules and re-exports them, so named imports from the root barrel and import * as Icon (used by the design-toolkit catalog) rely on each consumer's bundler proving the modules pure.

**Why it matters:** Bundle size for consumers using the root barrel is unverified and bundler-dependent (no size test or sideEffects hint), so a 259-module pull-in is possible.

**Evidence notes:**
- `packages/icons/package.json:whole file (no sideEffects key)` -- grep for sideEffects returns nothing; ntds package.json line 120 sets sideEffects false
- `packages/icons/dist/index.js:lines 14-20` -- import add_fill_default from ./add-fill.js ... for every icon then export list
- `packages/icons/README.md:line 7` -- Tree-Shakeable: Import only the icons you need
- `apps/docs/content/docs/packages/icons/index.mdx:lines 14 and 139` -- docs teach named imports from the package root
- `packages/design-toolkit/src/icons/catalog.tsx:line 13` -- import * as Icon from '@accelint/icons'

### EM-340 · The currentColor contract has exceptions. svgr only rewrites #898989,...

Confidence: CONFLICTING
Category: product-user
Severity: low
First seen: 2026-12-03
Evidence: `packages/icons/svgr.config.mjs:lines 24-29`, `packages/icons/src/icons/slash.tsx:line 36`, `packages/icons/src/icons/arrow-keys.tsx:line 41`, `packages/icons/README.md:lines 105, 181 and 203` (4 refs)

The currentColor contract has exceptions. svgr only rewrites #898989, #fff, #ffffff and white to currentColor, so any other source color ships hard-coded: slash keeps #C3C5C7 and arrow-keys keeps #222 on one path.

**Why it matters:** These two icons will not follow theme or dark-mode color and a new contributor has no rule telling them which source colors are safe.

**Evidence notes:**
- `packages/icons/svgr.config.mjs:lines 24-29` -- replaceAttrValues maps only four values to currentColor
- `packages/icons/src/icons/slash.tsx:line 36` -- path fill #C3C5C7
- `packages/icons/src/icons/arrow-keys.tsx:line 41` -- path fill #222
- `packages/icons/README.md:lines 105, 181 and 203` -- icons use currentColor for fill and inherit text color; only #898989 documented as the replaced color

### EM-342 · The 'NTDS-compliant' claim has no cited source. No standard document,...

Confidence: INFERRED
Category: business-scope
Severity: high
First seen: 2026-12-03
Evidence: `packages/ntds/README.md:line 3`, `apps/docs/content/docs/packages/ntds/index.mdx:line 18`, `packages/ntds/src/constants.ts:lines 26-114`, `packages/ntds/icons/core/air/friend.svg:git history` (4 refs)

The 'NTDS-compliant' claim has no cited source. No standard document, version or revision, artwork author, or license for the symbol shapes and the seven affiliation colors is recorded anywhere; all 47 core and 63 masked SVGs arrived in one commit (#420, Aug 2025) with no provenance note.

**Why it matters:** For a defense-facing product, anyone asked to prove conformance, or to extend the set with new platforms, has no authoritative reference to check shapes and colors against.

**Evidence notes:**
- `packages/ntds/README.md:line 3` -- An NTDS-compliant offering of a set of SVG Icon Components
- `apps/docs/content/docs/packages/ntds/index.mdx:line 18` -- All symbols follow NTDS standards for military tactical displays
- `packages/ntds/src/constants.ts:lines 26-114` -- seven hard-coded hex colors documented as standard NTDS colors with no reference
- `packages/ntds/icons/core/air/friend.svg:git history` -- only commit 1fd4cde3 feat(PATH-462) Add NTDS icons (#420)

### EM-344 · In the masked set the extra affiliations reuse geometry: air pending,...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/ntds/icons/masked/air/suspect.svg:whole file`, `packages/ntds/icons/masked/surface/neutral.svg:whole file`, `packages/ntds/src/spritesheets/masked.json:whole file`, `tooling/smeegl/src/utils/generate-sprites.ts:line 45` (4 refs)

In the masked set the extra affiliations reuse geometry: air pending, suspect and unknown are byte-identical SVGs, assumed-friend equals friend, and for surface neutral, pending, suspect and unknown are identical. spreet --unique then packs the 63 sprite IDs into only 47 atlas cells, so these affiliations differ solely by the tint a consumer applies. Nothing documents this or states whether it matches the NTDS standard.

**Why it matters:** If conformance or color-blind accessibility depends on shape differences between affiliations, or a designer later changes one variant, this shared-geometry behavior is the first thing to surprise the new team.

**Evidence notes:**
- `packages/ntds/icons/masked/air/suspect.svg:whole file` -- md5 identical to unknown.svg and pending.svg in the same folder; assumed-friend.svg identical to friend.svg
- `packages/ntds/icons/masked/surface/neutral.svg:whole file` -- md5 identical to unknown, pending and suspect in surface
- `packages/ntds/src/spritesheets/masked.json:whole file` -- 63 ids but only 47 distinct x,y positions
- `tooling/smeegl/src/utils/generate-sprites.ts:line 45` -- spreet invoked with --unique

### EM-345 · The NTDS spritesheet cannot actually be regenerated in CI or release....

Confidence: CONFIRMED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Status: resolved
Evidence: `packages/ntds/package.json:lines 107 and 115`, `tooling/smeegl/src/main.ts:lines 174-179`, `.github/workflows/ci.yml:lines 36-57` (3 refs)

The NTDS spritesheet cannot actually be regenerated in CI or release. The build calls smeegl, which shells out to a spreet binary that must already be on PATH, and no workflow installs it. When spreet is missing, smeegl prints spinner.fail and exits 0, so pnpm run build stays green and ships the committed masked.png, masked.json and masked.ts unchanged. Those files have been touched in only two commits.

**Why it matters:** Resolved by design 2026-12-15: ntds build is now pnpm tsdown only (package.json line 107) and masked spritesheet generation is the manual generate:masked script (line 115), so CI and release no longer invoke smeegl or spreet for the spritesheet. The remaining gap, that nothing verifies the committed spritesheet matches the SVGs, is tracked in EM-450.

**Evidence notes:**
- `packages/ntds/package.json:lines 107 and 115` -- build is pnpm tsdown; generate:masked runs smeegl --target SPRITESHEET manually
- `tooling/smeegl/src/main.ts:lines 174-179` -- spreet still defaults to the string spreet, so the manual path needs the binary installed
- `.github/workflows/ci.yml:lines 36-57` -- no spreet installation, and the build no longer needs one

### EM-346 · Spritesheet IDs are CRC32 of the lowercased relative file path...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `tooling/smeegl/src/utils/copy-sprites-to-temp-directory.ts:lines 54-70`, `apps/docs/content/docs/packages/ntds/masked.mdx:lines 31-33`, `packages/ntds/AGENTS.md:line 11` (3 refs)

Spritesheet IDs are CRC32 of the lowercased relative file path (folders joined with hyphens), computed after stripping the common base path of the whole input set. They change when a file is renamed, moved, or when the set's common base path changes, but not when artwork is edited. The docs state the opposite. There is no collision check for the 32-bit hashes.

**Why it matters:** Consumers persist or hard-code these numeric IDs, so a folder reorganization in packages/ntds/icons/masked would silently break rendering while content edits would not, the reverse of what is documented.

**Evidence notes:**
- `tooling/smeegl/src/utils/copy-sprites-to-temp-directory.ts:lines 54-70` -- fileName from path, lowercased, base path removed, then crc32(Buffer.from(fileName)) in DEC mode
- `apps/docs/content/docs/packages/ntds/masked.mdx:lines 31-33` -- IDs remain consistent as long as the source SVG files don't change
- `packages/ntds/AGENTS.md:line 11` -- spritesheet IDs are compatibility surface

### EM-347 · ntds depends on smeegl without declaring it. smeegl is wired in...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `package.json:line 10`, `packages/ntds/package.json:lines 7-17 (devDependencies)`, `turbo.json:line 14`, `tooling/smeegl/package.json:lines 78-79` (4 refs)

ntds depends on smeegl without declaring it. smeegl is wired in through the repo root devDependencies, so Turbo's ^build ordering does not rebuild smeegl before ntds, and smeegl's dist is produced only by its prepare script during pnpm install.

**Why it matters:** Editing smeegl source and rebuilding ntds uses a stale smeegl dist until pnpm install or pre-build is rerun, which makes template or CRC changes look like they had no effect.

**Evidence notes:**
- `package.json:line 10` -- root devDependencies include @accelint/smeegl workspace:*
- `packages/ntds/package.json:lines 7-17 (devDependencies)` -- no @accelint/smeegl entry although build:icons scripts call pnpm exec smeegl
- `turbo.json:line 14` -- build dependsOn index, ^index, ^build only
- `tooling/smeegl/package.json:lines 78-79` -- pre-build is tsdown and prepare runs it on install

### EM-348 · The smeegl React template uses brittle string replacement. Only hex...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `tooling/smeegl/src/utils/merge-svg-into-react-template.ts:lines 55-59`, `tooling/smeegl/README.md:line 170`, `tooling/smeegl/test/utils/find-common-base-path.test.ts:whole file`, `packages/ntds/icons/masked/air/neutral.svg:line 3`, `tooling/smeegl/src/utils/merge-svg-into-react-template.ts:lines 49-60`, `tooling/smeegl/README.md:line 214` (6 refs)

The smeegl React template uses brittle string replacement. Only hex fills (fill="#...") become the fill prop, so a named color such as fill="black" stays hard-coded, and the props spread, aria-labelledby and title are injected only if the svg tag ends exactly with xmlns="http://www.w3.org/2000/svg">. A source with another attribute order silently loses them. The smeegl README claims any fill other than none is replaced.

**Why it matters:** A new NTDS core SVG exported from a design tool in a different shape can generate a component that ignores props and a11y attributes with no warning.

**Evidence notes:**
- `tooling/smeegl/src/utils/merge-svg-into-react-template.ts:lines 55-59` -- regexes match fill="#..." and fill='#...'; single string replace keyed on xmlns...>
- `tooling/smeegl/README.md:line 170` -- any fill value that is not none will be replaced with the input parameter
- `tooling/smeegl/test/utils/find-common-base-path.test.ts:whole file` -- the only test in the smeegl package; template, CRC and spritesheet code are untested
- `packages/ntds/icons/masked/air/neutral.svg:line 3` -- masked sources already contain fill="black" alongside the pink placeholder
- `tooling/smeegl/src/utils/merge-svg-into-react-template.ts:lines 49-60` -- six replaceAll calls, fill="#..." and fill='#...' regexes, and the xmlns-then-> string match
- `tooling/smeegl/README.md:line 214` -- sample generated svg has xmlns first and no spread props or title

### EM-349 · The spritesheet docs do not match the shipped data format. masked.mdx...

Confidence: CONFLICTING
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `apps/docs/content/docs/packages/ntds/masked.mdx:lines 215-226`, `packages/ntds/src/spritesheets/masked.json:first entry 1035975297`, `packages/ntds/README.md:lines 62 and 71`, `packages/ntds/package.json:lines 74-77` (4 refs)

The spritesheet docs do not match the shipped data format. masked.mdx examples read spriteData.frames[id].frame.x/.w/.h (a TexturePacker style shape) while masked.json is a flat map of id to {x, y, width, height, pixelRatio} with pixelRatio 2 (64px cells for 32px sprites). The README also says the sheet lives under ./dist/masked while it ships at dist/spritesheets/masked.*. The sprites are pink fill with black outline artwork and no doc explains how a consumer tints them in deck.gl.

**Why it matters:** Teams copying the documented lookup code get undefined frames, and the unstated mask and tint convention is the part most likely to be implemented incorrectly in a map layer.

**Evidence notes:**
- `apps/docs/content/docs/packages/ntds/masked.mdx:lines 215-226` -- sprite.frame.x, sprite.frame.w and spriteData.frames lookups
- `packages/ntds/src/spritesheets/masked.json:first entry 1035975297` -- height 64, pixelRatio 2, width 64, x 0, y 0 (flat, no frames or frame keys)
- `packages/ntds/README.md:lines 62 and 71` -- points at ./dist/masked and says only 'use with deck.gl IconLayer' with no mask or color configuration
- `packages/ntds/package.json:lines 74-77` -- real paths are ./spritesheets/masked and ./spritesheets/*.png|json under dist/spritesheets

### EM-352 · packages/icons/src/index.ts is an empty generated stub (header...

Confidence: CONFLICTING
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/icons/src/index.ts:lines 12-18`, `packages/icons/ARCHITECTURE.md:line 17`, `packages/icons/tsdown.config.ts:lines 18-23`, `openspec/specs/land-defense-icons/spec.md:line 179 (Existing icons requirement)` (4 refs)

packages/icons/src/index.ts is an empty generated stub (header comment only, no exports) that no script writes and tsdown does not build. ARCHITECTURE.md calls it the root package entry, but the real entry is the svgr-generated src/icons/index.ts, which becomes dist/index.js. The land-defense spec also mandates that this stub keep its current content.

**Why it matters:** Someone following the root AGENTS rule to run pnpm indexer or edit src/index.ts for a new icon would change a file that has no effect on the published exports.

**Evidence notes:**
- `packages/icons/src/index.ts:lines 12-18` -- only the generated-file banner and a biome-ignore comment
- `packages/icons/ARCHITECTURE.md:line 17` -- index.ts # Root package entry
- `packages/icons/tsdown.config.ts:lines 18-23` -- entry is src/icons/** so src/index.ts is never compiled
- `openspec/specs/land-defense-icons/spec.md:line 179 (Existing icons requirement)` -- the root src/index.ts SHALL keep its current content

### EM-354 · ThemeProvider applies the theme class and color-scheme only inside a...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/src/providers/theme-provider.tsx:lines 75-82`, `apps/next/app/layout.tsx:line 24`, `packages/design-toolkit/src/documentation/getting-started.docs.mdx:lines 138-151` (3 refs)

ThemeProvider applies the theme class and color-scheme only inside a useEffect and defaults to dark, so first paint depends on the consumer hard-coding the class on html; defaultMode does not set anything during render, so a mismatch between defaultMode and the html class flashes the wrong theme until the effect runs, and the only guidance for a persisted-theme inline script is a code comment in the docs.

**Why it matters:** Apps that default to light or restore a saved theme will flash dark or light on load and SSR output never matches the client theme unless the team adds its own inline script.

**Evidence notes:**
- `packages/design-toolkit/src/providers/theme-provider.tsx:lines 75-82` -- useState(defaultMode ?? 'dark') then useEffect sets documentElement.style.colorScheme and toggles dark/light classes
- `apps/next/app/layout.tsx:line 24` -- html className is hard-coded to 'font-primary dark' independent of ThemeProvider state
- `packages/design-toolkit/src/documentation/getting-started.docs.mdx:lines 138-151` -- FOUC avoidance is left as a commented-out snippet for the consumer to add in head

### EM-355 · The TypeScript token objects are static single-theme snapshots that...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/deckgl/grid-layers/shared/constants.ts:lines 20-23`, `packages/design-toolkit/src/providers/theme-provider.tsx:lines 43-49`, `packages/design-toolkit/.storybook/preview.ts:lines 65-72` (3 refs)

The TypeScript token objects are static single-theme snapshots that do not follow the CSS theme: map-toolkit hard-codes designTokens.dark for deck.gl grid-layer defaults, the useTheme default context is dark, and the design-toolkit Storybook switches theme with a class decorator without ever mounting ThemeProvider, so the CSS and TS theme paths can diverge unnoticed.

**Why it matters:** deck.gl colors stay dark-themed in light mode and Storybook theme toggling never exercises the TS token path, so light-mode map regressions would not show up in the current visual tooling.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/grid-layers/shared/constants.ts:lines 20-23` -- DEFAULT_LINE_COLOR = designTokens.dark.outline.interactive.base; DEFAULT_LABEL_COLOR = designTokens.dark.fg.info.hover
- `packages/design-toolkit/src/providers/theme-provider.tsx:lines 43-49` -- defaultContextValue uses mode dark and designTokens.dark with a no-op toggleMode
- `packages/design-toolkit/.storybook/preview.ts:lines 65-72` -- withThemeByClassName toggles dark/light classes; grep finds no ThemeProvider or useTheme under .storybook

### EM-356 · The in-flight refactor-light-dark-css change contradicts itself and...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `openspec/changes/refactor-light-dark-css/proposal.md:lines 8 and 34`, `openspec/changes/refactor-light-dark-css/design.md:lines 38-50 and 110-111`, `openspec/changes/refactor-light-dark-css/tasks.md:lines 11-12 and 27`, `packages/design-toolkit/src/providers/theme-provider.tsx:lines 77-82`, `packages/design-foundation/CHANGELOG.md:lines 17-20`, `openspec/changes/refactor-light-dark-css/proposal.md:lines 3 and 34`, `openspec/changes/refactor-light-dark-css/tasks.md:lines 12 and 27`, `packages/design-toolkit/src/providers/theme-provider.tsx:lines 79-81` (8 refs)

The in-flight refactor-light-dark-css change contradicts itself and the shipped code: the proposal says ThemeProvider sets style.colorScheme instead of toggling classes and declares a breaking change, while design Decision 2, tasks 2.2 and theme-provider.tsx keep class toggling alongside colorScheme; the work shipped in design-foundation 3.2.0 as a minor release while the change directory (all tasks checked) is still open and no css-light-dark-tokens spec exists under openspec/specs.

**Why it matters:** A team inheriting the change cannot tell whether the class to color-scheme move was meant to be breaking, and the browser floor and semver treatment of the already-released 3.2.0 were never reconciled with the proposal.

**Evidence notes:**
- `openspec/changes/refactor-light-dark-css/proposal.md:lines 8 and 34` -- set style.colorScheme instead of toggling dark/light classes; Breaking change: mechanism changes from CSS classes to color-scheme
- `openspec/changes/refactor-light-dark-css/design.md:lines 38-50 and 110-111` -- Decision 2 keeps both class toggling and colorScheme, while Migration Plan step 2 says instead of toggling classes; Open Questions says none
- `openspec/changes/refactor-light-dark-css/tasks.md:lines 11-12 and 27` -- 2.2 keeps classList calls; 4.4 measured 24 percent reduction (332 to 377 lines) against the proposal's 50 percent claim; all tasks checked
- `packages/design-toolkit/src/providers/theme-provider.tsx:lines 77-82` -- code sets colorScheme and also removes and adds the dark/light class
- `packages/design-foundation/CHANGELOG.md:lines 17-20` -- 3.2.0 Minor Changes: updates design tokens to support the light-dark css function and color-scheme property
- `openspec/changes/refactor-light-dark-css/proposal.md:lines 3 and 34` -- about 50% bundle reduction; Breaking change: class toggling replaced by color-scheme
- `openspec/changes/refactor-light-dark-css/tasks.md:lines 12 and 27` -- 2.2 keeps classList toggling; 4.4 measured 24% reduction
- `packages/design-toolkit/src/providers/theme-provider.tsx:lines 79-81` -- sets style.colorScheme and still removes/adds the dark/light class

### EM-357 · The browser floor (Chrome 123, Firefox 120, Safari 17.5, chosen for...

Confidence: CONFIRMED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `openspec/changes/refactor-light-dark-css/proposal.md:lines 29-32`, `packages/design-foundation/src/index.css:lines 88, 94, 103, 110-112, 139-153`, `packages/design-foundation/src/variants/variants.css:lines 62-63 and 81`, `packages/design-foundation/README.md:whole file`, `openspec/changes/refactor-light-dark-css/design.md:lines 90-91`, `packages/design-foundation/CHANGELOG.md:line 20`, `packages/design-foundation/src/tokens/themes.css:line 20` (7 refs)

The browser floor (Chrome 123, Firefox 120, Safari 17.5, chosen for light-dark()) is written only in the unarchived refactor-light-dark-css proposal and in no package README or doc, and the shipped CSS relies on newer features that floor does not cover: relative color syntax rgb(from var(...) r g b / alpha) in the bg, fg, icon and outline utilities, :has() and :open in custom variants, cascade @layer, and ::-webkit-scrollbar (Blink/WebKit only).

**Why it matters:** Outside browser-compatibility knowledge (not verified in this repo) suggests relative color syntax reached Firefox after the stated 120 floor, so the real minimum for correct colors may be higher than anything written down; nothing in the repo enforces a floor.

**Evidence notes:**
- `openspec/changes/refactor-light-dark-css/proposal.md:lines 29-32` -- Browser requirements Chrome 123+, Firefox 120+, Safari 17.5+
- `packages/design-foundation/src/index.css:lines 88, 94, 103, 110-112, 139-153` -- rgb(from var(--bg-value) r g b / var(--bg-alpha, alpha)) in four utilities; ::-webkit-scrollbar rules in @layer base
- `packages/design-foundation/src/variants/variants.css:lines 62-63 and 81` -- open and closed use :open; focus-visible-within uses :has()
- `packages/design-foundation/README.md:whole file` -- no browser support section; no browserslist in any package.json checked
- `openspec/changes/refactor-light-dark-css/design.md:lines 90-91` -- Mitigation: Document the browser requirements clearly
- `packages/design-foundation/CHANGELOG.md:line 20` -- entry says only that tokens support light-dark and color-scheme; no browser floor
- `packages/design-foundation/src/tokens/themes.css:line 20` -- @theme static block of light-dark() declarations

### EM-358 · The closed variant is defined as :where(:not([open], [data-open],...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/design-foundation/src/variants/variants.json:lines 66-67`, `packages/design-foundation/src/variants/variants.css:lines 62-63`, `packages/design-toolkit/src/components/sidenav/styles.module.css:lines 25, 47, 57` (3 refs)

The closed variant is defined as :where(:not([open], [data-open], :open)); on a browser without the :open pseudo-class the :not() argument list is invalid and :where() drops it, so closed: never matches, while the open variant degrades gracefully because only the :open item is dropped.

**Why it matters:** On older browsers the closed styling of components such as the sidenav is silently lost with no error, an asymmetric failure that is easy to miss in modern-browser testing.

**Evidence notes:**
- `packages/design-foundation/src/variants/variants.json:lines 66-67` -- open: [open], [data-open], :open ; closed: :not([open], [data-open], :open)
- `packages/design-foundation/src/variants/variants.css:lines 62-63` -- generated @custom-variant open/closed wrap the selectors in &:where(...)
- `packages/design-toolkit/src/components/sidenav/styles.module.css:lines 25, 47, 57` -- sidenav styles depend on @variant closed and group-closed/sidenav

### EM-359 · index.css wipes the Tailwind default theme namespaces (--color-*,...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-foundation/src/index.css:lines 21-28 and 84-133`, `packages/design-foundation/src/documentation/tailwind.md:lines 84-110 and 229-235` (2 refs)

index.css wipes the Tailwind default theme namespaces (--color-*, --font-*, --radius-*, --shadow-*, --spacing-*, --text-*) and defines only custom bg-*, fg-*, icon-*, outline-*, shadow-* and text-* utilities, so stock classes such as text-sm, rounded-lg, shadow-md, border-gray-200, ring-* or fill-* silently generate nothing; the docs describe the token vocabulary but never state that the default utilities were removed.

**Why it matters:** Developers and AI tools that write standard Tailwind classes get silently inert styling with no build error, and the only color utilities available are the four custom ones.

**Evidence notes:**
- `packages/design-foundation/src/index.css:lines 21-28 and 84-133` -- --color-*: initial and siblings; only --color-current is re-added; custom @utility bg-*/fg-*/icon-*/outline-*/shadow-*/text-*
- `packages/design-foundation/src/documentation/tailwind.md:lines 84-110 and 229-235` -- recommends semantic tokens and outline over border but does not say default Tailwind utilities no longer exist

### EM-360 · The spacing base unit is 1px (primitive spacing.base maps to...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-foundation/src/tokens/primitive.json:lines 251-252`, `packages/design-foundation/src/tokens/tokens.css:line 192`, `packages/design-foundation/src/documentation/tailwind.md:lines 89-93` (3 refs)

The spacing base unit is 1px (primitive spacing.base maps to --spacing: 1px), so numeric Tailwind spacing utilities resolve to pixels (p-4 is 4px, gap-10 is 10px) rather than Tailwind's 0.25rem steps; the docs use gap-10 as an acceptable prototyping example without ever stating the unit.

**Why it matters:** Anyone pasting stock Tailwind snippets or sizing by habit gets spacing roughly 4x smaller than expected and px-based sizing that does not scale with root font size.

**Evidence notes:**
- `packages/design-foundation/src/tokens/primitive.json:lines 251-252` -- spacing: { base: 1px, none: unset, 0: 0px, xxs: 2px, ... }
- `packages/design-foundation/src/tokens/tokens.css:line 192` -- --spacing: 1px (generator strips the -base suffix)
- `packages/design-foundation/src/documentation/tailwind.md:lines 89-93` -- gap-10 shown as OK for prototyping with no unit semantics explained

### EM-361 · Generated files (tokens.css, themes.css, index.ts, variants.css) are...

Confidence: CONFIRMED
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-foundation/package.json:lines 81, 84 and 93`, `turbo.json:lines 13-15`, `.github/workflows/ci.yml:lines 42-57`, `lefthook.yml:lines 6-29`, `packages/design-foundation/package.json:lines 42-51`, `packages/design-foundation/AGENTS.md:line 10` (6 refs)

Generated files (tokens.css, themes.css, index.ts, variants.css) are committed but regenerated only by the generate script (build is now just tsdown); the pre-commit hook and the dev watch script do not regenerate, CI runs build then format:check with no git-diff staleness check, and consumers resolve ./styles and ./tokens to dist, so a JSON edit committed without a rebuild leaves stale generated files in git without failing anything; gen:tokens also runs through pnpm zx, which this package does not declare (it is a root devDependency).

**Why it matters:** Reviewers must notice stale generated diffs by eye, and a developer iterating on tokens in Storybook sees old values until the foundation is rebuilt.

**Evidence notes:**
- `packages/design-foundation/package.json:lines 81, 84 and 93` -- build is pnpm tsdown, dev is tsdown --watch --no-clean, generate runs gen:tokens, gen:variants, license and format
- `turbo.json:lines 13-15` -- build dependsOn generate
- `.github/workflows/ci.yml:lines 42-57` -- build then format:check; no step fails on a dirty working tree after build
- `lefthook.yml:lines 6-29` -- pre-commit runs index, license, check and format-deps, not generate
- `packages/design-foundation/package.json:lines 42-51` -- exports point at dist/index.css and dist/tokens/index.js
- `packages/design-foundation/AGENTS.md:line 10` -- rule says regenerate emitted artifacts instead of hand-editing, but nothing enforces it

### EM-362 · primitive.json and semantic.json are the stated source of truth, but...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-foundation/scripts/generate-tokens.mjs:lines 282-287`, `packages/design-foundation/src/tokens/types.ts:lines 176-423`, `packages/design-foundation/src/tokens/README.md:lines 9-12 and 16-27` (3 refs)

primitive.json and semantic.json are the stated source of truth, but types.ts (423 lines) is hand-written and the generated index.ts is checked against it only through satisfies ThemeTokens, so adding or renaming a token means editing a third file that the generator never touches and the tokens README does not call out.

**Why it matters:** A token added to the JSON only fails at tsc time (not at generate or tsdown time), so the token-change workflow has an undocumented manual step that is easy to miss.

**Evidence notes:**
- `packages/design-foundation/scripts/generate-tokens.mjs:lines 282-287` -- index.ts is emitted as designTokens = {...} satisfies ThemeTokens, importing the hand-written type
- `packages/design-foundation/src/tokens/types.ts:lines 176-423` -- SemanticColorTokens, TypographyTokenSet and ThemeTokens enumerate every token path by hand
- `packages/design-foundation/src/tokens/README.md:lines 9-12 and 16-27` -- claims a single source of truth and lists types.ts in the file structure without saying it is manually edited

### EM-363 · design-foundation has exactly one test file, covering only the...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-foundation/src/lib/css.test.ts:whole file`, `packages/design-foundation/coverage/coverage-summary.json:keys`, `packages/design-foundation/ARCHITECTURE.md:line 145` (3 refs)

design-foundation has exactly one test file, covering only the deprecated scoped-class-name helper; nothing tests the token or variant generators, the committed CSS and TS outputs, or the JSON to CSS to TS name parity that the package exists to guarantee.

**Why it matters:** Regressions in token generation, shadow handling or variant output are caught only by visual review downstream, not by this package's test suite.

**Evidence notes:**
- `packages/design-foundation/src/lib/css.test.ts:whole file` -- only test file in the package; tests generateScopedClassName
- `packages/design-foundation/coverage/coverage-summary.json:keys` -- only src/lib/css.ts is listed besides total
- `packages/design-foundation/ARCHITECTURE.md:line 145` -- says tests are focused on CSS/token helper behavior

### EM-364 · The token generator fails silently in several cases: an unresolved...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-foundation/scripts/generate-tokens.mjs:lines 76-78 and 148-149`, `packages/design-foundation/scripts/generate-tokens.mjs:lines 182-183`, `packages/design-foundation/scripts/generate-tokens.mjs:lines 92-129 and 165-171` (3 refs)

The token generator fails silently in several cases: an unresolved primitive reference makes getTokenFallback return undefined and the literal text undefined is written into the CSS fallback; only the light tree is iterated so keys present only in dark are dropped (a missing dark key crashes with a TypeError instead); and shadow tokens depend on a regex over rgba() strings, with the fallback path emitting light-dark() around a full box-shadow, which is invalid because light-dark() accepts only colors.

**Why it matters:** A typo or a differently formatted shadow in the JSON can produce CSS that is valid to the generator but resolves to nothing in the browser, with no error at build time.

**Evidence notes:**
- `packages/design-foundation/scripts/generate-tokens.mjs:lines 76-78 and 148-149` -- getTokenFallback returns primitives[ref] with no existence check
- `packages/design-foundation/scripts/generate-tokens.mjs:lines 182-183` -- loop is over Object.entries(lightObj); darkObj[tokenKey] is read without validation
- `packages/design-foundation/scripts/generate-tokens.mjs:lines 92-129 and 165-171` -- parseBoxShadow regex requires rgba(...) and matching offsets; on null the default light-dark(var(...), var(...)) path is used

### EM-365 · Token names are public API through three channels that the generator...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/design-foundation/scripts/generate-tokens.mjs:lines 84 and 150`, `packages/design-foundation/src/tokens/themes.css:lines 269-272`, `packages/map-toolkit/src/deckgl/grid-layers/shared/constants.ts:line 21`, `packages/design-foundation/src/index.css:lines 84-117` (4 refs)

Token names are public API through three channels that the generator keeps in step only by convention: CSS custom properties (--bg-surface-default), Tailwind utility suffixes bound to them (bg-*, fg-*, icon-*, outline-*), and TS paths (designTokens.dark.bg.surface.default); the TS path keeps a trailing base key (outline.interactive.base) that the CSS name drops (--outline-interactive), and no test or snapshot pins any of these names.

**Why it matters:** Renaming or restructuring a semantic token is a semver-sensitive change that fails loudly for TS consumers but silently (class does nothing) for CSS consumers, and the base-key mapping rule is not documented.

**Evidence notes:**
- `packages/design-foundation/scripts/generate-tokens.mjs:lines 84 and 150` -- primitive keys strip -base; semantic keys use prefix alone when tokenKey is base
- `packages/design-foundation/src/tokens/themes.css:lines 269-272` -- --outline-static and --outline-interactive have no base suffix
- `packages/map-toolkit/src/deckgl/grid-layers/shared/constants.ts:line 21` -- consumer reads designTokens.dark.outline.interactive.base
- `packages/design-foundation/src/index.css:lines 84-117` -- utilities resolve --value(--bg-*, --domain-*, --primitive-*) so renaming a token silently breaks the class instead of failing

### EM-366 · The design-foundation READMEs have drifted from the code:...

Confidence: CONFLICTING
Category: team-process
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-foundation/src/tokens/README.md:lines 92, 123, 134-135, 160`, `packages/design-foundation/package.json:lines 42-51`, `packages/design-foundation/AGENTS.md:line 9`, `packages/design-toolkit/src/providers/theme-provider.tsx:lines 37-41 and 113-115`, `packages/design-foundation/src/variants/README.md:lines 17 and 53` (5 refs)

The design-foundation READMEs have drifted from the code: tokens/README.md shows useTheme imported from @accelint/design-foundation (no root export exists; useTheme lives in design-toolkit and returns mode/tokens/toggleMode), token paths theme.bg.accent.primary.base and theme.outline.neutral.bold that do not exist, a text-fg-primary-bold class (the utility is fg-primary-bold) and a --color-surface variable; variants/README.md names src/tokens/variants.css and generate-tokens.mjs where the real output is src/variants/variants.css from generate-variants.mjs.

**Why it matters:** New engineers copying the README examples hit import and type errors and may conclude the foundation exports a theme hook, which it does not.

**Evidence notes:**
- `packages/design-foundation/src/tokens/README.md:lines 92, 123, 134-135, 160` -- import { useTheme } from '@accelint/design-foundation'; theme.bg.accent.primary.base; text-fg-primary-bold; --color-surface
- `packages/design-foundation/package.json:lines 42-51` -- exports list has no root entry; only ./tokens, ./tokens/types, ./styles, ./lib/*
- `packages/design-foundation/AGENTS.md:line 9` -- do not assume a root entrypoint exists
- `packages/design-toolkit/src/providers/theme-provider.tsx:lines 37-41 and 113-115` -- useTheme returns { mode, tokens, toggleMode }
- `packages/design-foundation/src/variants/README.md:lines 17 and 53` -- generate-tokens.mjs and src/tokens/variants.css named; generate-variants.mjs line 36 writes to src/variants

### EM-367 · design-foundation ARCHITECTURE.md describes @accelint/constants,...

Confidence: CONFLICTING
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/design-foundation/ARCHITECTURE.md:lines 115-117`, `packages/design-foundation/package.json:lines 7-12`, `packages/design-foundation/scripts/generate-tokens.mjs:lines 16-20`, `packages/design-foundation/CHANGELOG.md:lines 3-9` (4 refs)

design-foundation ARCHITECTURE.md describes @accelint/constants, converters and predicates as runtime dependencies used by foundation helpers, but no shipped source imports any of them: converters and predicates are used only by the build-time generator script and constants is not imported at all, yet all three (plus string-hash) are listed under dependencies and are installed by every consumer.

**Why it matters:** Unneeded runtime dependencies inflate consumer installs and trigger patch releases of the styling package whenever those utility packages change.

**Evidence notes:**
- `packages/design-foundation/ARCHITECTURE.md:lines 115-117` -- table lists constants, converters, predicates as Runtime dependency used in foundation helpers
- `packages/design-foundation/package.json:lines 7-12` -- dependencies include @accelint/constants, converters, predicates, string-hash
- `packages/design-foundation/scripts/generate-tokens.mjs:lines 16-20` -- only @accelint/converters and @accelint/predicates are imported, in the generator script
- `packages/design-foundation/CHANGELOG.md:lines 3-9` -- 3.2.2 is a patch release containing only dependency bumps from those packages

### EM-369 · The PostCSS plugin deliberately wraps only named parent and sibling...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/postcss-tailwind-css-modules/src/index.ts:lines 64-71`, `packages/postcss-tailwind-css-modules/src/index.test.ts:lines 235-247`, `packages/design-foundation/src/documentation/tailwind.md:line 73`, `packages/design-toolkit/src/components/tree/item-content.tsx:line 97` (4 refs)

The PostCSS plugin deliberately wraps only named parent and sibling classes (group/name, peer/name); unnamed group and peer classes stay as hashed CSS Module names, so an unnamed group-hover or peer-checked variant written inside a .module.css silently never matches; the convention to always use named groups in modules is enforced nowhere.

**Why it matters:** A new contributor following the tailwind guide into a CSS Module gets a style that compiles but never applies, with no warning from the plugin or lint.

**Evidence notes:**
- `packages/postcss-tailwind-css-modules/src/index.ts:lines 64-71` -- only classes whose value starts with group/ or peer/ are wrapped in :global()
- `packages/postcss-tailwind-css-modules/src/index.test.ts:lines 235-247` -- tests assert .group and .peer without a slash are left unchanged
- `packages/design-foundation/src/documentation/tailwind.md:line 73` -- example uses unnamed group-selected, which works only as an inline utility outside a CSS Module
- `packages/design-toolkit/src/components/tree/item-content.tsx:line 97` -- plain 'group' class used while tree CSS modules use only named group-*/tree-item variants

### EM-370 · The plugin's correct operation depends on integration assumptions...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/postcss-tailwind-css-modules/readme.md:lines 41 and 53-57`, `packages/postcss-tailwind-css-modules/src/index.test.ts:lines 17-21`, `packages/postcss-tailwind-css-modules/src/index.ts:lines 88-96`, `packages/design-toolkit/postcss.config.mjs:lines 13-17`, `packages/design-toolkit/src/components/drawer/styles.module.css:lines 78 and 83` (5 refs)

The plugin's correct operation depends on integration assumptions that no test exercises: it must run after Tailwind (readme) and in the Vite flow relies on the Tailwind Vite plugin running before PostCSS, all 37 tests feed hand-written selectors through the plugin alone rather than Tailwind-emitted shapes (:is(:where(.group\/x):hover *), :has(.group\/x[data-open])), and it returns early without warning when the input file is undefined or not suffixed .module.css.

**Why it matters:** A Tailwind, Vite or Next upgrade that changes plugin ordering or emitted selector shapes could un-globalize group/peer classes while the 37 plugin tests stay green.

**Evidence notes:**
- `packages/postcss-tailwind-css-modules/readme.md:lines 41 and 53-57` -- must come after the Tailwind PostCSS plugin; Vite config needs only this plugin
- `packages/postcss-tailwind-css-modules/src/index.test.ts:lines 17-21` -- processCSS runs postcss([plugin]) alone on handwritten input
- `packages/postcss-tailwind-css-modules/src/index.ts:lines 88-96` -- early return when source.input.file is missing or does not end with .module.css, no warning
- `packages/design-toolkit/postcss.config.mjs:lines 13-17` -- only the accelint plugin is listed; Tailwind comes from the Vite plugin in vite.config.ts line 21
- `packages/design-toolkit/src/components/drawer/styles.module.css:lines 78 and 83` -- relies on has-[.group\/sidenav] and has-[.group\/sidenav[data-open]] being globalized

### EM-371 · Tailwind v4 coupling is loose and only partly tested:...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-foundation/package.json:line 71`, `packages/design-foundation/src/index.css:lines 79-117`, `packages/postcss-tailwind-css-modules/package.json:lines 34-36`, `packages/postcss-tailwind-css-modules/src/index.ts:line 45`, `apps/docs/package.json:lines 16 and 23` (5 refs)

Tailwind v4 coupling is loose and only partly tested: design-foundation peers tailwindcss ^4.1.18 (any 4.x) while depending on 4.1+ CSS-first features (functional @utility with --value()/--modifier(), @source inline(), @theme static, @custom-variant), the lockfile resolves 4.1.18 for libraries and apps/next but apps/docs uses 4.3.3, @tailwindcss/postcss and @tailwindcss/vite are not declared peers anywhere, and the PostCSS plugin lists @tailwindcss/postcss ^4.1.17 under optionalDependencies even though its source never imports it (only a JSDoc example), which package managers still install for consumers.

**Why it matters:** Behavior of the custom utilities and variants on newer Tailwind 4.x minors is unverified, and a consumer can end up with two Tailwind versions or an unexpected extra dependency.

**Evidence notes:**
- `packages/design-foundation/package.json:line 71` -- peerDependencies tailwindcss ^4.1.18
- `packages/design-foundation/src/index.css:lines 79-117` -- @source inline() and @utility bg-*/fg-* using --value() and --modifier()
- `packages/postcss-tailwind-css-modules/package.json:lines 34-36` -- optionalDependencies @tailwindcss/postcss ^4.1.17
- `packages/postcss-tailwind-css-modules/src/index.ts:line 45` -- the only mention of @tailwindcss/postcss is a doc comment example
- `apps/docs/package.json:lines 16 and 23` -- tailwindcss and @tailwindcss/postcss ^4.3.3 versus ^4.1.18 elsewhere

### EM-372 · Design-toolkit components still contain inline Tailwind utility...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/design-toolkit/.storybook/globals.css:lines 2-7`, `packages/design-toolkit/src/components/status-indicator/index.tsx:lines 57-58`, `packages/design-toolkit/src/components/color-picker/custom-color-picker.tsx:line 86`, `packages/design-foundation/src/documentation/tailwind.md:lines 48 and 120-122`, `packages/design-toolkit/src/documentation/getting-started.docs.mdx:lines 55 and 87`, `packages/design-toolkit/src/documentation/upgrades.docs.mdx:line 243` (6 refs)

Design-toolkit components still contain inline Tailwind utility classes (status-indicator, custom-color-picker including the arbitrary min-w-[220px]) although the Storybook config states utilities must not be used in components because consuming apps do not scan node_modules, tailwind.md says never in a reusable component, and Storybook disables source scanning with source(none) to mimic apps; getting-started still tells consumers to source the toolkit while upgrades docs say the @source is no longer needed.

**Why it matters:** In an app that does not scan the toolkit, those components lose their layout classes while Storybook with scanning off may mask or reveal it inconsistently, so the real consumer behavior is unclear.

**Evidence notes:**
- `packages/design-toolkit/.storybook/globals.css:lines 2-7` -- tw utility classes should not be used in DTK components; @import design-foundation/styles source(none)
- `packages/design-toolkit/src/components/status-indicator/index.tsx:lines 57-58` -- className='flex items-center gap-s' and 'flex min-w-m justify-center'
- `packages/design-toolkit/src/components/color-picker/custom-color-picker.tsx:line 86` -- DialogContent className='flex min-w-[220px] flex-col gap-m'
- `packages/design-foundation/src/documentation/tailwind.md:lines 48 and 120-122` -- utilities never in a reusable component; arbitrary values unsupported
- `packages/design-toolkit/src/documentation/getting-started.docs.mdx:lines 55 and 87` -- tells consumers to source the design toolkit components
- `packages/design-toolkit/src/documentation/upgrades.docs.mdx:line 243` -- says the @source for design-toolkit should be removed

### EM-373 · Cascade correctness depends on the single @layer order statement at...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/design-foundation/src/index.css:line 13`, `packages/design-toolkit/src/documentation/getting-started.docs.mdx:lines 93 and 138`, `packages/design-foundation/src/documentation/tailwind.md:line 46` (3 refs)

Cascade correctness depends on the single @layer order statement at the top of index.css being the first layer declaration in the final bundle (docs only say globals.css must be the first import), and the five-level components.l1 to l5 scheme is used only at l1 (67 uses), l2 (16) and l3 (3) in design-toolkit with l4 and l5 unused.

**Why it matters:** Any consumer stylesheet or library that declares layers earlier changes override precedence silently, and the unused levels make the intended escalation rules unclear to new component authors.

**Evidence notes:**
- `packages/design-foundation/src/index.css:line 13` -- @layer theme, base, components, components.l1, ... components.l5, utilities declared before @import 'tailwindcss'
- `packages/design-toolkit/src/documentation/getting-started.docs.mdx:lines 93 and 138` -- globals.css must be the first import in the root layout
- `packages/design-foundation/src/documentation/tailwind.md:line 46` -- 5 levels within the components layer group; l1 for first level components

### EM-378 · WebSocket permanent failure has no terminal state: retries never stop...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/stream/src/transport.ts:lines 113-116 and 123-129`, `packages/stream/src/transport.ts:lines 134-145`, `packages/stream/src/stream-observer.ts:lines 342-353` (3 refs)

WebSocket permanent failure has no terminal state: retries never stop (no max attempts, no jitter, close codes are never inspected) and status just stays 'error'. Because the attempt counter resets on open, a server that accepts the upgrade and then closes immediately (typical for post-accept auth rejection) is retried every ~1s forever instead of backing off.

**Why it matters:** A decommissioned or auth-rejecting WS endpoint will be hammered every 15s (or 1s in the flapping case) per stream per tab until the stream is gc'd or the page closes, and the app gets no signal that retrying is futile.

**Evidence notes:**
- `packages/stream/src/transport.ts:lines 113-116 and 123-129` -- onopen sets #attempt = 0; onclose calls onError then #scheduleReconnect with no code/reason check and no attempt limit
- `packages/stream/src/transport.ts:lines 134-145` -- delay is deterministic min(1s * 2^attempt, 15s); no randomisation, so many tabs reconnect in lockstep
- `packages/stream/src/stream-observer.ts:lines 342-353` -- onError callback fires only on the transition into ERROR, so repeated failed retries are invisible to consumers

### EM-379 · SSE has no library-level reconnect or backoff at all: it relies on...

Confidence: CONFLICTING
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/stream/src/transport.ts:lines 42 and 51-54`, `packages/stream/src/stream.ts:lines 356-361`, `ARCHITECTURE.md:lines 108 and 143`, `packages/stream/README.md:lines 198-203` (4 refs)

SSE has no library-level reconnect or backoff at all: it relies on the browser. The EventSource onerror handler maps both 'browser is retrying' and 'connection permanently closed' (non-200, wrong content-type, 401) to status 'error' without inspecting readyState, so a fatal SSE failure leaves the stream in 'error' forever until someone calls retry(). Root ARCHITECTURE.md describes the package as having reconnect backoff without saying it is WebSocket-only.

**Why it matters:** Teams expecting symmetric self-healing will ship SSE feeds that die permanently on one bad response (e.g. expired session) while status shows a generic 'error' that cannot be told apart from a transient blip.

**Evidence notes:**
- `packages/stream/src/transport.ts:lines 42 and 51-54` -- 'Browser reconnects natively'; onerror simply forwards handlers.onError(); readyState is never read outside test mocks
- `packages/stream/src/stream.ts:lines 356-361` -- retry() doc: 'EventSource stops auto-reconnecting after fatal errors' - the manual escape hatch is the only recovery
- `ARCHITECTURE.md:lines 108 and 143` -- stream described as having 'reconnect backoff' / 'Shared, cached long-lived connections with reconnect backoff'
- `packages/stream/README.md:lines 198-203` -- Transports section correctly says SSE reconnect follows the browser and server retry: config; only WS has client-side backoff

### EM-380 · Authentication cannot be carried by either transport: EventSource is...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/stream/src/transport.ts:lines 51 and 111`, `packages/stream/src/stream.ts:lines 141 and 153`, `packages/stream/src/stream-cache.ts:lines 54-60`, `packages/stream/ARCHITECTURE.md:section 7 Security Considerations` (4 refs)

Authentication cannot be carried by either transport: EventSource is created as new EventSource(uri) with no init (no withCredentials, no headers) and WebSocket as new WebSocket(uri) with no subprotocols. Additionally the uri is frozen at stream creation (a different uri under the same streamKey only logs console.error and the original wins), and WS reconnects reuse the original converted uri, so a short-lived token in the query string cannot be refreshed on reconnect without changing the streamKey.

**Why it matters:** Cross-origin cookie auth, bearer headers and rotating query-string tokens all need a workaround (proxy, cookie same-origin, or encoding the token version into the streamKey), and none of this is documented.

**Evidence notes:**
- `packages/stream/src/transport.ts:lines 51 and 111` -- new EventSource(uri) and new WebSocket(this.#uri) with no options or protocols argument
- `packages/stream/src/stream.ts:lines 141 and 153` -- #uri assigned once from config.uri; Stream exposes only a getter
- `packages/stream/src/stream-cache.ts:lines 54-60` -- uri mismatch on an existing key is only console.error; caller silently gets the original uri's data
- `packages/stream/ARCHITECTURE.md:section 7 Security Considerations` -- Authentication: Not applicable - access control delegated to the endpoints and host

### EM-381 · Frame-delivery parity gaps: SSE only listens to the default 'message'...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream/src/transport.ts:lines 52-54`, `packages/stream/src/transport.ts:lines 117-121`, `packages/stream/README.md:section Transports and Custom frame decoding` (3 refs)

Frame-delivery parity gaps: SSE only listens to the default 'message' event (eventSource.onmessage), so frames with a named 'event:' field are never delivered, and WebSocket silently drops any non-string frame (Blob/ArrayBuffer) via a typeof check. The only wire format supported is a text frame passed to decodeFn.

**Why it matters:** A backend that uses named SSE events or binary WS frames will appear connected but produce no data, with no warning or error.

**Evidence notes:**
- `packages/stream/src/transport.ts:lines 52-54` -- only onopen/onmessage/onerror assigned; no addEventListener for named events
- `packages/stream/src/transport.ts:lines 117-121` -- if (typeof event.data === 'string') handlers.onMessage(...) else dropped with no log
- `packages/stream/README.md:section Transports and Custom frame decoding` -- no mention of named SSE events or binary WS frames

### EM-382 · Message continuity across reconnects is unaddressed and differs by...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream/src/stream.ts:lines 272-289`, `packages/stream/src/transport.ts:lines 71-73 comment`, `packages/stream/src/stream.ts:lines 47-58` (3 refs)

Message continuity across reconnects is unaddressed and differs by transport: SSE gets the browser's automatic Last-Event-ID resume (if the server supports it), WebSocket has no resume or replay, and the library offers no gap detection. 'sequence' is just the count of decoded data frames since stream creation, not a wire-level id, so lost messages during a reconnect are invisible. state.data is last-write-wins; ordering is simply arrival order.

**Why it matters:** Consumers that need every message (audit trails, tracks) will silently lose data on WS reconnects and cannot even detect it without their own server-side sequence ids.

**Evidence notes:**
- `packages/stream/src/stream.ts:lines 272-289` -- dataUpdateCount increments only for dispatches carrying data; ignore/error/undecodable frames are not counted
- `packages/stream/src/transport.ts:lines 71-73 comment` -- 'EventSource-parity reconnect backoff' wording, though EventSource uses a browser-defined fixed delay and WS uses exponential backoff
- `packages/stream/src/stream.ts:lines 47-58` -- StreamMessage.sequence documented as dataUpdateCount at dispatch, stable across ring eviction

### EM-384 · Server-declared error frames (decodeFn returning kind 'error') are...

Confidence: CONFLICTING
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream/src/stream.ts:lines 240-244`, `packages/stream/src/stream.ts:lines 228-236 and 272-289`, `packages/stream/src/react/__tests__/decode-fn.test.tsx:lines 106-114` (3 refs)

Server-declared error frames (decodeFn returning kind 'error') are handled lossily: the frame.error payload is discarded (not stored in state, not passed to onError, which only receives the status string), and because only the transport's onopen ever sets CONNECTED, status stays 'error' even while later valid data frames keep arriving on the still-open connection until retry() or a reconnect. The existing test comment claims 'the API surfaces it', which does not match the code.

**Why it matters:** Apps using an envelope protocol will show a stuck error state with no message for a recoverable server-side error, and cannot display the server's reason.

**Evidence notes:**
- `packages/stream/src/stream.ts:lines 240-244` -- case 'error' dispatches { status: ERROR } only; frame.error is never read
- `packages/stream/src/stream.ts:lines 228-236 and 272-289` -- data dispatch merges { data, dataUpdatedAt } into state and leaves status untouched
- `packages/stream/src/react/__tests__/decode-fn.test.tsx:lines 106-114` -- comment says 'the API surfaces it, TanStack v5 style' but test only asserts isError and onError('error')

### EM-385 · Several failure paths are console-only and leave the stream looking...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream/src/stream.ts:lines 200-211 and 32-37`, `packages/stream/src/stream-observer.ts:lines 294-306`, `packages/stream/src/react/__tests__/decode-fn.test.tsx:test 'contains decodeFn throws' (line 146)` (3 refs)

Several failure paths are console-only and leave the stream looking healthy: a throwing decodeFn (including the default JSON.parse on a malformed frame) drops the frame with console.error and no status change or onError; a throwing select keeps the previous slice; none reach the consumer-facing error path.

**Why it matters:** A backend format change produces a UI frozen on old data with status 'connected', diagnosable only from the browser console.

**Evidence notes:**
- `packages/stream/src/stream.ts:lines 200-211 and 32-37` -- #decode catches, console.error, returns undefined; defaultDecodeFn is a bare JSON.parse
- `packages/stream/src/stream-observer.ts:lines 294-306` -- select throw logs and returns the previous #selectResult
- `packages/stream/src/react/__tests__/decode-fn.test.tsx:test 'contains decodeFn throws' (line 146)` -- the console-only behavior is asserted as intended

### EM-386 · Transport construction is unguarded: new EventSource / new WebSocket...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream/src/stream.ts:lines 213-217 and 305-320`, `packages/stream/src/transport.ts:lines 51, 111 and 140-144`, `packages/stream/src/react/use-stream.ts:lines 69-79` (3 refs)

Transport construction is unguarded: new EventSource / new WebSocket can throw synchronously (for example a malformed uri), and Stream.#connect calls createTransport without try/catch inside addObserver, which runs inside the hook's useSyncExternalStore subscribe at commit time. The failure surfaces as a React error rather than status 'error'. The WS reconnect timer callback also calls #open unguarded, so a throw there silently ends the retry chain.

**Why it matters:** A bad uri (for example one built from an undefined env var) can take down a component subtree instead of showing a connection error.

**Evidence notes:**
- `packages/stream/src/stream.ts:lines 213-217 and 305-320` -- #connect calls createTransport directly; addObserver calls #connect with no catch
- `packages/stream/src/transport.ts:lines 51, 111 and 140-144` -- constructors invoked bare; reconnect timer calls this.#open() with no catch
- `packages/stream/src/react/use-stream.ts:lines 69-79` -- observer.subscribe is invoked inside useSyncExternalStore's subscribe callback

### EM-387 · SSR memory growth: the README setup shows a module-level new...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream/README.md:line 382`, `packages/stream/src/removable.ts:lines 23-25 and 61-67`, `packages/stream/src/react/use-stream.ts:lines 52-55`, `packages/stream/README.md:line 169` (4 refs)

SSR memory growth: the README setup shows a module-level new StreamClient(), on the server gcTime defaults to Infinity, and hooks build observers (and therefore Stream objects in the cache) during render via the useState initializer. Streams built during SSR are never gc'd, so a shared module-level client on the server accumulates one Stream per distinct streamKey across requests, even though no connection is opened.

**Why it matters:** In Next.js the documented setup can leak memory on the server for high-cardinality keys (per-user, per-entity); teams must create the client per request or per browser singleton.

**Evidence notes:**
- `packages/stream/README.md:line 382` -- const streamClient = new StreamClient(); at module scope in the Setup (React) example
- `packages/stream/src/removable.ts:lines 23-25 and 61-67` -- server default Infinity ('SSR must not leak timers into the request'), so scheduleGc never arms a timer
- `packages/stream/src/react/use-stream.ts:lines 52-55` -- new StreamObserver(cache, options) runs in render, whose constructor calls cache.build
- `packages/stream/README.md:line 169` -- documents only that 'SSR renders do not connect'; says nothing about per-request clients

### EM-390 · No backpressure or message-rate control and unmeasured hot-path cost:...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream/src/stream.ts:lines 177-179 and 258-270`, `packages/stream/src/stream.ts:lines 281-284 and 296-301`, `packages/stream/src/react/use-stream-state.ts:lines 62-79`, `packages/stream-devtools/src/store.ts:lines 41, 170-173, 230 and 399-403` (4 refs)

No backpressure or message-rate control and unmeasured hot-path cost: every data frame runs JSON.parse, a replaceEqualDeep deep compare, an O(messageHistory) array copy in #recordMessage, per-observer callbacks and a cache-wide 'updated' event; every useStreamState/useStreamCount subscriber then recomputes getAll().filter().map() plus replaceEqualDeep on any stream's message. messageHistory has no upper bound, only ratchets up, and the devtools store forces it to 50 on every stream it sees and never lowers it, even after dispose.

**Why it matters:** High-rate feeds (tracks, telemetry) have no throttle and no benchmarks exist in the package, so frame-budget regressions would first show up in the consuming app.

**Evidence notes:**
- `packages/stream/src/stream.ts:lines 177-179 and 258-270` -- setMessageHistory = Math.max(previous, cap); append does [...messages, entry].slice(-cap) per message
- `packages/stream/src/stream.ts:lines 281-284 and 296-301` -- replaceEqualDeep per data frame; cache.notify 'updated' per dispatch
- `packages/stream/src/react/use-stream-state.ts:lines 62-79` -- each cache event recomputes the full filtered/selected result before deciding whether to notify React
- `packages/stream-devtools/src/store.ts:lines 41, 170-173, 230 and 399-403` -- RING_BUFFER_SIZE 50 applied to all streams; dispose() does not undo it

### EM-392 · stream depends on @tanstack/query-core as a hard dependency...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream/package.json:line 8`, `packages/stream/src/removable.ts:lines 15-27`, `packages/stream/src/subscribable.ts:lines 13-14`, `packages/stream/src/stream-observer.ts:lines 375-377` (4 refs)

stream depends on @tanstack/query-core as a hard dependency (^5.101.2) and ports its internals by hand (Removable, Subscribable and shallowEqual are marked 'copied'/'port', QueryObserver and QueriesObserver semantics are re-implemented) with no recorded baseline version. It also uses the notifyManager, timeoutManager and environmentManager singletons; the claim that a host's custom TimeoutProvider governs stream gc only holds if the app resolves a single query-core copy.

**Why it matters:** Upstream behavior changes (gc semantics, notifyManager scheduling) will not flow into the ported code, and a duplicate query-core in the app silently splits scheduler and timeout configuration.

**Evidence notes:**
- `packages/stream/package.json:line 8` -- '@tanstack/query-core': '^5.101.2' under dependencies, not peerDependencies
- `packages/stream/src/removable.ts:lines 15-27` -- 'Port of TanStack Query's Removable'; 'a host's custom TimeoutProvider governs stream gc too'
- `packages/stream/src/subscribable.ts:lines 13-14` -- 'Copied from @tanstack/query-core (not exported)'
- `packages/stream/src/stream-observer.ts:lines 375-377` -- shallowEqual 'copied from tanstack' with a biome-ignore

### EM-393 · stream-devtools is tightly coupled to a narrow TanStack version...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream-devtools/package.json:lines 11-13 and 58-66`, `pnpm-lock.yaml:lines 4541, 4547 and 12401-12410`, `packages/stream-devtools/src/core.ts:lines 17-21`, `packages/stream-devtools/src/react/plugin.tsx:lines 48-50`, `packages/stream-devtools/src/styles/tokens.ts:lines 15-19` (5 refs)

stream-devtools is tightly coupled to a narrow TanStack version window and undocumented upstream behavior: the only peer is @tanstack/devtools ^0.14.2 (caret on 0.x allows 0.14.x only, and the React shell @tanstack/react-devtools is not declared at all), the bundled @tanstack/devtools-ui is 0.6.0 while the 0.14.2 shell itself depends on devtools-ui 0.7.1 (both in the lockfile), core.ts casts around constructCoreClass's types to pass a custom store prop, the plugin memoizes because 'the upstream panel remounts on props identity', and the palette is a vendored copy of TanStack's tokens.

**Why it matters:** A TanStack devtools minor bump (0.15) or devtools-ui skew can break theming or panel mounting with no compile-time signal, and the published package will not install cleanly against it.

**Evidence notes:**
- `packages/stream-devtools/package.json:lines 11-13 and 58-66` -- devDependencies devtools ^0.14.2, devtools-ui ^0.6.0, devtools-utils ^0.4.0; peer @tanstack/devtools optional
- `pnpm-lock.yaml:lines 4541, 4547 and 12401-12410` -- both @tanstack/devtools-ui 0.6.0 and 0.7.1 resolved; devtools@0.14.2 depends on devtools-ui 0.7.1
- `packages/stream-devtools/src/core.ts:lines 17-21` -- 'cast: the lazy panel takes an injected store constructCoreClass cannot accept custom props upstream'
- `packages/stream-devtools/src/react/plugin.tsx:lines 48-50` -- memoized element because the upstream panel remounts on props identity
- `packages/stream-devtools/src/styles/tokens.ts:lines 15-19` -- vendored copy of the TanStack devtools palette

### EM-394 · The panel UI is a bundled SolidJS app (solid-js runtime, devtools-ui,...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream-devtools/tsdown.config.ts:lines 28-31`, `packages/stream-devtools/src/react/__tests__/plugin.test.tsx:tests at lines 50 and 61`, `packages/stream-devtools/src/__tests__/store.test.ts:tests at lines 57 and 88`, `packages/stream-devtools/package.json:line 22` (4 refs)

The panel UI is a bundled SolidJS app (solid-js runtime, devtools-ui, goober, radashi inlined; only @accelint/stream and react external) that is never mounted by any test: components/ has no tests, plugin.test.tsx covers only the no-op twin and the missing-provider message, and store.test.ts has two tests. Interaction between the bundled Solid runtime and the host shell's own Solid copy, and all panel behavior, is verified only by hand in the apps/next demo.

**Why it matters:** Regressions in the panel (about 1.4k LOC of Solid components) or a Solid version mismatch with the shell would not be caught by CI.

**Evidence notes:**
- `packages/stream-devtools/tsdown.config.ts:lines 28-31` -- 'bundle solid + devtools-ui into dist'; external: ['@accelint/stream', 'react']
- `packages/stream-devtools/src/react/__tests__/plugin.test.tsx:tests at lines 50 and 61` -- only 'no-op twin renders nothing' and 'renders guidance instead of crashing when no provider is present'
- `packages/stream-devtools/src/__tests__/store.test.ts:tests at lines 57 and 88` -- only ratchet-history and lifecycle/close cases; throttle, dispose, simulateError, injectMessage are not exercised
- `packages/stream-devtools/package.json:line 22` -- solid-js ^1.9.7 is a devDependency baked into the bundle at build time

### EM-395 · Devtools store memory growth: timelines are keyed by streamHash and...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/stream-devtools/src/store.ts:lines 142-147 and 239-250`, `packages/stream-devtools/src/store.ts:lines 178-195`, `packages/stream-devtools/src/store.ts:lines 34-44` (3 refs)

Devtools store memory growth: timelines are keyed by streamHash and 'deliberately outlive streams' with no pruning on removal, and every published snapshot (up to ~10/s) copies every timeline ever recorded plus projects every live stream's message log. Apps with high-cardinality streamKeys (per-entity streams, rotating keys) accumulate entries for the lifetime of the client.

**Why it matters:** Long dev sessions on apps with many distinct stream keys will see growing memory and slower panel updates.

**Evidence notes:**
- `packages/stream-devtools/src/store.ts:lines 142-147 and 239-250` -- timelines Map never deleted; trackRemoved only appends a 'removed' event and drops lastStatuses
- `packages/stream-devtools/src/store.ts:lines 178-195` -- buildSnapshot slices every timeline and projects messages for every stream on each publish
- `packages/stream-devtools/src/store.ts:lines 34-44` -- only per-stream caps exist (TIMELINE_SIZE 100, RING_BUFFER_SIZE 50), no cap on the number of tracked hashes

### EM-397 · Pause and disable semantics are easy to misread: pause() only...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream/src/stream-observer.ts:lines 243-251 and 309-314`, `packages/stream/src/react/__tests__/use-sse-stream.test.tsx:lines 351-355` (2 refs)

Pause and disable semantics are easy to misread: pause() only detaches the observer, so the connection stays open until gcTime (30s by default, forever with Infinity), and an observer with no stream (disabled or paused) reports status 'connecting' with isConnecting true rather than 'disconnected'. The pause() doc comment says 'closes if last observer', which is only eventually true.

**Why it matters:** UI that shows a spinner for isConnecting, or that relies on pause to free a server connection, will misbehave for paused or enabled=false streams.

**Evidence notes:**
- `packages/stream/src/stream-observer.ts:lines 243-251 and 309-314` -- pause() calls #unsubscribe; result status defaults to STREAM_STATUS.CONNECTING when #stream is undefined
- `packages/stream/src/react/__tests__/use-sse-stream.test.tsx:lines 351-355` -- 'pause detaches the observer; the stream lingers with its EventSource open'

### EM-398 · Stream configuration is first-consumer-wins with uneven warnings: a...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream/src/stream-cache.ts:lines 49-73`, `packages/stream/src/stream-observer.ts:lines 38-42`, `packages/stream/src/removable.ts:lines 60-68` (3 refs)

Stream configuration is first-consumer-wins with uneven warnings: a conflicting uri or transport for an existing streamKey logs console.error, but a different decodeFn is silently ignored; gcTime and messageHistory only ratchet up, so any consumer that omits gcTime pulls the stream up to the 30s default and none can lower it. Two hooks sharing a key but expecting different decoders will get the first one's frames.

**Why it matters:** Shared keys across features can produce wrong data shapes with no diagnostic, depending purely on mount order.

**Evidence notes:**
- `packages/stream/src/stream-cache.ts:lines 49-73` -- existing-stream branch checks uri and transport but never compares decodeFn
- `packages/stream/src/stream-observer.ts:lines 38-42` -- decodeFn 'Fixed at first build - first consumer wins'
- `packages/stream/src/removable.ts:lines 60-68` -- updateGcTime = Math.max(current, requested ?? default)

### EM-399 · useStreamState computes its snapshot once on first render and again...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/stream/src/react/use-stream-state.ts:lines 52-79`, `packages/stream/src/react/__tests__/use-stream-state.test.tsx:tests at lines 74-218` (2 refs)

useStreamState computes its snapshot once on first render and again only when a cache event fires; it does not recompute when options.filters/select change between renders or when subscribing, so a changed filter keeps showing the old result until the next cache event, and events emitted between render and subscribe can be missed. No test re-renders the hook with different filters.

**Why it matters:** Dashboards driving useStreamState/useStreamCount from changing props (selected tab, route) can show stale membership or counts.

**Evidence notes:**
- `packages/stream/src/react/use-stream-state.ts:lines 52-79` -- result ref initialised once; optionsRef updated in an effect; getSnapshot returns result.current; recompute happens only inside cache.subscribe callback
- `packages/stream/src/react/__tests__/use-stream-state.test.tsx:tests at lines 74-218` -- no rerender with changed filters is exercised

### EM-400 · The WebSocket transport has never run against a real server in this...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `apps/next/src/features/stream/client.tsx:lines 29-35`, `apps/next/app/stream/sse/route.ts:lines 12-17`, `packages/stream/src/test/utils.ts:lines 33-35 and 78-92` (3 refs)

The WebSocket transport has never run against a real server in this repo: the apps/next demo and its route handlers only exercise SSE (useSSEStream/useSSEStreams, /stream/sse and /stream/events), and unit tests use mocks in which MockWebSocket.close() does not fire onclose and MockEventSource has no readyState-on-error behavior or named events. Real-browser close/error ordering, close codes and fatal-versus-transient SSE errors are therefore untested.

**Why it matters:** The riskiest transport code (reconnect timers, closed flag, socket replacement) is validated only against hand-written fakes, so first real use may expose browser-specific behavior.

**Evidence notes:**
- `apps/next/src/features/stream/client.tsx:lines 29-35` -- imports only useSSEStream and useSSEStreams from @accelint/stream/react
- `apps/next/app/stream/sse/route.ts:lines 12-17` -- demo SSE source; the only other route is events/route.ts, also SSE; no WebSocket route exists
- `packages/stream/src/test/utils.ts:lines 33-35 and 78-92` -- MockEventSource.close only sets readyState; MockWebSocket.close only sets readyState while simulateServerClose is the sole path that fires onclose

### EM-401 · Self-targeted (default) delivery hands listeners the same payload...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/bus/src/broadcast/index.ts:lines 386-399`, `packages/bus/src/broadcast/types.ts:lines 39-48`, `packages/bus/src/react/index.ts:lines 86-89` (3 refs)

Self-targeted (default) delivery hands listeners the same payload object reference the emitter passed, while only emits with target all, others or a UUID call BroadcastChannel postMessage, which structured-clones synchronously and can throw DataCloneError out of emit() because there is no try/catch. Semantics therefore differ between local and cross-context delivery, and useEmit defaults its event generic to Payload<string, any>, weakening the StructuredCloneable typing.

**Why it matters:** Turning on cross-tab delivery (global or per-event target all/others) for an event whose payload holds functions, class instances or deck.gl picking objects will throw at the emit call site and silently changes mutation semantics for listeners.

**Evidence notes:**
- `packages/bus/src/broadcast/index.ts:lines 386-399` -- target self skips postMessage; local handleListeners(message) receives the original payload; postMessage call is unguarded
- `packages/bus/src/broadcast/types.ts:lines 39-48` -- payload typed as StructuredCloneableData, enforced only at compile time
- `packages/bus/src/react/index.ts:lines 86-89` -- useEmit Events default is Payload<string, any> with a biome-ignore for noExplicitAny

### EM-402 · Broadcast.getInstance(config) honors config only on its first call,...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/bus/src/broadcast/index.ts:line 95`, `packages/bus/src/broadcast/constants.ts:line 17`, `packages/map-toolkit/src/camera/store.ts:line 47`, `packages/design-toolkit/src/components/drawer/context.tsx:line 49`, `packages/bus/README.md:section Configuration` (5 refs)

Broadcast.getInstance(config) honors config only on its first call, and map-toolkit and design-toolkit call getInstance() with no config at module top level, so in practice the default channel name @accelint/bus is fixed for every consumer. Any other code on the same origin using @accelint/bus shares that channel once cross-context targets are enabled, and messages carry no namespace or version.

**Why it matters:** A second app or microfrontend on the same origin, or a different bus version in another tab, would receive and have to parse this package's cross-tab messages, and renaming the channel later is breaking for already-open tabs.

**Evidence notes:**
- `packages/bus/src/broadcast/index.ts:line 95` -- Broadcast.instance ??= new Broadcast(config) so later config is ignored
- `packages/bus/src/broadcast/constants.ts:line 17` -- channelName default is '@accelint/bus'
- `packages/map-toolkit/src/camera/store.ts:line 47` -- const cameraBus = Broadcast.getInstance() evaluated at import time with no config
- `packages/design-toolkit/src/components/drawer/context.tsx:line 49` -- export const bus = Broadcast.getInstance() at module level
- `packages/bus/README.md:section Configuration` -- documents event targeting only; overriding channelName is not documented

### EM-403 · destroy() unconditionally sets the static singleton to null even when...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/bus/src/broadcast/index.ts:lines 417-438`, `packages/bus/src/broadcast/index.ts:lines 377-379`, `packages/bus/src/react/index.ts:lines 46, 96, 135, 161`, `packages/map-toolkit/src/camera/store.ts:line 47`, `packages/bus/src/broadcast/index.test.ts:lines 33-39` (5 refs)

destroy() unconditionally sets the static singleton to null even when called on a non-singleton instance, and hooks and stores cache the instance they first obtained (useRef at first render, getInstance at import time), so after a destroy they keep pointing at a closed bus whose listeners were cleared and whose emit() only logs a console warning.

**Why it matters:** HMR, test teardown, or any app code calling destroy() leaves map-toolkit stores and mounted hooks silently disconnected from the new singleton, so events stop flowing with only a console warning.

**Evidence notes:**
- `packages/bus/src/broadcast/index.ts:lines 417-438` -- destroy clears listeners and sets Broadcast.instance = null regardless of which instance called it
- `packages/bus/src/broadcast/index.ts:lines 377-379` -- emit returns console.warn when channel is null
- `packages/bus/src/react/index.ts:lines 46, 96, 135, 161` -- useRef(Broadcast.getInstance()) captured at first render
- `packages/map-toolkit/src/camera/store.ts:line 47` -- module-level bus reference never refreshed
- `packages/bus/src/broadcast/index.test.ts:lines 33-39` -- tests call Broadcast.getInstance().destroy() in beforeEach to reset the singleton

### EM-404 · The bus is name-agnostic and the event-name contract is owned...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/map-toolkit/src/map-mode/events.ts:lines 16 and 43`, `packages/map-toolkit/src/map-cursor/events.ts:lines 38-42`, `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/events.ts:lines 35-39`, `packages/design-toolkit/src/components/drawer/events.ts:lines 14-20`, `packages/map-toolkit/src/viewport/store.ts:line 43` (5 refs)

The bus is name-agnostic and the event-name contract is owned piecemeal by consuming packages with inconsistent conventions and no registry: map-toolkit uses map-mode:change:request, cursor:change-request and shapes:*, design-toolkit uses PascalCase Drawer:open. All share one runtime singleton and the per-module getInstance generic is compile-time only, so a duplicate type string with a different payload would not be caught anywhere.

**Why it matters:** Renaming or adding an event string is an implicit cross-package (and semver) contract change with no compile-time or runtime collision check, and external consumers listening by string can break silently.

**Evidence notes:**
- `packages/map-toolkit/src/map-mode/events.ts:lines 16 and 43` -- namespace 'map-mode' with change:request nesting
- `packages/map-toolkit/src/map-cursor/events.ts:lines 38-42` -- 'cursor:change-request' uses a hyphen where map-mode uses a colon
- `packages/map-toolkit/src/deckgl/shapes/draw-shape-layer/events.ts:lines 35-39` -- 'shapes:drawing', 'shapes:drawn' literal strings, no namespace constant
- `packages/design-toolkit/src/components/drawer/events.ts:lines 14-20` -- DrawerEventNamespace = 'Drawer' PascalCase
- `packages/map-toolkit/src/viewport/store.ts:line 43` -- getInstance with MapEventType generic, same singleton as camera/store.ts line 47 with CameraEvent

### EM-405 · Broadcast's constructor calls new BroadcastChannel with no feature...

Confidence: CONFLICTING
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `packages/bus/src/broadcast/index.ts:lines 103-106 and 126`, `packages/map-toolkit/src/camera/store.ts:line 47`, `packages/bus/src/react/index.ts:line 46`, `packages/bus/README.md:line 5`, `packages/bus/package.json:line 25` (5 refs)

Broadcast's constructor calls new BroadcastChannel with no feature guard, and consuming packages construct it at module-evaluation time (module-level getInstance) and during render (hooks), so importing or server-rendering in a runtime lacking BroadcastChannel throws, and in Node a live channel is opened at import. The null-channel guard in emit() is only reachable after destroy(). The README claims Node 18+ while package engines require Node 22.

**Why it matters:** apps/next and any SSR or edge consumer importing map-toolkit or design-toolkit runs this side effect at import; behavior in runtimes without BroadcastChannel and open-handle effects on Node processes are unverified.

**Evidence notes:**
- `packages/bus/src/broadcast/index.ts:lines 103-106 and 126` -- new BroadcastChannel unguarded; only the visibilitychange listener has a typeof check
- `packages/map-toolkit/src/camera/store.ts:line 47` -- getInstance at module scope
- `packages/bus/src/react/index.ts:line 46` -- useRef(Broadcast.getInstance()) runs during render, including server render
- `packages/bus/README.md:line 5` -- compatible with Node.js v18+ and modern browsers
- `packages/bus/package.json:line 25` -- engines node >=22

### EM-406 · Listener callbacks run synchronously inside emit() with no try/catch:...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/bus/src/broadcast/index.ts:lines 184-191`, `packages/bus/src/broadcast/index.ts:lines 397-399`, `AGENTS.md:section Performance-sensitive changes` (3 refs)

Listener callbacks run synchronously inside emit() with no try/catch: a throwing listener aborts delivery to later listeners of that event, skips removal of a once listener (so it fires again), and propagates the exception into the emitting call site.

**Why it matters:** Because map-toolkit stores and UI hooks chain through the bus, one faulty subscriber can break unrelated subscribers and the emitter's own code, and any fix touches an approval-gated hot path.

**Evidence notes:**
- `packages/bus/src/broadcast/index.ts:lines 184-191` -- for loop calls callback(data) then removes once listeners; no error handling
- `packages/bus/src/broadcast/index.ts:lines 397-399` -- emit calls handleListeners synchronously for non-others targets
- `AGENTS.md:section Performance-sensitive changes` -- bus event dispatch is listed as a known hot path, so adding guards needs measurement and approval

### EM-407 · SharedWorker replies are misrouted when more than one tab connects:...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/web-worker/src/worker/index.ts:lines 247-257`, `packages/web-worker/src/worker/index.ts:lines 259-276`, `packages/web-worker/src/worker/index.ts:lines 16-18`, `packages/web-worker/README.md:line 151` (4 refs)

SharedWorker replies are misrouted when more than one tab connects: expose() keeps a single endpoint variable that onConnect overwrites with the latest port, but onMessage replies via endpoint.postMessage, so a response goes to the most recently connected port rather than the one that sent the request. Request ids come from a per-context counter, so ids such as add_1 can collide across tabs and resolve the wrong caller.

**Why it matters:** The documented multi-tab SharedWorker use case can deliver results to the wrong tab or leave requests unanswered, and the package has no tests that would reveal it.

**Evidence notes:**
- `packages/web-worker/src/worker/index.ts:lines 247-257` -- let endpoint = self; onConnect sets endpoint = e.ports[0] on every connection
- `packages/web-worker/src/worker/index.ts:lines 259-276` -- replies posted with endpoint.postMessage, not the originating event port
- `packages/web-worker/src/worker/index.ts:lines 16-18` -- uuid(namespace) is a module-level counter producing name_N ids
- `packages/web-worker/README.md:line 151` -- documents SharedWorkers shared across tabs and iframes

### EM-408 · run() promises settle only when a reply is posted, and several paths...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Evidence: `packages/web-worker/src/worker/index.ts:lines 263-276`, `packages/web-worker/src/worker/index.ts:lines 148-153 and 168-180`, `packages/web-worker/src/worker/index.ts:line 21`, `packages/web-worker/README.md:lines 188-200` (4 refs)

run() promises settle only when a reply is posted, and several paths post none: an action name not in the table, an action returning a falsy value instead of the [value, transferables] tuple, destroy() with requests in flight (no rejection and pending handlers stay registered), and an error that cannot be structured-cloned (postMessage inside catch can itself throw). There is no timeout, a falsy thrown value resolves as success, and create<Functions> types plain return values while expose requires tuples with Actions typed as any, so types do not catch any of this.

**Why it matters:** A typo in an action name, a forgotten tuple return, or terminating the worker mid-request leaves callers awaiting forever, which presents as a hung task rather than an error.

**Evidence notes:**
- `packages/web-worker/src/worker/index.ts:lines 263-276` -- if (action) and if (result) guards post nothing otherwise; catch posts raw error unguarded
- `packages/web-worker/src/worker/index.ts:lines 148-153 and 168-180` -- emitter handler only removed on reply; error ? reject : resolve; destroy does not reject pending requests
- `packages/web-worker/src/worker/index.ts:line 21` -- type Actions = Record<string, (...args: any[]) => any>
- `packages/web-worker/README.md:lines 188-200` -- void actions must explicitly return [undefined, []]

### EM-409 · Runtime and bundler assumptions are implicit: isSharedWorker uses w...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `packages/web-worker/src/worker/index.ts:lines 51-53 and 115-117`, `packages/web-worker/README.md:line 37`, `packages/web-worker/tsdown.config.ts:line 29` (3 refs)

Runtime and bundler assumptions are implicit: isSharedWorker uses w instanceof SharedWorker, which throws ReferenceError wherever the SharedWorker global is undefined (for example Node or jsdom) even for plain Workers; create() invokes the factory immediately so it cannot run during SSR; and the documented factory new Worker(new URL('./x.ts', import.meta.url)) only works with a bundler that rewrites worker URLs, while the package ships platform-neutral unbundled ESM and configures no bundler.

**Why it matters:** Consumers on a non-Vite/webpack toolchain, SSR frameworks, or test environments must discover these requirements by failure.

**Evidence notes:**
- `packages/web-worker/src/worker/index.ts:lines 51-53 and 115-117` -- instanceof SharedWorker evaluated for every worker; createFn() called immediately
- `packages/web-worker/README.md:line 37` -- new Worker(new URL('./my-worker.ts', import.meta.url))
- `packages/web-worker/tsdown.config.ts:line 29` -- platform neutral

### EM-412 · Callsite tracking depends on the V8-only Error.prepareStackTrace...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Evidence: `packages/logger/src/plugins/callsite.ts:lines 17 and 25-29`, `packages/logger/src/plugins/callsite.ts:lines 31-36 and 44`, `packages/logger/src/plugins/callsite.test.ts:line 18`, `packages/logger/README.md:lines 9 and 508-515` (4 refs)

Callsite tracking depends on the V8-only Error.prepareStackTrace CallSite API (via the callsites package) and on LogLayer frame names matching an unanchored /(info|warn|error|debug|trace|fatal)/ regex. On non-V8 browsers no frames are produced so callSite becomes 'unknown', and in minified or sourcemap-less bundles the reported file:line:column is compiled output or a logger-internal frame rather than the caller's source. The unit tests mock the callsites module entirely, so no real stack is ever exercised.

**Why it matters:** Production browser logs may carry misleading or unusable callSite values that differ by browser, which matters if anyone indexes or alerts on that field.

**Evidence notes:**
- `packages/logger/src/plugins/callsite.ts:lines 17 and 25-29` -- LEVEL_REGEX and callsites() with an 'unknown' fallback when no sites
- `packages/logger/src/plugins/callsite.ts:lines 31-36 and 44` -- NOTE says callsites are unpredictable across prod vs dev, sourcemaps and server vs browser; level found by function-name regex
- `packages/logger/src/plugins/callsite.test.ts:line 18` -- vi.mock('callsites') with hand-built CallSite objects
- `packages/logger/README.md:lines 9 and 508-515` -- claims every log entry includes file and line, example shows a src path

### EM-415 · Clock-aligned timers assume wall-clock Date.now() and unthrottled...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-03
Evidence: `packages/temporal/src/timers/utils.ts:lines 35-37 and 60-67`, `packages/temporal/src/timers/index.ts:lines 51-53 and 91-99`, `packages/temporal/README.md:line 15` (3 refs)

Clock-aligned timers assume wall-clock Date.now() and unthrottled setTimeout: remainder(ms) aligns to multiples of ms since the Unix epoch (not to second or minute boundaries for intervals that do not divide 60 s), re-reads the system clock every tick so clock adjustments shift the schedule, and background-tab timer clamping makes sub-second intervals and the README promise of firing precisely at second boundaries unreliable. setClockTimeout fires at the next second boundary plus ms, so total latency is ms plus up to one second.

**Why it matters:** Clocks, polling and animation built on these helpers will jitter or skip in hidden tabs and after system clock changes, and ms-delay semantics differ from native setTimeout.

**Evidence notes:**
- `packages/temporal/src/timers/utils.ts:lines 35-37 and 60-67` -- interval - (Date.now() % interval); setTimeout to the next second
- `packages/temporal/src/timers/index.ts:lines 51-53 and 91-99` -- drift correction via remainder(ms); setClockTimeout waits for next second then setTimeout(cb, ms)
- `packages/temporal/README.md:line 15` -- ensuring callbacks fire precisely at second boundaries

### EM-416 · The ms argument of the clock timers is never validated: remainder(0)...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/temporal/src/timers/utils.ts:line 36`, `packages/temporal/src/timers/index.ts:lines 51-53`, `packages/temporal/src/timers/index.test.ts:lines 142-168` (3 refs)

The ms argument of the clock timers is never validated: remainder(0) evaluates to NaN (Date.now() % 0) and negative values yield negative delays, both of which setTimeout treats as roughly zero, so a zero or negative interval would reschedule continuously. The edge-case tests only assert that the callback ran at least once and a cleanup function was returned, not that the loop is bounded.

**Why it matters:** A computed interval that ends up at zero can create a busy timer loop in a UI thread with no error, since cb errors are the only thing that stop it.

**Evidence notes:**
- `packages/temporal/src/timers/utils.ts:line 36` -- return interval - (Date.now() % interval) with no input checks
- `packages/temporal/src/timers/index.ts:lines 51-53` -- adjustedMs = remainder(ms) passed straight to setTimeout
- `packages/temporal/src/timers/index.test.ts:lines 142-168` -- zero and negative interval tests assert toHaveBeenCalled only

### EM-419 · Key-up and held-key handling assume the browser always delivers a...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-03
Evidence: `packages/hotkey-manager/src/actions/handle-on-key-up/index.ts:lines 32-70`, `packages/hotkey-manager/src/actions/handle-on-key-down/index.ts:lines 61-76`, `packages/hotkey-manager/src/actions/global-bind/index.ts:lines 47-48`, `packages/hotkey-manager/README.md:lines 236-239 and 253` (4 refs)

Key-up and held-key handling assume the browser always delivers a keyup whose modifier state equals the keydown's: keyup is matched through eventToId(event) against active combinations, so releasing a modifier before the key (or macOS suppressing keyup for keys pressed while Cmd is held, not verified here) means onKeyUp never fires and held-timeout and held-triggered entries are never cleaned. Only keydown and keyup listeners are bound, with no blur or visibilitychange cleanup, and a leftover held timeout makes later keydowns for that id skip scheduling onKeyHeld.

**Why it matters:** Shortcuts defined with onKeyUp (the README's recommended style, including its Cmd+S example) may never fire for modifier combinations on some platforms, and hold actions can fire late or stick after focus loss.

**Evidence notes:**
- `packages/hotkey-manager/src/actions/handle-on-key-up/index.ts:lines 32-70` -- lookup by current event modifiers; cleanup of held state only inside the matched branch
- `packages/hotkey-manager/src/actions/handle-on-key-down/index.ts:lines 61-76` -- hasHeldTimeout short-circuits; window.setTimeout stored until keyup
- `packages/hotkey-manager/src/actions/global-bind/index.ts:lines 47-48` -- only keydown and keyup are registered on window
- `packages/hotkey-manager/README.md:lines 236-239 and 253` -- Cmd+S example uses onKeyUp; onKeyUp is the recommended action style

### EM-420 · Input-field suppression is limited to event.target being an...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-03
Evidence: `packages/hotkey-manager/src/lib/is-input-field/index.ts:lines 33-44`, `packages/hotkey-manager/src/actions/handle-on-key-down/index.ts:lines 40-47`, `packages/hotkey-manager/README.md:line 11` (3 refs)

Input-field suppression is limited to event.target being an HTMLInputElement, HTMLTextAreaElement or contentEditable HTMLElement by instanceof. Select elements, role=textbox widgets, targets inside shadow roots (retargeted to the host at the window listener) and elements from other frames or realms count as non-input, so hotkeys still fire while the user types or chooses there, and every input type including checkbox and button is treated as an input. Inferred from code, not tested in a browser.

**Why it matters:** Accessibility and data-entry regressions are possible when custom editors or web components sit inside an app that registers single-key hotkeys.

**Evidence notes:**
- `packages/hotkey-manager/src/lib/is-input-field/index.ts:lines 33-44` -- instanceof checks on event.target only
- `packages/hotkey-manager/src/actions/handle-on-key-down/index.ts:lines 40-47` -- isInput && !config.allowInputFields skips the hotkey
- `packages/hotkey-manager/README.md:line 11` -- Input Field Safety: disables hotkeys when typing in forms and text fields

### EM-434 · The dist tsconfig extends library-isolated, so every exported...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `packages/core/tsconfig.dist.json:extends`, `packages/core/tsconfig.dev.json:compilerOptions`, `packages/predicates/src/does-not-start-with/index.ts:export doesNotStartWith` (3 refs)

The dist tsconfig extends library-isolated, so every exported function in these packages must now carry an explicit return type annotation. The change added return types to dozens of exports (xor, isBetween, isNoYes helpers, doesNotStartWith, random, array and logical helpers in core). No doc states this rule for contributors; it is enforced only by the build/dist tsconfig preset, while the dev config turns isolatedDeclarations off, so the editor and pnpm typecheck will not flag a missing annotation.

**Why it matters:** A new export without a return type passes pnpm typecheck but may fail build or the dist declaration emit, so contributors can be surprised late in the cycle.

**Evidence notes:**
- `packages/core/tsconfig.dist.json:extends` -- @accelint/typescript-config/tsc/dom/library-isolated
- `packages/core/tsconfig.dev.json:compilerOptions` -- isolatedDeclarations false
- `packages/predicates/src/does-not-start-with/index.ts:export doesNotStartWith` -- return type annotated as (input: string) => boolean

### EM-441 · ProgressBar hard-codes currency formatting to USD (currency: 'USD'...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-15
Evidence: `packages/design-toolkit/src/components/progress-bar/index.tsx:formatOptions in ProgressBar`, `packages/design-toolkit/src/components/progress-bar/index.tsx:unit prop JSDoc` (2 refs)

ProgressBar hard-codes currency formatting to USD (currency: 'USD' when format is 'currency') and takes no locale or currency prop. For format 'unit', a missing unit prop is passed through as undefined with no guard, which makes Intl.NumberFormat throw.

**Why it matters:** ProgressBar is a new public export. Non-USD users cannot get correct output, and a missing unit is a runtime error, not a type or validation error. Both are easy to hit once consumers adopt the component.

**Evidence notes:**
- `packages/design-toolkit/src/components/progress-bar/index.tsx:formatOptions in ProgressBar` -- ...(format === 'currency' && { currency: 'USD' }); ...(format === 'unit' && { unit })
- `packages/design-toolkit/src/components/progress-bar/index.tsx:unit prop JSDoc` -- unit is 'Necessary when format is unit' but nothing enforces it

### EM-442 · SaveIndicator's success state is not removed from the DOM. A one-shot...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-15
Evidence: `packages/design-toolkit/src/components/save-indicator/index.tsx:component JSDoc and idle early return`, `packages/design-toolkit/src/components/save-indicator/styles.module.css:lines 54-56` (2 refs)

SaveIndicator's success state is not removed from the DOM. A one-shot CSS animation (1.5s hold, 0.25s fade, forwards) leaves the element transparent but still in layout, and it is announced as aria-live polite. Trailing row content must be rendered before the indicator or it will sit past the invisible text. It returns null only when status is 'idle'. Consumers must reset status to idle themselves, and nothing in the component does this.

**Why it matters:** A new team will see layout gaps and stale invisible text after a save unless the app resets status. Reduced-motion users are not covered by the CSS animation. The JSDoc also says 'Failed' while the actual default error text is 'Error'.

**Evidence notes:**
- `packages/design-toolkit/src/components/save-indicator/index.tsx:component JSDoc and idle early return` -- faded element stays in the layout; render trailing row content BEFORE this component
- `packages/design-toolkit/src/components/save-indicator/styles.module.css:lines 54-56` -- animate-[fade_.25s_ease-out_1.5s_forwards]

### EM-449 · The generation-task-orchestration spec requires that a full pnpm run...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `openspec/specs/generation-task-orchestration/spec.md:Requirement: A build leaves a clean checkout clean`, `.github/workflows:all workflow files` (2 refs)

The generation-task-orchestration spec requires that a full pnpm run build leaves a clean checkout with no tracked-file changes and that generated files are byte-identical across machines, but no CI workflow asserts this (no git diff --exit-code or git status check was found in .github/workflows), so the guarantee relies on contributors noticing drift.

**Why it matters:** Stale or hand-edited generated NTDS, icons or token files can merge unnoticed; a team should add a post-build clean-tree check before relying on the spec.

**Evidence notes:**
- `openspec/specs/generation-task-orchestration/spec.md:Requirement: A build leaves a clean checkout clean` -- git status --porcelain prints nothing after cold build
- `.github/workflows:all workflow files` -- grep for diff --exit-code, git status and porcelain returned no matches

### EM-450 · NTDS masked spritesheets (masked.json, masked.png, masked.ts) are now...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-15
Evidence: `openspec/specs/generation-task-orchestration/spec.md:Requirement: Spritesheet generation is explicit`, `openspec/config.yaml:context, Build Tools` (2 refs)

NTDS masked spritesheets (masked.json, masked.png, masked.ts) are now excluded from pnpm run build and are only regenerated by the manual generate:masked script that needs the external spreet binary; nothing in the build verifies that the committed spritesheet matches the SVGs in packages/ntds/icons/masked, so a masked SVG added without running the script silently ships without a sprite.

**Why it matters:** Onboarding engineers need spreet installed (how it is installed is not documented in the spec) and must remember a step the build no longer performs.

**Evidence notes:**
- `openspec/specs/generation-task-orchestration/spec.md:Requirement: Spritesheet generation is explicit` -- Build without spreet exits 0 and leaves masked.* unchanged
- `openspec/config.yaml:context, Build Tools` -- NTDS masked spritesheets regenerated manually with generate:masked, which requires spreet

### EM-451 · The isolatedDeclarations changeset ships changed published .d.ts...

Confidence: INFERRED
Category: product-user
Severity: medium
First seen: 2026-12-15
Evidence: `.changeset/isolated-declarations-types.md:body list of changed types`, `.changeset/isolated-declarations-types.md:front matter` (2 refs)

The isolatedDeclarations changeset ships changed published .d.ts types as patch releases (for example DEFAULT_COORDINATE from number[] to [number, number], METERS_PER_UNIT values from literal numbers to number, geo EXHAUSTIVE_ERRORS from an any index signature to a Record), on the unstated assumption that consumers do not depend on the previous inferred shapes; tuple narrowing in particular can break assignments in consumer code.

**Why it matters:** AGENTS.md treats semver discipline as a first-class constraint; a team should decide whether type-level tightening counts as breaking before the next release.

**Evidence notes:**
- `.changeset/isolated-declarations-types.md:body list of changed types` -- Most emitted .d.ts types are unchanged. These changed: constants, hotkey-manager, geo, bus, icons/ntds/smeegl
- `.changeset/isolated-declarations-types.md:front matter` -- all 16 packages marked patch

### EM-455 · The documentation tree now includes an oxfmt-config page and...

Confidence: INFERRED
Category: product-user
Severity: low
First seen: 2026-12-15
Evidence: `apps/docs/content/docs/toolkits/design-toolkit/components/save-indicator.mdx:front matter`, `apps/docs/.index.json:entries for progress-bar and save-indicator` (2 refs)

The documentation tree now includes an oxfmt-config page and per-package docs rely on a source_sha/doc_sha front matter plus apps/docs/.index.json to stay current, but the sha fields are only updated by the accelint-api-docs skill; there is no check that a doc's source_sha matches the current source file, so docs for ProgressBar and SaveIndicator (added days before the last commit) can drift on any later change to the component.

**Why it matters:** Doc freshness depends on contributors running the skill; stale docs would not fail CI.

**Evidence notes:**
- `apps/docs/content/docs/toolkits/design-toolkit/components/save-indicator.mdx:front matter` -- source_sha, doc_sha and updated: 2026-12-10 recorded manually by the skill
- `apps/docs/.index.json:entries for progress-bar and save-indicator` -- maps component source to doc path and entities

### EM-458 · ntds generate depends on ^pre-build to get the smeegl binary built,...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/ntds/turbo.json:tasks.generate`, `packages/icons/turbo.json:tasks.generate.inputs` (2 refs)

ntds generate depends on ^pre-build to get the smeegl binary built, and ntds declares smeegl as a workspace devDependency. The Turbo generate inputs do not list the smeegl source, so changes to the generator code do not invalidate the generate cache for icons or ntds.

**Why it matters:** After editing tooling/smeegl or bumping svgr, a cache hit can skip regeneration and leave stale generated components until the cache is busted.

**Evidence notes:**
- `packages/ntds/turbo.json:tasks.generate` -- dependsOn ^pre-build; inputs only icons/core/** and biome and license files
- `packages/icons/turbo.json:tasks.generate.inputs` -- inputs omit any generator or svgr dependency version

### EM-461 · The icons README now states a hard count of 266 icons, matching the...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/icons/README.md:lines 3 and 137`, `packages/icons/package.json:exports` (2 refs)

The icons README now states a hard count of 266 icons, matching the 266 SVG files today, but the count is hand-maintained prose with no check. The new ADA, anchor, communication-site, general-station, military-installation, troops and truck SVGs were added this period, so the number will drift on the next addition.

**Why it matters:** Documentation drifts silently; the earlier 230+ claim was already wrong for the same reason.

**Evidence notes:**
- `packages/icons/README.md:lines 3 and 137` -- contains 266 optimized SVG icons
- `packages/icons/package.json:exports` -- seven new subpath exports added, auto-generated by tsdown

### EM-465 · The active map for keyboard shortcuts is a module-level singleton...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `packages/map-toolkit/src/maplibre/active-map-store.ts:lines 18-47`, `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 559 and 798` (2 refs)

The active map for keyboard shortcuts is a module-level singleton (last map the pointer entered). BaseMap gates hotkey activation on isActiveMap(id), so there is no per-document or per-provider scoping, and the value is never cleared when a map unmounts.

**Why it matters:** With multiple maps, shortcuts target only the last-hovered one; keyboard-only users who never hover a map get no map shortcuts. Tests or multi-root apps share this state.

**Evidence notes:**
- `packages/map-toolkit/src/maplibre/active-map-store.ts:lines 18-47` -- let activeMapId module variable; setActiveMap/isActiveMap with no reset
- `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 559 and 798` -- setActiveMap(id) on pointer; shouldActivate: () => isActiveMap(id)

### EM-467 · viewportStore is annotated as MapStore<MapViewportPayload,...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/map-toolkit/src/viewport/store.ts:lines 78-95` (1 ref)

viewportStore is annotated as MapStore<MapViewportPayload, ViewportActions> but is created with createMapStore<ViewportState, ViewportActions>, and its default state uses a placeholder id of empty string, NaN lat/lon/zoom and undefined bounds that consumers must treat as 'not yet received'. Nothing documents that ViewportState and MapViewportPayload are assumed structurally identical.

**Why it matters:** If the payload type gains fields that ViewportState lacks, the annotation hides the mismatch; selectors must guard NaN before first viewport event.

**Evidence notes:**
- `packages/map-toolkit/src/viewport/store.ts:lines 78-95` -- viewportStore: MapStore<MapViewportPayload, ViewportActions> = createMapStore<ViewportState, ViewportActions>({ defaultState: { id: '', latitude: NaN ... } })

### EM-468 · BaseMap spreads mapLibreOptions into react-map-gl via a type...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 846-851` (1 ref)

BaseMap spreads mapLibreOptions into react-map-gl via a type assertion (as MapProps), relying on runtime behavior that null minZoom/maxZoom/minPitch/maxPitch and non-tuple maxBounds still work, even though react-map-gl 8.1.3+ types forbid them.

**Why it matters:** A react-map-gl upgrade could change the null handling without any compile error, since the type check is bypassed.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/base-map/index.tsx:lines 846-851` -- comment: react-map-gl >=8.1.3 types narrower than MapLibre MapOptions; at runtime null falls back to default, so assert the type

### EM-469 · saved-viewports retrieve() now explicitly returns any (with a...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/map-toolkit/src/deckgl/saved-viewports/storage.ts:lines 112-113` (1 ref)

saved-viewports retrieve() now explicitly returns any (with a biome-ignore) to keep the public return type unchanged; stored localStorage JSON is not validated or typed on read, so consumers get unchecked data.

**Why it matters:** Corrupt or stale stored viewports flow straight into map view state; tightening the type is a public API change needing semver consideration.

**Evidence notes:**
- `packages/map-toolkit/src/deckgl/saved-viewports/storage.ts:lines 112-113` -- biome-ignore noExplicitAny: preserves the existing public return type (the stored JSON is untyped); retrieve(...): any

### EM-476 · Every converted package's tsconfig.dist.json (the shipped-source...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/stream/tsconfig.dist.json:compilerOptions.types`, `packages/logger/tsconfig.dist.json:line 20`, `packages/bus/tsconfig.dist.json:line 20` (3 refs)

Every converted package's tsconfig.dist.json (the shipped-source typecheck and declaration-emit config) sets compilerOptions.types to @testing-library/jest-dom. Test-only matcher globals are therefore visible when typechecking shipped code, so accidental use of test types in src would not be caught by the dist config. The setting looks copied from the old single tsconfig, and nothing states whether it is intended.

**Why it matters:** Declaration emit and shipped-source typecheck can leak or mask test-environment types; a team tightening the dist config should move this entry to tsconfig.dev.json and verify the build.

**Evidence notes:**
- `packages/stream/tsconfig.dist.json:compilerOptions.types` -- types: [@testing-library/jest-dom]
- `packages/logger/tsconfig.dist.json:line 20` -- same types entry
- `packages/bus/tsconfig.dist.json:line 20` -- same types entry

### EM-478 · The web-worker message handler destructures data before its null...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `packages/web-worker/src/worker/index.ts:handleMessage, lines 143-150` (1 ref)

The web-worker message handler destructures data before its null guard: const { id, ok, error } = data runs first, then if (!data) return. A null or undefined message would throw at the destructuring and the guard is dead code. The adjacent TODO says the edge case is unverified.

**Why it matters:** Worker clients rely on a guard that cannot fire; a malformed message from a shared worker port would throw inside the listener instead of being ignored.

**Evidence notes:**
- `packages/web-worker/src/worker/index.ts:handleMessage, lines 143-150` -- destructure of data precedes the TODO verify-edge-case guard !data

### EM-481 · Logger plugin tests call onBeforeDataOut with a cast empty object as...

Confidence: INFERRED
Category: architecture-technical
Severity: low
First seen: 2026-12-15
Evidence: `packages/logger/src/plugins/callsite.test.ts:runOnBeforeDataOut helper, top of file`, `packages/logger/src/plugins/environment.test.ts:runOnBeforeDataOut helper` (2 refs)

Logger plugin tests call onBeforeDataOut with a cast empty object as the ILogLayer argument and a default info log level, relying on the plugins ignoring both. A future plugin change that reads loglayer or logLevel would pass type checks through the cast but fail at runtime.

**Why it matters:** The helper is duplicated per file and unverified against the LogLayer contract; extending the plugins needs real stubs.

**Evidence notes:**
- `packages/logger/src/plugins/callsite.test.ts:runOnBeforeDataOut helper, top of file` -- passes {} as ILogLayer and LogLevel.info; comment says the hook ignores them
- `packages/logger/src/plugins/environment.test.ts:runOnBeforeDataOut helper` -- identical duplicated helper

### EM-489 · Build ordering now relies on a new turbo generate task: build...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Evidence: `turbo.json:generate task and build dependsOn, lines 13-16`, `packages/ntds/package.json:scripts.generate, line 113`, `packages/icons/package.json:scripts.generate, line 326` (3 refs)

Build ordering now relies on a new turbo generate task: build dependsOn generate, index, ^index and ^build, but the generate task itself is an empty definition with no outputs or inputs, so turbo caches it only on the package hash. Only design-foundation, icons and ntds define a generate script. Those scripts run license and format or check as side effects and write tracked files.

**Why it matters:** Generated icon and token sources (smeegl output, token and variant files) are rebuilt on every uncached build with no declared outputs, so a cache hit will not restore them and a dirty working tree after build is expected, not a bug. A new team needs to know generated files can change during build.

**Evidence notes:**
- `turbo.json:generate task and build dependsOn, lines 13-16` -- generate: {} then build dependsOn generate
- `packages/ntds/package.json:scripts.generate, line 113` -- generate:core then license then check --linter-enabled=false
- `packages/icons/package.json:scripts.generate, line 326` -- generate:icons then license then check

### EM-490 · The pre-commit hook was rewritten from pnpm run check plus...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-15
Evidence: `lefthook.yml:pre-commit group index-license-check, index job`, `lefthook.yml:top of file and pre-commit skip` (2 refs)

The pre-commit hook was rewritten from pnpm run check plus format:deps to parallel jobs. The index job runs turbo index only for packages changed since HEAD and does not set stage_fixed, so regenerated src/index.ts barrels are not re-staged and can be left unstaged after commit. The hook relies on the lefthook doublestar glob matcher, and skips on merge and rebase.

**Why it matters:** A commit can land with a stale barrel while the fresh one sits unstaged, and CI would then fail. Hooks are also skipped during rebase, so rebased commits are never license-checked or formatted locally.

**Evidence notes:**
- `lefthook.yml:pre-commit group index-license-check, index job` -- pnpm turbo run index --filter=[HEAD] with no stage_fixed (license and check jobs do set it)
- `lefthook.yml:top of file and pre-commit skip` -- glob_matcher: doublestar; skip merge and rebase

## Risks (Unknown Unknown)

### EM-423 · Coordinates in a tactical-map toolkit can be silently wrong because...

Confidence: CONFIRMED
Category: product-user
Severity: high
First seen: 2026-12-03
Status: resolved
Sources considered: packages/geo, packages/converters, packages/formatters, packages/design-toolkit/src/components/coordinate-field, packages/map-toolkit/src/deckgl/grid-layers, packages/map-toolkit/src/viewport, patches, openspec/specs/coordinate-formatting, openspec/specs/bearing-range-measurement, ARCHITECTURE.md

Coordinates in a tactical-map toolkit can be silently wrong because datum, axis order, hemisphere parsing, longitude wrapping and tile argument order are handled inconsistently across packages, with no cross-package verification.

**Why it matters:** Superseded on 2026-12-20: split into six sub-risks, EM-495 (parser defects), EM-496 (geodesy patch gap), EM-497 (axis-order typing), EM-498 (tile size), EM-499 (zxyToBbox argument-order docs) and EM-500 (datum and longitude policy). Decisions are in documentation/adrs/002-em-423-coordinate-triage-decisions.md. Original impact: A downstream tactical application can display or compute a wrong position or range with no error raised, and the discrepancy would not reproduce in this repo's own patched tests.

**Reasoning:**
In geo, a hemisphere letter on only one half of a coordinate string flips the sign silently, DDM degrees-only input returns NaN while reporting valid, and 90 degrees 30 minutes passes validation; bearing, distance and midpoint use a 6371 km sphere while UTM and MGRS use WGS84 and no API accepts a datum; out-of-range longitude is treated differently by validation, the UTM/MGRS parts and the geodesy functions. The geodesy patch that makes the 84N and 80S grid edges valid is workspace-only, so tests and Storybook (patched) behave differently from consumer installs (unpatched). CoordinateField in design-toolkit assumes latitude-first order and an implicit WGS84 datum with no setting; converters' zxyToBbox is documented as [z,x,y] but implemented as [x,y,z], so its README example returns a degenerate bbox; and one extractor inferred (not measured) that map-toolkit's viewport sizing and grid code use different tile-size constants (256 versus 512). The word bearing also means a hemisphere letter in geo and a compass direction elsewhere. Each choice is reasonable locally and each package's tests can pass; the exposure appears only when a coordinate crosses package boundaries, and the toolkit serves command and control users, where a plausible but wrong position is worse than an error. Resolution note (2026-12-20, PROJECT-001): the umbrella claim was confirmed by running code for most sub-claims and is now tracked per mechanism in EM-495 to EM-500, each with its own closing evidence. The claim of no cross-package verification is partly refuted and is recorded as a Fact in EM-501: map-toolkit tests run the real geo with order-sensitive absolute assertions, but nothing connects CoordinateField output to map-toolkit input.

### EM-424 · The green signals a new team will rely on (build, CI, tests) can pass...

Confidence: INFERRED
Category: team-process
Severity: high
First seen: 2026-12-03
Sources considered: AGENTS.md, .github/workflows/ci.yml, .github/workflows/release.yml, .github/workflows/memlab.yml, turbo.json, packages/design-toolkit/package.json, tooling/smeegl, packages/ntds, apps/next, catalog-info.yaml, documentation/workflows.md

The green signals a new team will rely on (build, CI, tests) can pass while types, generated assets and integration behavior are wrong, because the gates that would catch those failures are missing, unwired or swallow errors.

**Why it matters:** A new team that treats a green CI run as proof of correctness can merge and publish type errors, stale generated assets and broken integration behavior without any automated warning.

**Reasoning:**
Observations from separate extractions: no workflow or turbo task runs tsc on any package, while the build uses tsdown (which strips types and exits 0) and design-toolkit's own typecheck script is false-clean on its solution-style tsconfig. No CI step verifies that committed generated artifacts (barrels, design-foundation token CSS, catalog-info.yaml, the NTDS masked spritesheet) are current, and smeegl exits 0 when spreet is missing, so the spritesheet build stays green while shipping stale output. The Playwright integration suite in apps/next is not run by any workflow, the MemLab test builder passes when its own analysis errors, visual baselines are compared with zero tolerated mismatched pixels on a floating runner image with a Chromium build that moves with the Playwright version, and coverage thresholds described in workflows.md are not configured. Version Packages PRs opened with GITHUB_TOKEN appear from code reading to get no CI run, which is hard to square with the required checks reported in the interview. Each gap looks minor alone, but read together they mean much of the verification gate in AGENTS.md exists only as local discipline: the builder interview says branch protection enforces required checks on main, but a required check can only catch what its workflow runs.

### EM-425 · Accessibility is declared a first-class constraint and documented as...

Confidence: INFERRED
Category: product-user
Severity: high
First seen: 2026-12-03
Sources considered: AGENTS.md, packages/design-toolkit/src/components, openspec/specs/stepper-accessibility, packages/design-toolkit/ARCHITECTURE.md, ARCHITECTURE.md, .github/workflows

Accessibility is declared a first-class constraint and documented as implemented, but several complex design-toolkit components lack the documented behavior and nothing in CI would detect it.

**Why it matters:** Consumer applications inherit both the gaps and the documentation's accessibility claims, so an accessibility or compliance review of a downstream app could fail on components the docs describe as compliant.

**Reasoning:**
AGENTS.md lists accessibility among the first-class constraints, and component docs claim WCAG 2.1 AA, keyboard navigation, focus management and screen-reader support. Independent extractions found the code does not match: SelectField and ComboBoxField at size small drop the visible label without setting aria-label (unlike sibling fields); the Stepper accessibility spec is largely unimplemented; Drawer documents focus management but has none; CoordinateField claims announced errors with no live region; Table selection controls and keyboard claims fall short; a collapsed Sidenav loses text labels for assistive technology; QueryBuilder icon-only buttons likely lack accessible names; Kanban registers only a pointer sensor despite documented keyboard support. A search of the root, design-toolkit and apps/next manifests, the design-toolkit Storybook config and the workflows found no automated accessibility tooling, and the extractors' accessibility findings come from code reading only, so the true gap could be larger or smaller. The spread across eight component areas, more than any single finding, suggests docs and specs were written ahead of implementation.

### EM-426 · Documentation, specs and agent-steering files have drifted from the...

Confidence: INFERRED
Category: team-process
Severity: high
First seen: 2026-12-03
Sources considered: openspec/config.yaml, AGENTS.md, .agents/components.md, apps/docs/.index.json, scripts/validate-docs-index.js, documentation/adrs/001-documentation-tool.md, packages/design-toolkit, openspec/changes, ARCHITECTURE.md

Documentation, specs and agent-steering files have drifted from the code at scale, so the repo's own source-of-truth hierarchy cannot be trusted by people or by the AI agents it instructs.

**Why it matters:** New engineers and AI agents following the repo's documented guidance will act on wrong versions, wrong procedures and features that do not exist.

**Reasoning:**
More than a quarter of the extracted entries are flagged CONFLICTING (a doc, spec or comment contradicting code), spread across all 19 subagent extraction sources rather than clustered in one package. Operationally important examples: openspec/config.yaml, which is injected into every AI-generated artifact, states pnpm 10.25 while package.json pins 12.21.0; .agents/components.md tells assistants to hand-edit generated barrel files that AGENTS.md says never to edit; three of the four in-flight OpenSpec changes already shipped but were never archived, and the fourth has ticked tasks for files that do not exist; apps/docs/.index.json, which AGENTS.md says to consult before adding docs, has 37 of 140 entries pointing at missing files and its validator is wired to nothing; the Getting Started guide pins react-aria-components ~1.12.1 against a peer range of ~1.17.0; ADR 001 records a different documentation stack than the one built; and many component and package docs claim accessibility, keyboard or reconnect behavior the code does not implement. Because AGENTS.md makes these files the first thing agents and new engineers read, each stale claim is also an instruction. No file says the docs are unreliable; the pattern is visible only across all sources.

### EM-427 · The public API surface of the published packages is generated from...

Confidence: INFERRED
Category: product-user
Severity: high
First seen: 2026-12-03
Sources considered: packages/core/package.json, packages/icons/package.json, scripts/build-index.ts, packages/temporal, packages/geo/package.json, packages/map-toolkit/package.json, patches, .github/workflows/ci.yml

The public API surface of the published packages is generated from file layout rather than designed, so accidental breaking changes and unintended exports are likely and would be found by consumers rather than by the repo's checks.

**Why it matters:** Consumers can be broken or locked into accidental APIs by a routine refactor or file rename, and the maintainers learn about it from bug reports.

**Reasoning:**
tsdown exports:true turns every non-excluded source file into a public subpath export (packages/core has 53 exports at version 0.6.0; packages/icons has 261, where a rename is a semver-major event). The // __private-exports opt-out in the barrel generator works only on line 1, so at least five files that place it after the license header leak internals into public barrels (for example helpers in temporal and geo). Behavior also differs between the monorepo and consumer installs: the geodesy patch ships nowhere, geo's extensionless geodesy imports fail under native Node ESM, map-toolkit's sideEffects omits some dist fiber files, icons declares no sideEffects despite being marketed as tree-shakeable, and published packages declare engines pnpm >=10 while the root requires >=12. With no CI type check and no CI step that diffs the exported surface between versions, nothing automated reviews what a pull request adds to or removes from the public API.

### EM-428 · Failure paths at every I/O boundary the toolkit wraps (basemap fetch,...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-03
Sources considered: packages/map-toolkit, packages/stream, packages/web-worker, packages/bus, packages/logger, packages/design-toolkit/src/components/kanban, packages/design-toolkit/src/components/audio, tooling/smeegl, ARCHITECTURE.md

Failure paths at every I/O boundary the toolkit wraps (basemap fetch, SSE and WebSocket streams, BroadcastChannel, Web Workers, map-mode requests) are absent or swallow errors, and the toolkit ships no telemetry, so a consumer's first signal of failure is likely to be a production incident.

**Why it matters:** Network, GPU or worker failures in a consumer app produce hangs or blank maps with no logged cause, which a new team will have to diagnose without instrumentation.

**Reasoning:**
map-toolkit's default basemap is a CARTO-hosted style fetched at runtime with no fallback and no handling of style, network or WebGL2 failure; a map-mode authorization request can remain pending forever; stream drops server error-frame payloads, leaves its status sticky at error, and implements reconnect backoff only for WebSocket although ARCHITECTURE.md says both; web-worker run() promises never settle on an unknown action, a non-tuple return or after destroy, and SharedWorker replies go to the last-connected port; bus assumes BroadcastChannel exists; Kanban's provider and moveCard fail silently; Audio and Video carry a FIXME noting their error value is always null; map-toolkit's logger is fixed at error level and not exported, so consumers cannot raise verbosity. ARCHITECTURE.md states no telemetry SDK exists in any package. Individually these look like edge cases in separate packages; together they show the toolkit has no consistent failure contract, and the build-tooling equivalents (smeegl exiting 0, MemLab passing on analysis error) follow the same pattern.

### EM-429 · Upgrades are the most likely source of regressions because the...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: high
First seen: 2026-12-03
Sources considered: packages/map-toolkit/src/deckgl/shapes, packages/map-toolkit/src/deckgl/base-map, packages/map-toolkit/src/deckgl/extensions, packages/map-toolkit/package.json, packages/design-toolkit/src/components/notice, packages/design-toolkit/src/components/media-controls, packages/design-toolkit/package.json

Upgrades are the most likely source of regressions because the toolkit leans on private or unstable APIs of deck.gl, MapLibre, react-aria and media-chrome, while its tests mock or bypass those same seams.

**Why it matters:** A routine deck.gl, MapLibre, react-aria or media-chrome bump can break shape editing, the basemap or media controls without a failing test.

**Reasoning:**
Shape editing reads private fields and methods of the editable-layers ScaleMode; BaseMap reaches into deckglInstance._deck behind several @ts-expect-error comments and carries a workaround for @deck.gl/mapbox 9.1.14; CoffinCornerExtension decides support with instanceof against layer classes imported from its own deck.gl copy; Notice is built on react-aria UNSTABLE_Toast components; Audio and Video depend on media-chrome store internals, and nine of ten media-controls test files mock that store. The map-toolkit optionalDependencies are pinned and auto-installed, which can nest a second deck.gl copy and, together with the instanceof check above, could break layer detection; this also contradicts the README's claim that consumers choose what to install. No single package says its upgrades are fragile; the pattern across map-toolkit and design-toolkit does, and the mocked tests would not warn.

### EM-430 · Several test suites cannot fail for the defects they target (oracles...

Confidence: INFERRED
Category: team-process
Severity: high
First seen: 2026-12-03
Sources considered: packages/predicates, tooling/vitest-config, packages/bus, packages/design-toolkit/src/components/media-controls, tooling/smeegl, packages/geo, packages/map-toolkit, AGENTS.md

Several test suites cannot fail for the defects they target (oracles that repeat the implementation, mocks that hide real behavior), so a passing suite overstates assurance exactly where the code is wrong.

**Why it matters:** Treating a passing test run as evidence of correctness will hide real bugs, including at least one in a published predicate.

**Reasoning:**
In predicates, isBetween and isNotBetween call sort() with no comparator, so bounds such as 2 and 10 sort as strings and the range matches nothing, yet the test oracle repeats the same sort() and passes; the does-* property tests bind their generators in the wrong order, so the true branch is reached by only two manual examples; isNumeric and isFiniteNumeric are typed as number guards but accept numeric strings. The shared BroadcastChannel test mock cannot deliver across contexts and drops onmessage handlers assigned after construction, which is how bus assigns them, so bus tests pass without exercising real delivery. Nine of ten media-controls test files mock the media store. smeegl has one test file against about sixteen modules. The geo and measurement specs state a 16.67 ms budget with no benchmark file in either package. Together these mean the build, test and lint gate in AGENTS.md can pass over known defects, and the property-based and benchmark tooling the repo advertises gives less protection than its presence suggests.

### EM-431 · Source artwork, standards and build binaries for the icon and NTDS...

Confidence: INFERRED
Category: vendor-external-dependency
Severity: medium
First seen: 2026-12-03
Sources considered: packages/icons, packages/ntds, tooling/smeegl, openspec/specs/land-defense-icons, catalog-info.yaml, tooling/constellation-tracker, ARCHITECTURE.md

Source artwork, standards and build binaries for the icon and NTDS assets live outside the repo or are unpinned, so assets cannot be regenerated, re-verified or substantiated from the repository alone.

**Why it matters:** Updating or auditing the tactical symbology requires access to design files and a binary the repo neither contains nor pins, and the compliance claim cannot be demonstrated from the repo.

**Reasoning:**
The icons package tracks the CORE design-system Figma, and the land-defense spec requires byte-for-byte copies of an external review artifact that is not committed. The NTDS-compliant claim cites no standard, version, author or license. The NTDS spritesheet requires the Rust spreet binary on PATH, which no CI step installs and nothing pins, and smeegl exits 0 when it is missing, so the committed masked spritesheet ships unchanged and silently stale. The sprite ID documentation is wrong (IDs derive from a CRC of the file path, not the content). The catalog-info.yaml that ARCHITECTURE.md says the tracker regenerates is hand-written, and two packages carry stale versions in it. Each fact sits in a different package or document; combined, they show the symbology pipeline may be reproducible only where the original author's toolchain and design artifacts are available, resting on provenance claims nobody can check.

### EM-432 · The agent-driven workflow that AGENTS.md makes mandatory depends on...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-03
Sources considered: AGENTS.md, skills-lock.json, openspec/config.yaml, openspec/specs/INDEX.md, openspec/changes, .github/CODEOWNERS, .github/workflows/copilot-setup-steps.yml

The agent-driven workflow that AGENTS.md makes mandatory depends on tooling outside the repo (a globally installed OpenSpec CLI, externally sourced skills) and on spec records that no longer reflect shipped state, with no named process owner.

**Why it matters:** The prescribed planning and archiving path depends on unpinned external tooling and externally sourced skills, and the records it produces are unreliable.

**Reasoning:**
AGENTS.md requires accelint-qrspi-propose, apply and archive for non-trivial changes; those skills are sourced from gohypergiant/agent-skills per skills-lock.json, and the OpenSpec CLI that runs them is not a dependency in the root manifests, and the copilot-setup-steps workflow installs it globally with no version pin. Three of the four non-archived OpenSpec changes already shipped without being archived, one has tasks ticked for files that do not exist, and CODEOWNERS is a single catch-all, so no owner is recorded for the process. A new team without access to the external skills or the CLI cannot follow the mandated process, and a team that does follow it will read specs that misstate what shipped.

### EM-471 · Consumers can receive changed published type declarations in patch...

Confidence: INFERRED
Category: product-user
Severity: high
First seen: 2026-12-15
Sources considered: .changeset/isolated-declarations-types.md, packages/geo/tsconfig.dist.json, packages/map-toolkit/tsconfig.dist.json, packages/core/tsconfig.dist.json, tooling/typescript-config/tsc/no-dom/library-isolated.json, packages/icons/package.json, packages/ntds/package.json

Consumers can receive changed published type declarations in patch releases with no automated check that the change is compatible, because the isolatedDeclarations migration reshaped .d.ts output across most packages at once while the guards around it are thin.

**Why it matters:** A downstream application can fail to compile, or silently change inferred types, after a routine patch upgrade, and the owning team would learn of it from a consumer report.

**Reasoning:**
The isolatedDeclarations changeset ships changed .d.ts types (for example DEFAULT_COORDINATE from number[] to a tuple) as patch releases. The same migration forced explicit types on every export in geo, map-toolkit and the core libraries, and the dist tsconfig that now generates the declarations is separate from the dev tsconfig that checks tests. icons and ntds have no tests at all, and no step compares the emitted .d.ts before and after a change. Each fact is individually reasonable; together they mean a narrowed or widened public type can reach npm as a patch with nothing in CI that would notice.

### EM-472 · Generated sources can go stale and still ship: generation was moved...

Confidence: INFERRED
Category: architecture-technical
Severity: high
First seen: 2026-12-15
Sources considered: turbo.json, openspec/specs/generation-task-orchestration/spec.md, packages/ntds/package.json, packages/icons/package.json, packages/icons/README.md, .github/workflows/ci.yml

Generated sources can go stale and still ship: generation was moved out of build into a Turbo generate task whose inputs, outputs and clean-tree guarantee are not verified anywhere, and part of it is now manual.

**Why it matters:** A release can contain icons, atlases or barrels that do not match their sources, and the failure would appear in consumer apps, not in this repo.

**Reasoning:**
icons and ntds build is now only tsdown, with regeneration in a cached Turbo generate task that tooling-ci found has an empty definition with no declared outputs. The generation-task-orchestration spec requires a clean tree after build, but docs-openspec found no CI check for it. ntds masked spritesheets are manual and need the external spreet binary, and the ntds generate inputs do not list the smeegl binary it depends on. The icons README states a hand-maintained count of 266 icons. Cache keys that miss an input, a manual step with no reminder and a spec nothing enforces all point the same way, and only the combination shows that stale or uncommitted generated output can reach a release.

### EM-473 · Several runtime paths turn failures into plausible values or...

Confidence: INFERRED
Category: architecture-technical
Severity: medium
First seen: 2026-12-15
Sources considered: packages/stream/src, packages/map-toolkit/src, packages/web-worker/src, packages/logger/src

Several runtime paths turn failures into plausible values or console-only noise instead of surfacing them, so bad data can reach a tactical display without an error.

**Why it matters:** Downstream applications can show stale, empty or wrong data with no error, and the problem is hard to reproduce because nothing was logged where an operator would look.

**Reasoning:**
stream drops a frame on a decode throw and logs only to the console. getViewportBounds now returns empty 0,0,0,0 bounds on failure instead of undefined. saved-viewports retrieve() returns any from unvalidated localStorage JSON. The web-worker handler destructures message data before its null guard. The logger callsite plugin writes the literal string null when location data is missing. None of these is called out as a risk in its own source, but they share one habit: failure is absorbed locally and the caller never learns. In a toolkit used for position and status display, that habit matters more than any single case.

### EM-474 · Documented quality gates are stricter than the enforced ones, so a...

Confidence: INFERRED
Category: team-process
Severity: medium
First seen: 2026-12-15
Sources considered: CONTRIBUTING.md, lefthook.yml, apps/next, packages/design-toolkit/package.json, scripts/audit-docblocks.mjs

Documented quality gates are stricter than the enforced ones, so a new team will believe checks exist that do not block anything.

**Why it matters:** Regressions in memory use, accessibility or docs can merge unnoticed because everyone assumes the stated gate ran.

**Reasoning:**
CONTRIBUTING.md requires visual and MemLab tests for every design-toolkit component, but only 13 of 61 components have a MemLab test and the new ProgressBar and SaveIndicator have no apps/next feature folder. The committed MemLab baseline records avatar as failed (326,280 retained bytes against a 196,000 threshold) and the repo carries on. The pre-push docblock audit ends in || true and cannot block. The pre-commit index job does not stage its fixes. Documentation freshness has no check. Read separately each gap is minor; together they show the written rules are aspirational, and a new team will calibrate its own discipline on the rules as written.

### EM-495 · The geo string parsers can report valid: true for a wrong or...

Confidence: CONFIRMED
Category: product-user
Severity: high
First seen: 2026-12-20
Sources considered: packages/geo/src/coordinates/latlon/internal/pipes/fix-bearings.ts, packages/geo/src/coordinates/latlon/degrees-decimal-minutes/parser.ts, packages/geo/src/coordinates/coordinate.ts, EM-130, EM-131

The geo string parsers can report valid: true for a wrong or non-numeric position: a hemisphere letter on only one half of a typed coordinate flips the sign, degrees-decimal-minutes input with degrees only becomes NaN, and minutes beyond the degree limit (90 degrees 30 minutes) are accepted.

**Why it matters:** A user-typed coordinate can show a plausible but wrong position, or NaN, with no error, and downstream map layers and formatters consume it as valid.

**Reasoning:**
Split from EM-423 on 2026-12-20 (sub-risk 1 of 6). Reproduced on 2026-12-20: dd '-45 / 122 W' gives valid true with LAT +45; ddm '45 N / 122 W' gives valid true and dd() 'NaN N / NaN E'; dms '90 30 0 N / 122 15 0 W' gives LAT 90.5 and ddm '90 59.999999999 N / 122 15 W' gives 91. Line-level evidence is in EM-130 (string path never re-validates) and EM-131 (one-sided hemisphere letter); this entry does not repeat it. Owner decisions in documentation/adrs/002-em-423-coordinate-triage-decisions.md: Q2 reject one-sided letters, Q4 ship as a patch release. Closes when: failing-first tests for the three inputs pass; valid true implies finite, in-range raw LAT and LON on string, tuple and object paths; and the parser benchmark is inside the agreed limit (PROJECT-002). Evidence: documentation/adrs/002-em-423-coordinate-triage-evidence.md section 4.

### EM-496 · The geodesy patch that makes the 84N and 80S grid edges and the MGRS...

Confidence: CONFIRMED
Category: product-user
Severity: high
First seen: 2026-12-20
Sources considered: patches/geodesy@2.4.0.patch, pnpm-workspace.yaml, packages/geo/src/index.test.ts, packages/geo/src/coordinates/mgrs/parts.ts, packages/map-toolkit/src/cursor-coordinates/format-coordinate.test.ts, EM-016, EM-128, EM-129, EM-134

The geodesy patch that makes the 84N and 80S grid edges and the MGRS latitude band letter correct applies only inside this workspace, so consumers who install stock geodesy get ok:false at the edges and a wrong band letter at exact 8 degree boundaries while this repo's patched tests stay green.

**Why it matters:** A command-and-control app can show a placeholder where a grid reference exists, or a grid zone designator one band off, and nothing in this repo's test run can reveal it.

**Reasoning:**
Split from EM-423 on 2026-12-20 (sub-risk 2 of 6). Measured on 2026-12-20 at commit 6e4d5dad with stock geodesy 2.4.0 in a throwaway worktree: geo suite 1201 passed and 7 failed of 1208 (patched: 1208 of 1208). All 7 are edge tests (geodesy re-checks UTM northing inside toMgrs). Stock fails up to about 3.6 km inside 84N and 1.5 km inside 80S. No test covers the band-letter hunk: stock gives 01C at (-72, -179) where the patch and @ngageoint/mgrs-js give D. 49 of 228 samples at exact multiples of 8 degrees differed from mgrs-js and none at 1e-6 degrees either side. The wrong strings resolve within 1 m, so it is a label error. Parsing six edge grid strings was valid in the patched run and invalid in the stock run. Patch, key and bounds detail is in EM-016, EM-128, EM-129 and EM-134. Owner decisions in documentation/adrs/002-em-423-coordinate-triage-decisions.md: Q5 geo owns the behavior and the workspace patch setting is removed after, Q6 no tarball smoke test. Closes when: geo's suite passes against stock geodesy with patchedDependencies removed from pnpm-workspace.yaml, toMgrsParts([-72, -179]) renders 01D, and 84N and 80S return ok true (PROJECT-003). A green workspace test run does not close this, because the workspace is patched and consumer installs are not. Evidence: documentation/adrs/002-em-423-coordinate-triage-evidence.md sections 1 and 3.

### EM-497 · Geo mixes axis order (distance, bearing, midpoint and...

Confidence: CONFIRMED
Category: product-user
Severity: medium
First seen: 2026-12-20
Sources considered: packages/geo/src/geodesy/distance.ts, packages/geo/src/coordinates/utm/parts.ts, packages/design-toolkit/src/hooks/coordinate-field/use-coordinate-field-state.ts, packages/map-toolkit/src/cursor-coordinates/format-coordinate.ts, EM-289

Geo mixes axis order (distance, bearing, midpoint and greatCirclePoints take [lon, lat]; toUtmParts and toMgrsParts take [lat, lon]) behind identical unbranded tuple types, so a swapped call compiles and returns a plausible wrong answer.

**Why it matters:** A caller that passes the wrong order gets a believable but wrong distance, bearing or grid reference with no error, and the compiler and the current tests cannot see it.

**Reasoning:**
Split from EM-423 on 2026-12-20 (sub-risk 3 of 6). Reproduced on 2026-12-20: London to Paris is 343,556 m (bearing 148.1) as [lon, lat] and 403,584 m (bearing 313.1) as [lat, lon]; New York passed as [lon, lat] to toUtmParts returns ok true in zone 37 S. CoordinateField emits an unambiguous {lat, lon} object (see EM-289 for its emit timing) and map-toolkit takes [lon, lat], and nothing tests that seam. In-repo callers pass the right order and are pinned by order-sensitive tests. Severity is medium because no swapped call is known. Owner decision in documentation/adrs/002-em-423-coordinate-triage-decisions.md: Q7 no known external consumer calls both families, so object overloads and branded tuples stay deferred; reopen if one does, or if a second in-repo package needs the same adapter. The cross-package verification claim is partly refuted; see EM-501. Closes when: seam tests with duplicated golden values pass in geo, map-toolkit and design-toolkit (PROJECT-006) and the deferral trigger is recorded (done in the decision record).

### EM-498 · The map-toolkit viewport-size readout converts pixels to ground...

Confidence: CONFIRMED
Category: product-user
Severity: high
First seen: 2026-12-20
Sources considered: packages/map-toolkit/src/viewport/utils.ts, packages/map-toolkit/src/deckgl/grid-layers/shared/viewport-utils.ts, packages/map-toolkit/src/deckgl/base-map/index.tsx, packages/map-toolkit/src/viewport/utils.test.ts, EM-263

The map-toolkit viewport-size readout converts pixels to ground distance on a 256 pixel tile basis while deck.gl, MapLibre and math.gl use 512, so the displayed width and height are about twice the real ground size.

**Why it matters:** An operator reading the scale or extent of the map gets a number about 2x too large, with no error, and every current test passes because they only match number formats.

**Reasoning:**
Split from EM-423 on 2026-12-20 (sub-risk 4 of 6). Measured on 2026-12-20 against a real deck.gl 9.2.11 WebMercatorViewport: 800x600 px at zoom 5 centered on latitude 37 (real latitudes 31.56 to 42.08) is 844 x 631 NM on the ground (Vincenty) and the readout shows 1,692 x 1,269 NM, a ratio of 2.006 x 2.013. Four other zoom and latitude combinations gave 1.99 to 2.13. A 512 basis matches within 0.6% at zoom 5 and above. The app feeds deck view-state zoom, which @deck.gl/mapbox copies from map.getZoom() with no offset, and MapLibre 5.24.1 uses a 512 tile. The documented 612 x 459 NM matches neither basis. The grid layers already use 512 (see EM-263 for the line evidence). Verdict: go for PROJECT-005 with the 512 basis. Closes when: the readout matches a real WebMercatorViewport within the tolerance in PROJECT-005, one tile-size constant serves viewport/utils.ts and grid-layers/shared/viewport-utils.ts, and an absolute-value test passes. Evidence: documentation/adrs/002-em-423-coordinate-triage-evidence.md section 2.

### EM-499 · The converters zxyToBbox function reads its tile argument as [x, y,...

Confidence: CONFIRMED
Category: architecture-technical
Severity: medium
First seen: 2026-12-20
Sources considered: packages/converters/src/zxy-to-bbox/index.ts, packages/converters/README.md, apps/docs/content/docs/packages/converters/zxy-to-bbox.mdx, EM-207

The converters zxyToBbox function reads its tile argument as [x, y, z] but its type comment, README and docs-site page tell callers to pass [z, x, y], so following the documentation returns a degenerate bounding box.

**Why it matters:** A future caller wired to the documented order gets a wrong box, and the existing tests stay green because they pass [x, y, z].

**Reasoning:**
Split from EM-423 on 2026-12-20 (sub-risk 5 of 6). Reproduced on 2026-12-20: zxyToBbox([8, 71, 96]), the README and docs-site example, returns [-180, 85.05, -180, 85.05], while zxyToBbox([71, 96, 8]) returns the real tile box. The JSDoc was already fixed on 2026-12-10 (commit 09a487ec); the ZxyTuple comment at index.ts:17, converters README lines 101 and 108 and the docs-site zxy-to-bbox page still say [z, x, y]. No in-repo caller exists. Do not reorder the tuple, because that would silently break existing callers. Line-level evidence is in EM-207. Closes when: README, docs page, type comment and JSDoc all say [x, y, z] and a test asserts a known tile bounding box (PROJECT-004).

### EM-500 · Geo has no stated datum or longitude policy: distance, bearing and...

Confidence: CONFIRMED
Category: architecture-technical
Severity: high
First seen: 2026-12-20
Sources considered: packages/geo/src/geodesy/distance.ts, packages/geo/README.md, packages/geo/ARCHITECTURE.md, packages/geo/src/coordinates/utm/parts.ts, EM-138, EM-149

Geo has no stated datum or longitude policy: distance, bearing and midpoint use a 6371 km sphere while UTM and MGRS use WGS84, and out-of-range latitude and longitude are reflected, wrapped, rejected or passed through depending on the function.

**Why it matters:** Range and bearing for tactical use can be off by up to about 0.56% with nothing in the docs saying so, and callers cannot tell which function wraps, reflects or rejects bad input.

**Reasoning:**
Split from EM-423 on 2026-12-20 (sub-risk 6 of 6). Measured on 2026-12-20 against geodesy Vincenty: New York to Tokyo is 23,991 m (0.221%) shorter on the sphere, London to Paris 367 m shorter, equator to pole 5,578 m longer, and the worst of a 239-leg sweep is 0.561% and 0.192 degrees. distance([0,91],[0,89]) is 0 because latitude 91 is reflected to 89; longitude 181 wraps to -179. Existing entries cover the detail: EM-138 (sphere versus WGS84, no datum) and EM-149 (longitude handling by layer). Owner decisions in documentation/adrs/002-em-423-coordinate-triage-decisions.md: Q1 the spherical error is not acceptable, so a new ticket is needed for an ellipsoidal option (not yet filed); Q3 leave latitude reflection and document it. Closes when: geo's README and ARCHITECTURE.md state the model, the measured error and a per-function table of axis order and longitude and latitude behavior (PROJECT-007), and the ellipsoidal-option ticket exists and is scheduled or the owner revises Q1. Evidence: documentation/adrs/002-em-423-coordinate-triage-evidence.md section 4.

## Epistemic Backlog

- [ ] A new team that treats a green CI run as proof of correctness can merge and publish type errors, stale generated assets and broken integration behavior without any automated warning. — resolves EM-424 (high)
- [ ] Consumer applications inherit both the gaps and the documentation's accessibility claims, so an accessibility or compliance review of a downstream app could fail on components the docs describe as compliant. — resolves EM-425 (high)
- [ ] New engineers and AI agents following the repo's documented guidance will act on wrong versions, wrong procedures and features that do not exist. — resolves EM-426 (high)
- [ ] Consumers can be broken or locked into accidental APIs by a routine refactor or file rename, and the maintainers learn about it from bug reports. — resolves EM-427 (high)
- [ ] Network, GPU or worker failures in a consumer app produce hangs or blank maps with no logged cause, which a new team will have to diagnose without instrumentation. — resolves EM-428 (high)
