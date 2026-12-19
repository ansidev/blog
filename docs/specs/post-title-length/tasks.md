# Tasks: post-title-length

_Two responsibility boundaries: content (`content/posts/*.md`) and tooling (`scripts/verify-titles.ts` + deploy workflow). Tasks 1 and 2 are parallel-safe (disjoint files); task 3 follows task 2; task 4 validates all._

- [x] 1. (P) Bring every over-budget post title within budget
  - In each file listed in the Title Rewrite Map in `design.md` (28 on this branch's base plus the English macOS twin added on current main), replace only the `title:` frontmatter line with the approved new title.
  - Keep each file's name, slug, body, headings, excerpt, tags, categories and date unchanged.
  - Keep every new authored title at or below 43 characters so the rendered title stays at or below 60 with the site suffix.
  - Done when: `grep "^title:"` over the over-budget files shows the new titles and `git diff --stat` touches only those `title:` lines.
  - _Boundary: PostTitleContent_
  - _Requirements: 1.1, 1.2, 1.4, 1.5, 2.1, 2.2, 3.2, 4.1, 4.2, 4.4_

## Implementation Notes

- Task 1: 29 over-budget posts (branch rebased to main `05c866c`, which includes the English macOS twin). Only `title:` frontmatter lines changed; rendered titles verified ≤60 decoded, metadata parity intact, and all 28 unchanged post titles byte-identical. `&` renders as `&amp;` in raw HTML, so the verifier must decode HTML entities before counting characters (task 2).
- Task 2: added post-page assertions (decoded code-point length ≤60, non-empty, not bare site title) and a post-page count in the report. Negative tests confirmed exit 1 with the post path for over-budget, empty and bare titles; clean build and `pnpm lint:check` pass.
- Task 3: added `Verify post titles` step between `Build` and `Deploy` in `.github/workflows/deploy_to_netlify.yaml`, running `pnpm verify:titles` with `node scripts/verify-titles.ts` fallback. YAML parsed and step order confirmed.
- Task 4: `pnpm build`, `pnpm verify:titles` (201 listing / 57 post / 86 indexed / 284 total) and `pnpm lint:check` all pass. Preservation: identical 284 page paths, 0 non-post title diffs, all 28 unchanged post titles byte-identical, og:title/twitter:title parity on all 29 rewritten posts. Smoke: preview served `/` and a rewritten post with HTTP 200.

- [x] 2. (P) Add post-title assertions to the title verifier
  - In `scripts/verify-titles.ts`, after the listing-page assertions, select built pages whose path starts with `posts/`.
  - Fail when a post document title is empty, equals the bare site title, or exceeds 60 characters counted as code points.
  - Preserve the existing listing-page assertions and the build-wide duplicate-title check.
  - Done when: `pnpm verify:titles` exits 0 on a correct build, and temporarily lengthening one title past the budget makes it exit non-zero and name that post file.
  - _Boundary: TitleVerifier_
  - _Requirements: 1.3, 3.1, 3.3, 5.1, 5.2, 5.3, 5.4_

- [x] 3. Gate deployment on the title verifier
  - Add a verification step between `Build` and `Deploy` in `.github/workflows/deploy_to_netlify.yaml` that runs `pnpm verify:titles` (fallback: `node scripts/verify-titles.ts`).
  - Done when: the workflow defines the step after Build and before Deploy, so a failing verifier fails the job and no deploy runs.
  - _Depends: 2_
  - _Boundary: DeployWorkflow_
  - _Requirements: 5.5_

- [x] 4. Verify build, guard, lint and preservation
  - Run `pnpm build` then `pnpm verify:titles`; both must succeed with no findings.
  - Run `pnpm lint:check`; it must pass.
  - Spot-check a rewritten post for `og:title` and `twitter:title` parity with the document title.
  - Confirm unchanged post titles and all listing/about/product/project titles are byte-identical, and that no slug or URL changed.
  - Done when: every command exits 0 and the verification report lists pages verified with zero findings.
  - _Depends: 1, 2, 3_
  - _Requirements: 1.1, 3.1, 4.3, 5.3, 5.4_
