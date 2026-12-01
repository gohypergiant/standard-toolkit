# Tasks

Notes:
- No IndexedDB or schema change, so no rollback plan is needed.
- Test gate: `npm run test` must pass before any task is marked complete.
- Group 1 is in the `standard-toolkit` repo and is a separate PR, changeset and release. Groups 2 to 4 are blocked on that release and on approval of the version bump (AGENTS.md). Do not run `git commit` or `git push`. The developer creates changesets and does the browser visual checks.
- Group 1 is split by component for review, but each task lands its own tests. The toolkit work is a library change and cannot be a single end-to-end slice with the app.

## 1. Toolkit: sidenav links for in-app navigation (repo: standard-toolkit, own PR and release)

- [x] 1.1 [@accelint/design-toolkit] `SidenavLink` (`components/sidenav/link.tsx`, `types.ts`): show the `ArrowNortheast` icon and tooltip arrow only for external links (`target="_blank"` or off-origin `href`), and add a `hideArrow` override. Final prop names are settled in the toolkit PR with its owners (CODEOWNERS: brandonjpierce, belsrc, shadyendless). Internal links never show the arrow. Link tooltips stay enabled while the nav is open (today `SidenavLink` disables its tooltip when open); `SidenavItem` and `SidenavMenu` tooltip behavior is unchanged. Add tests in `sidenav.test.tsx` for an internal link (no arrow), an external link (arrow), `hideArrow`, and a tooltip appearing on hover or focus with the nav open. Test: `sidenav.test.tsx` passes in the toolkit repo.
- [x] 1.2 [@accelint/design-toolkit] Selected style: in `styles.module.css`, style `.link` for `aria-current="page"` like `.item` `@variant selected`, for both open and collapsed states. Add a test that a link with `aria-current="page"` carries the current state. Test: the new test passes and the Storybook story shows the highlight matching `SidenavItem` `isSelected`, using the real token and theme path. (Test passes; story added. Developer to confirm the visual match in Storybook, not verified by the agent.)
- [x] 1.3 [@accelint/design-toolkit] `SidenavMenuItem` (`menu-item.tsx`, `types.ts`): render an anchor when `href` is passed, keeping the `ToggleButton` render otherwise. It must work inside the open panel and the collapsed popover. With `href`, it shows a tooltip (text from an optional `textValue` prop) while the nav is open, and renders no arrow. Add tests for `href` rendering, role `link`, Enter activation, the open-nav tooltip, and unchanged button behavior without `href`. Depends on 1.1 and 1.2. Test: the new `sidenav.test.tsx` cases pass and the toolkit package test suite passes.
- [ ] 1.4 [@accelint/design-toolkit] Add stories and docs for internal links, `hideArrow` and `SidenavMenuItem` with `href`. Prepare the toolkit PR and changeset notes (the developer creates the changeset), then get the release published. Depends on 1.1 to 1.3. Test: the stories render in Storybook, and a released version containing the change is available on the Artifactory mirror.

## 2. jeric2o: top-level destinations as links (blocked on 1.4 and on approval of the dependency bump)

- [ ] 2.1 [@cbc2/jeric2o-app] Request approval for bumping `@accelint/design-toolkit` from 11.2.0 to the released version. State the package, workspace, rationale and bundle impact. Once approved, bump it in `apps/jeric2o/package.json` and refresh the lockfile. Test: `npm install` succeeds and the app type-checks and builds on the new version.
- [ ] 2.2 [@cbc2/jeric2o-app] In `src2/features/nav/side-nav/client.tsx`, add one shared `isModifiedClick` helper, reusing the `CopRoute` rule. Render the in-scope top-level leaves (Custom Dashboards, Alerts, Threat Assessments, Sensor Health, Data Explorer, Settings) as links with `href={path}`, with no arrow. The link `onClick` for a plain primary click runs `preventDefault`, then `navigate(path, target)`. Modified clicks return early. `isActive(path)` drives `aria-current="page"`. Keep `data-testid` (including `nav.link.settings`), `textValue` and the accessible names. Leave Playback, `CopRoute`, `UtilityRoutes` and `AppMetadata` unchanged. Group headers stay buttons. Do not import across `src2/features/*`, do not alias imports and do not add a barrel. Depends on 2.1. Test: add `side-nav/__tests__/` RTL tests (reuse scenarios from commit `9b690ce704`). They assert that `getByRole('link', { name: 'Custom Dashboards' })` has `href="/dashboard/custom-dashboards"`, a plain click calls `navigate` once with the same `router.push` or `window.open` rules as today, and ctrl, cmd, shift and alt clicks do not call `navigate`, `router.push` or `window.open`. `npm run test` passes.
- [ ] 2.3 [@cbc2/jeric2o-app] Add tests for selected state and keyboard use. At `/dashboard/alerts` the Alerts link has `aria-current="page"` and the others do not. Enter on a focused link navigates like a plain click. Settings is found by the `nav.link.settings` test id. Test: the new tests pass.

## 3. jeric2o: grouped children and collapsed nav

- [ ] 3.1 [@cbc2/jeric2o-app] Render every child of The Watch, Cortex, Mission Management and Hawkeye as a link through `SidenavMenuItem` with `href`, using the same click handler, `isActive` and test ids as 2.2. Group header triggers stay buttons with no `href`. Paths and targets stay exactly as in `constants.tsx`. Depends on 2.2. Test: unit tests assert the group header is `role=button` with no `href`, each child is a link with its own `href` (for example `/dashboard/watch/scheduled-flights`), and the open and the collapsed (popover) nav both render links. `npm run test` passes.
- [ ] 3.2 [@cbc2/jeric2o-app] Add a regression test that the paths, targets, order and visibility of all `PRIMARY_ROUTES` and `MISSION_COMMANDER_ROUTES` items are unchanged. Mission Management and Hawkeye are rendered for everyone with no gating added. Test: the test compares the rendered `href` values against `constants.tsx` and passes.

## 4. Independent tabs: e2e check and manual verification

- [ ] 4.1 [@cbc2/jeric2o-app] Add a Playwright spec under `e2e/tests` that middle-clicks a nav link (for example Alerts) and uses `context.waitForEvent('page')`. It asserts the new page URL is `/dashboard/alerts` and that the origin page URL is unchanged. Check that the existing Settings-from-COP specs still pass (they use `nav.link.settings` and `waitForEvent('page')`). Also assert `href` on a grouped child, since native context-menu entries are not observable headless. Depends on 3.1. Test: `npx playwright test` for the new spec and the two existing circle-adornment specs passes.
- [ ] 4.2 [@cbc2/jeric2o-app] Answer design Open Question 1 by loading several nav routes (including a Mission Management and a Hawkeye route) as cold direct loads and in separate tabs. Record whether any error appears, including a Dexie blocked-upgrade warning, and define "unaffected" as: the origin tab's URL, drawer state and selection are unchanged. Record the result in the PR. Test: a written result in the PR description. If a failure is found, open a follow-up and do not fix it in this change.
- [ ] 4.3 [@cbc2/jeric2o-app] Document in the PR that Custom Dashboards opened in a new tab loads without `?tab=` and so shows the first visible dashboard, a pre-existing limitation that is not changed here. Test: the PR description contains the note.
- [ ] 4.4 [@cbc2/jeric2o-app] Developer-owned manual checks in a browser, left unchecked until the developer signs off: right-click shows "Open link in new tab" and "Copy link address" on a leaf and on a grouped child in both the open and collapsed nav; middle-click and ctrl/cmd-click open a background tab; the selected highlight and hover and focus styling match the previous buttons; no external arrow shows. Test: the developer's sign-off.

## Workflow follow-up

- Archive the change after the toolkit release, the jeric2o PR and the developer's manual checks are done.
- The `cop-route-native-link` change (COP) is separate. After it lands, `CopRoute` can reuse the shared `isModifiedClick` helper.

## Parallelization Strategy

### Dependencies (Must Complete First)

- **Groups 2, 3 and 4** must wait for Group 1's toolkit release (task 1.4) and for approval of the dependency bump (task 2.1). Without the release, the jeric2o code has no toolkit link support to use.

**Independent tasks (can run in parallel):**
- Tasks 1.1 and 1.2 touch different parts of the toolkit (`link.tsx` vs `styles.module.css`) → can implement simultaneously
- Task 2.3 (selected-state and keyboard tests) and Group 3 (grouped children) are independent once 2.2 is done → can implement simultaneously
- Tasks 4.2 and 4.3 (research and PR notes) can start once 2.2 is merged locally → can run alongside Group 3

**Sequential dependencies:**
- Task 1.3 needs 1.1 and 1.2 because `SidenavMenuItem` links reuse the arrow and selected-state rules
- Task 1.4 needs 1.1 to 1.3, and the release gates all of jeric2o
- Task 3.1 needs 2.2 because it reuses the shared click handler and `isModifiedClick`
- Task 4.1 needs 3.1 so the Playwright spec can also cover a grouped child

**Critical path:**
1.1/1.2 → 1.3 → 1.4 (toolkit release) → 2.1 (approved bump) → 2.2 → 3.1 → 4.1

**Recommended implementation order:**
1. Implement tasks 1.1 and 1.2 in parallel (toolkit link and selected style)
2. Implement 1.3, then 1.4, and get the toolkit release published
3. Get the version bump approved and do 2.1, then 2.2
4. Implement 2.3 and Group 3 in parallel
5. Implement 4.1 to 4.3, then the developer does the manual checks in 4.4
