<!-- Copyright 2024 Hypergiant Galactic Systems Inc. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at https://www.apache.org/licenses/LICENSE-2.0
Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License. -->

# Contributing to Developer Toolkit

Thanks for helping. This guide tells you how to set up, what to do before you open a pull request, and what each package expects from you.

- [Contributing to Developer Toolkit](#contributing-to-developer-toolkit)
  - [Get access](#get-access)
    - [If you are an Accelint employee](#if-you-are-an-accelint-employee)
    - [If you are an outside contributor](#if-you-are-an-outside-contributor)
  - [Set up your machine](#set-up-your-machine)
  - [How the repository is laid out](#how-the-repository-is-laid-out)
  - [The normal workflow](#the-normal-workflow)
  - [Checks to run before you open a pull request](#checks-to-run-before-you-open-a-pull-request)
  - [What every change needs](#what-every-change-needs)
    - [Changesets](#changesets)
    - [Public API changes](#public-api-changes)
    - [New dependencies](#new-dependencies)
    - [Documentation](#documentation)
  - [Extra rules by package](#extra-rules-by-package)
    - [design-toolkit (components)](#design-toolkit-components)
    - [map-toolkit](#map-toolkit)
    - [Utility packages (`bus`, `geo`, `math`, `converters`, `formatters`, and others)](#utility-packages-bus-geo-math-converters-formatters-and-others)
    - [Tooling and shared config](#tooling-and-shared-config)
  - [Writing commits and pull requests](#writing-commits-and-pull-requests)
    - [Commits](#commits)
    - [Pull requests](#pull-requests)
  - [Using AI tools](#using-ai-tools)
  - [Technical Steering Committee](#technical-steering-committee)

## Get access

### If you are an Accelint employee

1. Set up an SSH key [per the GitHub documentation](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/adding-a-new-ssh-key-to-your-github-account).
2. Authorize your SSH key for Hypergiant GitHub SSO. Each SSH key has a dropdown that authorizes it for Hypergiant repositories.
3. Clone the repository and work on a branch (see [The normal workflow](#the-normal-workflow)).

### If you are an outside contributor

1. Fork the repository.
2. Make your changes and push them to your fork.
3. Open a pull request on this repository from your fork [per the GitHub documentation](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request-from-a-fork).

## Set up your machine

You need:

- Node.js 24 or newer
- [pnpm](https://pnpm.io/installation). Turn it on with `corepack enable pnpm`.

Then, from the repository root:

```bash
pnpm install
pnpm run build
```

Use `pnpm` for everything. Do not use `npm` or `yarn`.

## How the repository is laid out

| Folder           | What is in it                                                                        |
| ---------------- | ------------------------------------------------------------------------------------ |
| `packages/*`     | The published `@accelint/*` packages                                                 |
| `apps/docs`      | The documentation site                                                               |
| `apps/next`      | A Next.js app used for visual regression and memory leak tests of the design toolkit |
| `documentation/` | Project guides, such as [workflows](./documentation/workflows.md)                    |
| `.changeset/`    | Pending release notes                                                                |

Each package may have its own `AGENTS.md`, `README.md`, and `ARCHITECTURE.md`. **Read them before you change that package.** They hold rules that only apply there.

For the big picture, see [ARCHITECTURE.md](./ARCHITECTURE.md). If a word or acronym is new to you, check [JARGON.md](./JARGON.md).

## The normal workflow

1. **Pick a task.** Choose an issue. Ask the team if someone is already on it (Accelint staff can ask in team chat; outside contributors should comment on the issue). Assign it to yourself.
2. **Make a branch** from `main`. Never work directly on `main`. Name it like `feat/short-title` or `fix/short-title`.
3. **Plan bigger changes first.** If the change touches many files, adds public API, or adds a new component, write down your approach before you code. The repository uses a spec-first process for this (see `openspec/config.yaml`). For a small fix or a docs change, skip this. Contributors perform the OpenSpec workflow; code owners own `openspec/config.yaml` and the two INDEX files (`openspec/specs/INDEX.md`, `openspec/changes/archive/INDEX.md`).
4. **Fix bugs test-first.** Write a test that fails because of the bug. Then fix the bug and watch the test pass.
5. **Make the change.** Keep it small and focused. Do not refactor unrelated code in the same pull request.
6. **Run the checks** in the next section.
7. **Add a changeset** if you changed source code (see below).
8. **Open a pull request** and fill in the template.
9. **Get a review.** Someone other than you must approve. You cannot approve your own change. Some areas have [code owners](./.github/CODEOWNERS) who must review.
10. **Merge.** The author merges once all checks pass and the reviewers have approved.

More detail is in [documentation/workflows.md](./documentation/workflows.md).

## Checks to run before you open a pull request

Run these from the repository root, in this order:

```bash
pnpm run build
pnpm run typecheck
pnpm run test
pnpm run lint
pnpm run format
```

Things that often surprise people:

- **`build` does not check types.** It will pass even when types are wrong. Always run `typecheck`.
- **`format` may change files.** It can regenerate license headers and index files. Commit those changes.
- **Do not hand-edit `src/index.ts` barrel files.** They are generated. Run `pnpm indexer` at the root (or `pnpm index` inside a package).
- **CI runs more checks.** If your change touches the area, also run `pnpm run format:check`, `pnpm run lint:fs`, `pnpm run lint:deps`, `pnpm run lint:rac`, `pnpm run lint:package`, and `pnpm run typecheck:scripts`.

While you work, test only the package you are changing so you get feedback fast:

```bash
pnpm --filter=@accelint/<package> test -- --watch
```

Before you push, run the full `pnpm test` to make sure you did not break something else.

In `design-toolkit` and `map-toolkit`, `pnpm typecheck` checks shipped source. `pnpm typecheck:dev` checks tests and stories. Type errors in tests are still worth fixing when you caused them.

## What every change needs

For any bug fix or new feature:

- **Tests.** Add or update tests that prove the change works.
- **Docs.** Update the docs if behavior or public API changed (see [Documentation](#documentation)).
- **A changeset.** Required when you change anything under `src/*` or build config. Not needed for docs-only, tests-only, Storybook-only, or comment-only changes.
- **Accessibility.** Keep keyboard use, labels, focus handling, and error messages working. Do not remove them to simplify code.
- **No secrets.** Never commit tokens, passwords, or keys.

### Changesets

Run:

```bash
pnpm changeset
```

Follow the prompts. Pick the package, then pick the version bump:

| Bump      | Use it when                            | Example                                |
| --------- | -------------------------------------- | -------------------------------------- |
| **major** | Users must change their code           | You removed or renamed a public export |
| **minor** | You added something and nothing breaks | You added a new prop or component      |
| **patch** | You fixed a bug and nothing breaks     | You fixed wrong output in a function   |

Write the summary for the person who will read the changelog, not for the reviewer.

### Public API changes

A public API is anything a user can import from a published package. If you add, remove, rename, or change one:

- Say so in your pull request.
- Say which version bump it needs.
- If it breaks existing users, explain how they should migrate.
- Check with the maintainers before you start, if you can.

### New dependencies

Do not add or upgrade a dependency without asking first. Explain why you need it in the issue or pull request.

### Documentation

Documentation for code lives in `apps/docs/content/docs/`. An index at `apps/docs/.index.json` tracks which doc matches which source file.

- Check that index before you add or move a doc. Do not create a second documentation tree.
- Generate and update API docs with the **`accelint-api-docs`** skill. It covers functions, components, hooks, classes, and constants.
- If you do not use Claude Code, read `.agents/skills/accelint-api-docs/SKILL.md` and follow the same steps by hand.

## Extra rules by package

### design-toolkit (components)

This package has the strictest rules. For **every new component, and every change to an existing one**, do all of the following.

Read these first:

- [packages/design-toolkit/AGENTS.md](./packages/design-toolkit/AGENTS.md)
- [packages/design-toolkit/ARCHITECTURE.md](./packages/design-toolkit/ARCHITECTURE.md)
- [.agents/components.md](./.agents/components.md) and [.agents/react.md](./.agents/react.md)

Rules to follow while you build:

- Build on React Aria Components. Keep their accessibility behavior.
- Use icons from `@accelint/icons` only.
- Style with CSS Modules and Tailwind, the way existing components do.
- Do not import from deep `src/*` paths. Use the published entry points.

Then complete this checklist:

| #   | What                       | Where it lives                                                                 | How to run it                                         |
| --- | -------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------- |
| 1   | **Unit tests**             | `<component>.test.tsx` next to the component                                   | `pnpm --filter=@accelint/design-toolkit test`         |
| 2   | **Storybook stories**      | `<component>.stories.tsx` next to the component. Show every variant and state. | `pnpm --filter=@accelint/design-toolkit preview`      |
| 3   | **Storybook docs page**    | `<component>.docs.mdx` next to the component                                   | `pnpm --filter=@accelint/design-toolkit preview:docs` |
| 4   | **Visual regression test** | `apps/next/src/features/<component>/<component>.visual.tsx`                    | `pnpm --filter=@apps/next visual`                     |
| 5   | **Memory leak test**       | `apps/next/src/features/<component>/<component>.memlab.ts`                     | `pnpm --filter=@apps/next memlab`                     |
| 6   | **API docs**               | `apps/docs/content/docs/`                                                      | Use the `accelint-api-docs` skill                     |
| 7   | **Changeset**              | `.changeset/`                                                                  | `pnpm changeset`                                      |

Notes on each:

1. **Unit tests.** Use Testing Library. Find elements the way a user would (by role, label, or text), not by CSS class. Test keyboard use and accessible names, not only clicks.
2. **Storybook.** Stories are living examples and are also checked in review. Cover default, every variant, disabled, error, and loading states where they apply.
3. **Visual regression.** The test takes screenshots and compares them with saved ones in the `__screenshots__` folder next to the test. If you change how something looks on purpose, update the screenshots with `pnpm --filter=@apps/next visual:update` and commit them. Look at each changed image first. Do not update screenshots just to make a failure go away.
4. **Memory leak tests.** These mount and unmount your component many times and check that memory is released. They use MemLab with Playwright. Add a test page at `apps/next/app/<component>/memlab/page.tsx` and a test file at `apps/next/src/features/<component>/<component>.memlab.ts`. Look at `button` or `dialog` for a working example, and read [apps/next/src/memlab/README.md](./apps/next/src/memlab/README.md) for how it works. Common causes of leaks are listeners, timers, subscriptions, and observers that are not cleaned up on unmount. CI runs these on every pull request that touches `design-toolkit`, `design-foundation`, or `apps/next`.
5. **Docs.** Run the `accelint-api-docs` skill after your code is done so the docs match the final API.

You can run the visual and memory leak tests locally. They need Playwright's browser first:

```bash
pnpm exec playwright install chromium
```

Run `pnpm --filter=@apps/next memlab:headed` to watch a memory leak test in a visible browser.

### map-toolkit

- Read [packages/map-toolkit/AGENTS.md](./packages/map-toolkit/AGENTS.md) and [packages/map-toolkit/ARCHITECTURE.md](./packages/map-toolkit/ARCHITECTURE.md).
- Keep state per map instance. Do not add state shared across all maps.
- Keep exports organized by feature and by subpath.
- Rendering speed matters. Code that runs on every frame or for every map feature (such as deck.gl layer accessors and update triggers) is performance-sensitive. Measure before you optimize, and ask before you trade readability for speed.
- When behavior that users see changes, update the stories, tests, and docs.

### Utility packages (`bus`, `geo`, `math`, `converters`, `formatters`, and others)

- Read the package's own `AGENTS.md` and `README.md`.
- Write unit tests for every new function, including edge cases and bad input.
- Add JSDoc to every public export, then generate API docs with `accelint-api-docs`.
- Hot paths, such as geo coordinate parsing and formatting and event dispatch in the bus, need a measurement before and after any performance change.

### Tooling and shared config

Ask the maintainers before you change anything in `tooling/*`, `turbo.json`, `biome.json`, or shared TypeScript presets. A change there affects every package. List the packages it affects in your pull request.

## Writing commits and pull requests

### Commits

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/). The template is in `.github/.gitmessage`.

- Format: `type: Short summary`
- Types: `build`, `chore`, `docs`, `feat`, `fix`, `refactor`
- Keep the first line to 50 characters or fewer. Start with a capital letter. No period at the end.
- Wrap the body at 72 characters. Explain **what** changed and **why**, not how.
- To close an issue, add `closes #123` at the end.

Example: `fix: Stop dialog leaking focus listener`

### Pull requests

The [pull request template](./.github/PULL_REQUEST_TEMPLATE.md) will appear when you open one. Fill in every part:

- Link the issue.
- Say how to test your change, step by step.
- Say whether it breaks anything. If it does, explain how users should migrate.
- Mark the box for tests, stories, visual regression tests, docs, and the changeset.
- Add the `ai` or `human` label (see below).

A reviewer should focus on three questions:

1. Does it solve the right problem?
2. Does it follow patterns already used in the repository?
3. Does it keep performance the same or better?

Differences of personal style should not block approval.

## Using AI tools

You may use AI tools. Please say so in your pull request.

- Add the `ai` label if any AI helped. Add the `human` label if the work was fully human.
- In the template, tick what the AI helped with: ideas, docs, tests, or code.
- You are responsible for everything you submit. Read it, run it, and understand it before you ask for review.
- AI agents working in this repository follow [AGENTS.md](./AGENTS.md). Agents do not push to remotes and do not commit unless you ask them to.

## Technical Steering Committee

Developer Toolkit development is governed by the Technical Steering Committee (TSC). Current members:

- [Ray Knight](https://github.com/ArrayKnight)
- [Bryan Kizer](https://github.com/belsrc)
- [Brenna Switzer](https://github.com/switzerb)
- [Jacob Foster](https://github.com/shadyendless)
- [Brandon Pierce](https://github.com/brandonjpierce)
