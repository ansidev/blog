# Research & Design Decisions: post-title-length

## Summary

- **Feature**: `post-title-length`
- **Discovery Scope**: Simple Addition (content edits + extension of an existing verification script + a CI wiring step)
- **Key Findings**:
  - Post `<title>` is composed by VitePress as `<authored title> | ansidev's blog`; the suffix is 17 characters, so the authored-title budget for a 60-character rendered title is **43 characters**.
  - Exactly **28** posts render a `<title>` over 60 characters in the current tree. The "14" in the issue matches a byte-length reading; the character reading is 10, and the rendered-title reading (with suffix) is 28. The approved target is the rendered `<title>`.
  - `scripts/verify-titles.ts` already walks the built `dist/` and asserts listing-page title length/uniqueness but does not inspect post titles; extending it is cheaper than adding a second checker.
  - The deploy workflow builds via `ghacts/static-site` (Node 24, pnpm, `skip-test: true`) and does not run any title check; a post-build verify step is required to make the guard actually prevent regressions.

## Research Log

### Title composition and budget

- **Context**: Determine what Google sees as the post title and how much room the authored title has.
- **Sources Consulted**: `.vitepress/config.ts` (`title: siteTitle`, `transformPageData`, `transformHead`), built `dist/posts/*.html`, VitePress `createTitle` behaviour.
- **Findings**:
  - Rendered title = `pageData.title || siteData.title`, plus ` | <site>` unless `titleTemplate` is `false` or the title already equals the site title.
  - Only `content/index.md` sets `titleTemplate: false`; posts do not.
  - ` | ansidev's blog` is 17 characters → authored title must be ≤ 43 characters for a ≤ 60 rendered title.
  - `og:title`, `twitter:title` and the JSON-LD `headline` all read the resolved title, so they follow a corrected title automatically.
- **Implications**: The work is authored-title edits plus a post-build assertion. No render-time truncation.

### Current title inventory

- **Context**: Reproduce the issue's count and choose the target set.
- **Sources Consulted**: `content/posts/*.md` frontmatter and `dist/posts/*.html`.
- **Findings**:
  - Frontmatter `title` > 60 **characters**: 10 posts.
  - Frontmatter `title` > 60 **bytes**: 14 posts (Vietnamese diacritics inflate byte length) — this matches the issue's "14".
  - Rendered `<title>` > 60 **characters** (incl. suffix): 28 posts.
- **Implications**: The approved metric is the rendered `<title>` in characters. The rewrite map scales from the 28 over-budget posts; posts already at or below 60 stay untouched.

### Verification script

- **Context**: Add a guard without duplicating tooling.
- **Sources Consulted**: `scripts/verify-titles.ts`, `package.json` (`verify:titles`), `Taskfile.yml`.
- **Findings**:
  - `verify-titles.ts` already walks `dist/`, derives the site suffix from `og:site_name`, and asserts listing-page title composition and a ≤ 60 limit.
  - It already performs a build-wide duplicate-title check across all pages.
  - `pnpm verify:titles` runs it with `node scripts/verify-titles.ts`; Node 26 in `.tool-versions` and Node 24 in CI both run TypeScript directly.
- **Implications**: Extend the existing script with a post-page section rather than adding a new tool; the existing duplicate check and listing assertions must remain green.

### Deployment workflow

- **Context**: Make the guard prevent regressions, not just exist.
- **Sources Consulted**: `.github/workflows/deploy_to_netlify.yaml`.
- **Findings**:
  - Build is `ghacts/static-site` with `skip-test: true`; no lint/verify step runs.
  - The job continues after the build, so a post-build step can run against `dist/`.
- **Implications**: Add a `pnpm verify:titles` step between Build and Deploy; a failure blocks deployment.

## Architecture Pattern Evaluation

| Option | Description | Strengths | Risks / Limitations | Notes |
|--------|-------------|-----------|---------------------|-------|
| Extend existing verifier | Add post checks to `scripts/verify-titles.ts` | Reuses suffix derivation and duplicate check; one command | Script grows; must not regress listing checks | Chosen |
| New standalone checker | New script for post titles | Isolated | Duplicates suffix/`dist` walking; two commands to wire | Rejected (duplication) |
| Build-time content scan | Check frontmatter instead of `dist` | Fast, no build | Hardcodes the suffix; not the rendered truth | Rejected (less authoritative) |

## Design Decisions

### Decision: Keep the site suffix and budget authored titles at 43 characters

- **Context**: 28 rendered titles exceed 60 characters because of the 17-character suffix.
- **Alternatives Considered**:
  1. Drop ` | ansidev's blog` from post titles (`titleTemplate: false`) — smaller edit set.
  2. Shorten the brand suffix site-wide — gains room but ripples into listing pages.
- **Selected Approach**: Keep the suffix; rewrite the 28 over-budget authored titles to ≤ 43 characters.
- **Rationale**: Preserves brand in SERP/tabs and leaves `listing-page-titles` and the render pipeline untouched; content-only blast radius.
- **Trade-offs**: 28 rewrites and a tight copy budget; a few titles get terser.
- **Follow-up**: Reviewer approves the title map in `design.md`.

### Decision: Extend `scripts/verify-titles.ts`

- **Context**: Need a guard that checks the rendered truth.
- **Alternatives Considered**: New script; frontmatter scan.
- **Selected Approach**: Add a post-page section to the existing verifier and run it after build.
- **Rationale**: Reuses `dist` walking, suffix derivation, and the duplicate-title check; one command.
- **Trade-offs**: Single script grows slightly; mitigated by a clear section marker.
- **Follow-up**: Keep listing assertions and duplicate check passing.

### Decision: Wire the check into the deploy workflow

- **Context**: A script nobody runs does not prevent regressions.
- **Selected Approach**: Add a `pnpm verify:titles` step after the Build step and before Deploy.
- **Rationale**: Deploy fails on a regression; Node/pnpm are already provisioned by the build action.
- **Trade-offs**: Relies on the build action leaving Node/pnpm on PATH; verified during implementation.
- **Follow-up**: If the step cannot see pnpm, fall back to invoking `node scripts/verify-titles.ts` directly.

## Risks & Mitigations

- **Risk**: A shortened title collides with another post or a listing title. **Mitigation**: The verifier's build-wide duplicate check fails on collisions; the title map was pre-checked for uniqueness.
- **Risk**: Tight 43-char budget produces awkward titles. **Mitigation**: The title map is reviewed at design approval; copy keeps the primary subject leading.
- **Risk**: CI step cannot find pnpm after the build action. **Mitigation**: Fall back to `node scripts/verify-titles.ts`; verified in the implementation task.
- **Risk**: Counting code units vs code points mis-measures Vietnamese titles. **Mitigation**: The verifier counts characters; the title map was validated in characters.

## References

- `.vitepress/config.ts` — site title, `transformPageData`/`transformHead`, JSON-LD headline.
- `scripts/verify-titles.ts` — existing title verification to extend.
- `.github/workflows/deploy_to_netlify.yaml` — build/deploy pipeline.
- `docs/specs/listing-page-titles/requirements.md` — adjacent ownership of listing-page titles.
