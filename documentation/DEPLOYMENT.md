# Deployment

## Overview

Four public sites are served from `accelint.io`. Vercel hosts all four. The repository holds no deploy files: Vercel builds from GitHub through its Git integration. This page records what is configured, who said so, and how to re-check each fact.

Labels used on this page:

- **Observed**: seen with a read-only command on the date shown. The re-check command is next to the fact.
- **Maintainer-stated**: given by the maintainers on 2026-12-15. It cannot be verified from public data or the repository.
- **INFERRED**: follows from an observation but was not seen directly.

All commands on this page are read-only. None of them deploys, publishes, or changes anything.

| Hostname | Role | Served by |
| --- | --- | --- |
| `design-toolkit.accelint.io` | Storybook for `@accelint/design-toolkit` | Vercel project `design-toolkit` (maintainer-stated) |
| `map-toolkit.accelint.io` | Storybook for `@accelint/map-toolkit` | Vercel project `map-toolkit` (maintainer-stated) |
| `standard-toolkit.accelint.io` | Documentation site (`apps/docs`) | Vercel project `standard-toolkit-docs` (maintainer-stated) |
| `testbed.accelint.io` | Demo and test harness (`apps/next`) | Vercel project `standard-toolkit-next` (maintainer-stated) |

The maintainers confirmed the project-to-hostname mapping on 2026-12-15. On the same date `testbed.accelint.io` was observed as a CNAME to `cname.vercel-dns.com` that answers 200 with `server: Vercel`.

## Platform and trigger

**Observed 2026-12-15.**

- All four hostnames are CNAME records pointing at `cname.vercel-dns.com`, and all three respond with `server: Vercel` and `x-vercel-id` headers.
- A push or merge to `main` triggers a Vercel production deployment through the Vercel GitHub integration. Deployments are created by `vercel[bot]`. The `main` head commit (`6c7214e7`, committed 2026-12-15T12:46Z) received production deployments at 12:47Z and 12:48Z.
- Pull request pushes create Vercel preview deployments (environments named `Preview – <project>`).
- The repository has no `vercel.json`, Dockerfile, or other deploy file. The Pages workflow `gh-pages.yml` was removed in PR #655 (`2fd6e2da`, "removes GH pages entirely"). The Pages API configuration and the `github-pages` environment remain, and the Pages URL returns 404.

Re-check:

```bash
for h in design-toolkit map-toolkit standard-toolkit testbed; do
  dig +short CNAME $h.accelint.io
  curl -sI https://$h.accelint.io/ | grep -iE '^(HTTP|server|x-vercel-id)'
done
gh api "repos/gohypergiant/standard-toolkit/deployments?per_page=10" --jq '.[] | "\(.environment) \(.creator.login) \(.created_at)"'
gh api repos/gohypergiant/standard-toolkit/environments --jq '.environments[].name'
gh api repos/gohypergiant/standard-toolkit/pages --jq '{build_type, html_url}'
curl -s -o /dev/null -w '%{http_code}\n' https://gohypergiant.github.io/standard-toolkit/
```

Which site each hostname serves, as seen over HTTP on 2026-12-15 (the two Storybooks answer 200 on `/iframe.html` and `/index.json`; the docs site answers 200 on `/robots.txt` and 404 on the Storybook paths):

```bash
for h in design-toolkit map-toolkit standard-toolkit; do
  for p in iframe.html index.json robots.txt; do
    echo "$h/$p $(curl -s -o /dev/null -w '%{http_code}' https://$h.accelint.io/$p)"
  done
done
```

## What each site needs to build

**Observed in the repository 2026-12-15.**

- **Storybook (`packages/design-toolkit`, `packages/map-toolkit`).** The `build-storybook` script runs `pnpm storybook build`. The Storybook CLI writes to `storybook-static` by default, with relative asset paths. No environment variable is required.
- **Docs site (`apps/docs`).** `build` is `next build` and `start` is `next start`. `next.config.mjs` has no `output` key, so the site needs a Node server. It has one dynamic route, `src/app/api/search/route.ts`. The only environment variable read in source is `NODE_ENV`. `public/robots.txt` names `https://standard-toolkit.accelint.io` as host and sitemap.

Re-check:

```bash
grep -n 'build-storybook' packages/design-toolkit/package.json packages/map-toolkit/package.json
grep -n '"build"\|"start"' apps/docs/package.json
grep -n 'output' apps/docs/next.config.mjs
ls apps/docs/src/app/api/search
grep -rn 'process.env' apps/docs/src apps/docs/next.config.mjs
git log --oneline -- .github/workflows/gh-pages.yml
```

## Vercel projects

**Maintainer-stated (2026-12-15):**

- The project `standard-toolkit-docs` is `apps/docs`. Its build command is `pnpm run build`, run in `apps/docs`.
- The project `standard-toolkit-next` is `apps/next`, the demo and test harness app. This corrects an earlier maintainer statement that it no longer exists.
- The code owners hold access to the Vercel team. The code owner list is in [`.github/CODEOWNERS`](../.github/CODEOWNERS).

**Observed 2026-12-15.** GitHub reports Vercel projects named `standard-toolkit-next`, `standard-toolkit-docs`, `design-toolkit`, and `map-toolkit` on the `main` head commit (`6c7214e7`). All four statuses were `success`. The deployments list has `Production – standard-toolkit-next` entries (latest 2026-12-15T12:47Z) and `Preview – standard-toolkit-next` entries (latest 2026-12-15T16:29Z). This matches the maintainer statement that `standard-toolkit-next` is `apps/next`. The build command and root directory of that project were not observed.

Re-check:

```bash
SHA=$(gh api repos/gohypergiant/standard-toolkit/commits/main --jq .sha)
gh api repos/gohypergiant/standard-toolkit/commits/$SHA/status --jq '.statuses[] | "\(.context) \(.state)"'
gh api "repos/gohypergiant/standard-toolkit/deployments?environment=Production%20%E2%80%93%20standard-toolkit-next&per_page=1" --jq '.[] | "\(.environment) \(.created_at)"'
```

## DNS and registration

**Observed 2026-12-15.**

| Fact | Value | Source |
| --- | --- | --- |
| Registrar | GoDaddy.com, LLC | RDAP (`rdap.identitydigital.services`, `rdap.godaddy.com`) |
| Authoritative nameservers | `ns23.domaincontrol.com`, `ns24.domaincontrol.com` (GoDaddy) | `dig`, RDAP |
| Registered | 2024-02-27 | RDAP |
| Expires | 2027-02-27 | RDAP |
| RDAP status codes | client delete, renew, transfer, and update prohibited | RDAP |

The expiry date is the fact most likely to need action. Certificates renew on their own through Vercel (not observed; platform behavior is not readable from public data). The expiry and the Vercel project mapping do not renew or update themselves.

The three CNAME records sit in the GoDaddy-hosted `accelint.io` zone, because the apex nameservers are GoDaddy's. INFERRED: that is where the CNAME records are edited. The zone itself is not readable from public data.

**Maintainer-stated (2026-12-15):**

- Accelint cdops holds the registrar account.
- Auto-renew is on.
- The team contact is cdops@hypergiant.com.

The RDAP status codes above are registry lock flags. They do not show the auto-renew setting.

The registrant record is a privacy proxy. This page leaves it out.

Re-check:

```bash
dig +short NS accelint.io
curl -sL https://rdap.identitydigital.services/rdap/domain/accelint.io | python3 -I -c '
import json,sys
d=json.load(sys.stdin)
print([(e["eventAction"],e["eventDate"]) for e in d["events"]])
print([n["ldhName"] for n in d["nameservers"]], d["status"])'
```

## Vercel project settings

**Maintainer-stated (2026-12-15), project `design-toolkit`:**

| Setting | Value |
| --- | --- |
| Install command | `pnpm install` |
| Build command | `pnpm run pre-build && pnpm run build:design-toolkit && pnpm --filter=@accelint/design-toolkit build-storybook` |
| Root directory | `./` (repository root) |
| Output directory | `packages/design-toolkit/storybook-static` |

**Maintainer-stated (2026-12-15), project `map-toolkit`:** the same settings with `map-toolkit` in place of `design-toolkit`.

| Setting | Value |
| --- | --- |
| Install command | `pnpm install` |
| Build command | `pnpm run pre-build && pnpm run build:map-toolkit && pnpm --filter=@accelint/map-toolkit build-storybook` |
| Root directory | `./` (repository root) |
| Output directory | `packages/map-toolkit/storybook-static` |

**Maintainer-stated (2026-12-15), project `standard-toolkit-next`:** all settings are the Vercel defaults for Next.js except the build command, which is `pnpm turbo run build --filter='@apps/next...'`. The filter name matches `"name": "@apps/next"` in `apps/next/package.json`; re-check with `grep -m1 '"name"' apps/next/package.json`.

**Maintainer-stated (2026-12-15), project `standard-toolkit-docs`:** all settings are the Vercel defaults for Next.js, and the root directory is `apps/docs`. The build command is `pnpm run build`, run in `apps/docs` (see above).

The scripts `pre-build`, `build:design-toolkit`, and `build:map-toolkit` are in the root `package.json`, and `build-storybook` is in each package's `package.json`. Re-check the script names with `grep -n '"pre-build"\|"build:design-toolkit"\|"build:map-toolkit"' package.json`. Vercel settings themselves cannot be read without dashboard access.

## Not readable from public data

- Vercel team and organization settings: members and environment variables, including any environment variables set on the four projects.
- Registrar auto-renew beyond the maintainer statement, and the contents of the DNS zone.
- Anything about how the maintainers rotate or store credentials. See [`STABLE_RELEASE.md`](./STABLE_RELEASE.md) for the release path.

## Observed dates

Every fact above was observed on 2026-12-15 unless marked maintainer-stated. Repeat the re-check command next to a fact before relying on it after that date.
