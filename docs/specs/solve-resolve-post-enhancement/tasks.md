# Tasks: solve-resolve-post-enhancement

_Boundary: the content of `content/posts/2022-08-24-the-difference-between-solve-and-resolve.md` — added direct answer, comparison table, practical examples, and `resolved` vs `solved` section — plus verification of the rendered page._

_Out of boundary: other posts, site config, theme, loaders, scripts, dependencies, post title/slug/metadata._

_Allowed dependencies: existing VitePress Markdown pipeline and `pnpm build` / `pnpm lint:check`. No new packages, no version bumps._

- [x] 1. Install workspace dependencies
  - Command: `pnpm install`
  - Done when: `node_modules` is populated and `pnpm build` can start.
  - _Requirements: 6.1_

- [x] 2. Add the direct answer block before `## Meanings`
  - File: `content/posts/2022-08-24-the-difference-between-solve-and-resolve.md`
  - Insert a lead heading and 1-3 sentence direct answer before `## Meanings`: `solve` = find an answer to a problem; `resolve` = deal with/end a problem conclusively; mention the `solved` vs `resolved` participle difference.
  - Keep frontmatter byte-identical (permalink included).
  - Done when: the post source presents the direct answer before the `Meanings` section and its text satisfies 1.1-1.4.
  - _Boundary: content/posts/2022-08-24-the-difference-between-solve-and-resolve.md_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 5.1, 5.2_

- [x] 3. Add the `solve` vs `resolve` comparison table
  - File: `content/posts/2022-08-24-the-difference-between-solve-and-resolve.md`
  - Add a pipe table after the direct answer with `solve` / `resolve` columns and rows for core meaning, focus (answer vs ending), typical objects/contexts, and past participle (>= 3 compared rows).
  - Done when: the post source contains the table with the required columns and rows.
  - _Boundary: content/posts/2022-08-24-the-difference-between-solve-and-resolve.md_
  - _Requirements: 2.1, 2.2, 2.3_

- [x] 4. Add practical examples
  - File: `content/posts/2022-08-24-the-difference-between-solve-and-resolve.md`
  - Add natural, grammatical example sentences for each of `solve`, `resolve`, `solved`, and `resolved`, illustrating the stated distinction.
  - Done when: examples exist for all four forms.
  - _Boundary: content/posts/2022-08-24-the-difference-between-solve-and-resolve.md_
  - _Requirements: 3.1, 3.2_

- [x] 5. Add the "Resolved vs solved" section
  - File: `content/posts/2022-08-24-the-difference-between-solve-and-resolve.md`
  - Add a dedicated section whose heading names both `resolved` and `solved`; distinguish `solved` (solution found/implemented) from `resolved` (dealt with conclusively); note that `resolve`/`resolved` can describe a conclusion reached even with an imperfect outcome; include at least one example for each participle.
  - Done when: the section exists and satisfies 4.1-4.4.
  - _Boundary: content/posts/2022-08-24-the-difference-between-solve-and-resolve.md_
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [x] 6. Verify rendered post, preservation, and lint
  - Commands: `pnpm build`, `pnpm lint:check`, `git diff --stat`
  - Inspect `dist/posts/2022-08-24-the-difference-between-solve-and-resolve.html`: direct answer precedes `Meanings`; comparison table renders as `<table>` with header + >= 3 data rows; examples cover `solve`, `resolve`, `solved`, `resolved`; "Resolved vs solved" heading, nuance, and examples present; no raw markdown pipes remain.
  - Confirm `git diff` shows only the post file and spec docs; existing `Meanings`/`More details`/`References` content intact; frontmatter and permalink unchanged; no other post modified.
  - Done when: `pnpm build` and `pnpm lint:check` exit 0 and all inspection checks pass.
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2_
