# Stable Release Workflow

## Overview

Stable releases publish `@accelint/*` packages to npm under the `@latest` dist-tag. They run from `main` through `release.yml` and the Changesets CLI (v3). This guide records how the path is configured today. It does not rank risk or propose changes.

Facts that can change carry an "Observed" date and a command to check them again. Statements marked **maintainer-stated** come from the maintainers (2026-12-15) and cannot be checked from the repository.

For the other release paths, see [BETA_RELEASE.md](./BETA_RELEASE.md) and [EXPERIMENTAL_RELEASE.md](./EXPERIMENTAL_RELEASE.md). For where the sites are hosted, see [DEPLOYMENT.md](./DEPLOYMENT.md).

**Quality Bar:** Reviewed pull request merged to `main`
**Version Format:** `X.Y.Z`
**npm Dist-Tag:** `@latest`
**Workflow:** `.github/workflows/release.yml`

## Release Owners

The code owners own the release process (**maintainer-stated**). The owners are listed in [`.github/CODEOWNERS`](../.github/CODEOWNERS). Read the file for the current list.

## Path From Changeset to npm

1. A contributor adds a changeset (`pnpm changeset`) in a pull request.
2. The pull request is reviewed and merged to `main`.
3. The merge triggers `release.yml` (`on: push` to `main`).
4. `changesets/action@v2` checks for pending changesets:
   - **Changesets present:** the action runs `version-script` (`pnpm run changeset:version`), pushes the branch `changeset-release/main`, and opens or updates a pull request titled `Changeset Action: Version Packages + Publish`.
   - **No changesets pending:** the action runs `publish-script` (`pnpm run changeset:release`), which publishes every package with an unpublished version to npm under `@latest`.
5. Merging the version pull request to `main` triggers `release.yml` again. With no changesets left, this run publishes.

Root `package.json` scripts used (observed 2026-12-15):

| Script | Runs |
| --- | --- |
| `changeset:version` | `pnpm changeset version && pnpm run constellation-tracker` |
| `constellation-tracker` | `pnpm turbo run constellation-tracker -- --regenerate` |
| `changeset:release` | `pnpm run build && pnpm changeset publish` |

Re-check: `grep -n '"changeset\|"constellation-tracker"' package.json`

`.changeset/config.json` sets `access: public`, `baseBranch: main`, `commit: false`, `format: false`, and `privatePackages` `version: false` and `tag: false`.

## Workflow Step Order

Observed 2026-12-15 from the workflow files. Re-check: `grep -n 'name:\|run:\|uses:' .github/workflows/<file>`

### `release.yml` (push to `main`)

1. `actions/checkout`
2. `actions/cache` (`.turbo`)
3. Setup Node (`.nvmrc`)
4. Setup PNPM (`pnpm/setup@v3`, `install: false`)
5. `pnpm install`
6. Creating `.npmrc`
7. `changesets/action@v2`

### `release-beta.yml` (push to `beta/**`)

1. `actions/checkout`
2. Verify beta prerelease mode
3. `actions/cache` (`.turbo`)
4. Setup Node (`.nvmrc`)
5. Setup PNPM (`pnpm/setup@v3`, `install: false`)
6. `pnpm install`
7. Build all packages
8. Lint
9. Test
10. Creating `.npmrc`
11. `changesets/action@v2` (`version-script: pnpm changeset version`, `publish-script: pnpm run changeset:release-beta`)
12. Show published packages (only when `published == 'true'`)

### `publish-experimental.yml` (manual dispatch on `experimental/*`)

1. `actions/checkout`
2. Extract feature name
3. Verify changesets exist
4. `actions/cache` (`.turbo`)
5. Setup Node (`.nvmrc`)
6. Setup PNPM (`pnpm/setup@v3`, `install: false`)
7. `pnpm install`
8. Build all packages
9. Lint
10. Creating `.npmrc`
11. Version snapshot (`pnpm changeset version --snapshot <name>`)
12. Publish snapshot (`pnpm changeset publish --tag <name>`)
13. Find PR for this branch
14. Create or update PR comment

## npm Token

- **Secret name:** `NPM_TOKEN`
- **Location:** repository Actions secret on `gohypergiant/standard-toolkit`. It is not an organization secret (**maintainer-stated**).
- **Type:** npm publish token (**maintainer-stated**).
- **Owner:** the Accelint cdops team (**maintainer-stated**).
- **Rotation:** every 90 days (**maintainer-stated**).
- **Not known:** the token's scope (which packages it can publish). Not readable from public data.
- `EPISTEMIC-MAP.md` entry EM-004 records the token as an "org automation token" from the builder interview. That differs from the maintainer's "npm publish token". This guide uses the maintainer statement.

The three workflows pass the secret as `NPM_TOKEN` and `NODE_AUTH_TOKEN`, and write it to `$HOME/.npmrc` in the `Creating .npmrc` step (see the step order above).

Observed 2026-12-15:

- No workflow job sets an `environment:` key, `id-token` permission, or `--provenance`.
- The repository secret list holds one name, `NPM_TOKEN`.

Re-check:

```bash
gh secret list -R gohypergiant/standard-toolkit
grep -n 'environment:\|id-token\|provenance' .github/workflows/release*.yml .github/workflows/publish-experimental.yml
```

Do not paste token values into issues, logs, or documents.

## pnpm Version in CI

Each of the three workflows uses `pnpm/setup@v3` with no `version` input, so the pnpm version comes from the root `packageManager` field (observed 2026-12-15: `pnpm@12.21.0`).

Re-check: `grep -n '"packageManager"' package.json` and `grep -n -A4 'pnpm/setup' .github/workflows/release.yml`

## `main` Ruleset

Observed 2026-12-15: ruleset "Protected" (`active`, target branch, applies to the default branch).

- Pull request required, 1 approving review.
- Stale reviews dismissed on push.
- Code-owner review not required.
- Last-push approval not required.
- Review-thread resolution not required.
- Allowed merge methods: merge, squash, rebase.
- Non-fast-forward updates blocked (no force push).
- No required status checks.
- 3 bypass actors, all in pull-request mode.
- A second ruleset, "Restrict File Size" (target push), is `disabled`.

Direct `git push` to `main` is refused. Changes reach `main` by pull request.

Re-check:

```bash
gh api repos/gohypergiant/standard-toolkit/rulesets
gh api repos/gohypergiant/standard-toolkit/rulesets/<id>
```

## Run History and Failure Signatures

Observed 2026-12-15.

| Workflow | Runs | Result counts |
| --- | --- | --- |
| `release.yml` | 162 | 156 success, 5 failure, 1 cancelled |
| `release-beta.yml` | 1 | 1 success |
| `publish-experimental.yml` | 9 | 1 failure, 8 skipped |

Re-check: `gh run list -R gohypergiant/standard-toolkit --workflow=release.yml --limit 20`

Failure messages seen in `release.yml` logs (`gh run view <id> -R gohypergiant/standard-toolkit --log-failed`). Logs for older runs expire (the 2026-07-16 run returns HTTP 410).

| Signature | Run date | Where |
| --- | --- | --- |
| `Error: The command 'pnpm exec @biomejs/biome format --write ...'` failed (exit of the format step) | 2026-12-14 | `changeset version`, from `changesets/action` |
| `Failed to parse package.json ...: TypeError: Cannot read properties of null (reading 'metadata')` then `[ELIFECYCLE] Command failed with exit code 1` | 2026-12-03 | `constellation-tracker --regenerate` |
| `E404: Not Found - PUT https://registry.npmjs.org/@accelint%2fdesign-toolkit - Not found` under "Some packages failed to publish" | 2026-11-17 | `changeset publish` |

The latest `release.yml` run observed (2026-12-15) succeeded; the run on 2026-12-14 that failed was followed by a successful run the same day.

The `NPM_TOKEN` secret `updated_at` value was 2026-11-17T22:21:04Z. Re-check: `gh api repos/gohypergiant/standard-toolkit/actions/secrets --jq '.secrets[]|"\(.name) \(.updated_at)"'`

## Paths Not Exercised

- `release.yml` on `main` while `.changeset/pre.json` exists: described from reading the workflow only. The workflow has no `pre.json` check. No run has exercised it.
- `release-beta.yml` has one run (version pull request path). No beta or experimental version has been published (observed 2026-12-15).
- Beta exit does not work today. See [BETA_RELEASE.md](./BETA_RELEASE.md).

## Related

- [BETA_RELEASE.md](./BETA_RELEASE.md)
- [EXPERIMENTAL_RELEASE.md](./EXPERIMENTAL_RELEASE.md)
- [DEPLOYMENT.md](./DEPLOYMENT.md)
- [workflows.md](./workflows.md)
- [`.github/CODEOWNERS`](../.github/CODEOWNERS)
