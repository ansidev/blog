# Tasks: seo-duplicate-metadata

_Boundary: the meta description of the home page, `/about`, the MariaDB/MySQL Docker post and every `/projects/<slug>` page; the document title of the two product landing pages; the `noindex,follow` + sitemap policy of `categories/<slug>` and `archives/<year>`; and the post-build metadata checker._

_Out of boundary: the site fallback description, post titles other than the MariaDB description, project listing labels, `navTitle`, slugs/URLs, the theme package, and the RSS/llms generators._

_Allowed dependencies: already-installed packages only. No version bumps, no patching `node_modules`._

- [x] 1. Foundation
- [x] 1.1 Install dependencies and confirm a clean pre-change build
  - Commands: `pnpm install`, `pnpm build`
  - Done when: the build completes and `git status --porcelain` lists no tracked changes.
  - _Boundary: worktree_

- [x] 1.2 Capture the pre-change metadata baseline
  - Captured from the 1.1 build **before any content edit lands**.
  - Record in `docs/specs/seo-duplicate-metadata/baseline.md`: (a) a map of every `dist/**/*.html` to its head `<title>` and `meta[name=description]`; (b) the `siteDescription` fallback string; (c) the sorted `dist/sitemap.xml` `<loc>` set; (d) the ordered `dist/feed.rss` `<item><link>` values (never a hash — `feed@5` stamps a wall-clock `lastBuildDate`); (e) the `dist/llms.txt` and `dist/llms-full.txt` entry lists; (f) the head titles of every post, product page and the home page (including its absent site-title suffix); (g) the product `navTitle` values and the `/projects` card labels.
  - Done when: the baseline file exists with all seven sections populated and is committed with the spec.
  - _Boundary: baseline_
  - _Depends: 1.1_
  - _Covers requirements: 9_

- [x] 2. Authored descriptions for the named pages
- [x] 2.1 Give the home page its own description
  - File: `content/index.md`; add one `description:` frontmatter value that names the blog and its author and differs from the site fallback.
  - Done when: after running `pnpm build`, `dist/index.html`'s `meta[name=description]` is non-empty and is not the site fallback.
  - _Boundary: content/index.md_
  - _Covers requirements: 1_

- [x] 2.2 (P) Give the about page its own description
  - File: `content/about.md`; add one `description:` frontmatter value covering the author and what the page contains.
  - Done when: after running `pnpm build`, `dist/about.html`'s description is non-empty and is not the site fallback.
  - _Boundary: content/about.md_
  - _Covers requirements: 1_

- [x] 2.3 (P) Give the MariaDB post its own description
  - File: `content/posts/2019-09-28-how-to-change-character-set-and-collation-setting-mariadb-mysql-docker.md`; add one `description:` frontmatter value that states what the post does.
  - Done when: after running `pnpm build`, the post's description is non-empty and is not the site fallback (the body is code-only, so `firstParagraph` cannot supply one).
  - _Boundary: the MariaDB post_
  - _Covers requirements: 1_

- [x] 3. Derived project descriptions
- [x] 3.1 Derive project descriptions from project content
  - File: `.vitepress/config.ts` `transformHead`; extend the fallback chain so `frontmatter.type === 'project'` uses `firstParagraph(content)` and falls back to the project `title` before the site description.
  - Done when: after running `pnpm build`, every `dist/projects/*.html` has a non-empty description, none equals the site fallback, and no two are identical.
  - Note: summaries stay short (`My personal blog.`, `JSON Formatter CLI`); an authored `description:` frontmatter on a project overrides the derived value when a summary needs improving.
  - _Boundary: .vitepress/config.ts_
  - _Covers requirements: 2_

- [x] 4. Distinct product document titles
- [x] 4.1 (P) Give the Resume CLI product page a distinct title
  - File: `content/products/resume-cli.md`; change only `title:` to a product descriptor; keep `navTitle: Resume CLI` and the project page title unchanged.
  - Done when: after running `pnpm build`, `dist/products/resume-cli.html` and `dist/projects/resume-cli.html` document titles differ.
  - _Boundary: content/products/resume-cli.md_
  - _Covers requirements: 5_

- [x] 4.2 (P) Give the skill-manager-cli product page a distinct title
  - File: `content/products/skill-manager-cli.md`; change only `title:` to a product descriptor; keep `navTitle: skill-manager-cli` and the project page title unchanged.
  - Done when: after running `pnpm build`, the two `skill-manager-cli` pages' document titles differ.
  - _Boundary: content/products/skill-manager-cli.md_
  - _Covers requirements: 5_

- [x] 5. Category and archive indexing policy
- [x] 5.1 Add category and archive prefixes to the indexing policy
  - File: `.vitepress/config.ts` `noindexPrefixes`; append `'categories/'` and `'archives/'` (trailing slash required so the index shells stay indexable).
  - Done when: after running `pnpm build`, every `dist/categories/<slug>.html` and `dist/archives/<year>.html` carries `noindex,follow`, neither appears in `dist/sitemap.xml`, and `dist/categories.html` / `dist/archives.html` remain indexable.
  - _Boundary: .vitepress/config.ts_
  - _Covers requirements: 7, 8_

- [x] 6. Extend the metadata checker
- [x] 6.1 Remove the title exemption and assert indexed title uniqueness
  - File: `scripts/verify-titles.ts`; delete `KNOWN_DUPLICATE_TITLES` and its filter, and scope the duplicate check to pages whose robots meta does not start with `noindex` (requirement 6); no indexed page is exempt.
  - Done when: a scratch build with two identical indexed titles makes `pnpm verify:titles` exit non-zero (verified once by temporarily duplicating a title, then reverting), and the real build passes.
  - _Boundary: scripts/verify-titles.ts_
  - _Covers requirements: 6, 10_

- [x] 6.2 Assert indexed-description uniqueness and social-description parity
  - File: `scripts/verify-titles.ts`; for every page whose robots meta does not start with `noindex`, read `meta[name=description]`, fail on duplicates or on the `siteDescription` string (defined once in the script, matching `.vitepress/config.ts`), and assert `og:description` and `twitter:description` equal it.
  - Done when: `pnpm verify:titles` fails if two indexed pages share a description, if an indexed page uses the site fallback, or if a social description differs.
  - _Boundary: scripts/verify-titles.ts_
  - _Covers requirements: 3, 4, 10_

- [x] 6.3 Assert category/archive noindex and sitemap exclusion
  - File: `scripts/verify-titles.ts`; require `noindex,follow` on `categories/<slug>.html` and `archives/<year>.html`; parse `dist/sitemap.xml` and fail on any `/categories/` or `/archives/` `<loc>`.
  - Done when: `pnpm verify:titles` fails on a missing noindex or a category/archive sitemap entry.
  - _Boundary: scripts/verify-titles.ts_
  - _Covers requirements: 7, 8, 10_

- [x] 7. Validation
- [x] 7.1 Build and run the checker
  - Commands: `pnpm build`, `pnpm verify:titles`
  - Done when: the checker exits 0 with no findings.
  - _Covers requirements: 1, 2, 3, 4, 5, 6, 7, 8_

- [x] 7.2 Confirm the named pages and the product/project pairs
  - Checks: `dist/index.html`, `dist/about.html` and the MariaDB post each have a non-empty description that differs from the baseline site fallback and is pairwise distinct; `dist/products/resume-cli.html` and `dist/projects/resume-cli.html` titles differ (same for `skill-manager-cli`); the product `navTitle` values and the project listing labels equal the baseline.
  - Done when: every assertion passes against the baseline from 1.2.
  - _Covers requirements: 1, 2, 5_

- [x] 7.3 Confirm preservation and artifact entry sets against the baseline
  - Checks: `git diff --name-only -- . ':(exclude)docs/specs/**'` matches the design file plan; `dist/tags/*` and `dist/projects-by-tech/*` are still `noindex,follow` and absent from the sitemap; the `dist/sitemap.xml` `<loc>` set equals the baseline set minus `/categories/*` and `/archives/*`; the `feed.rss`, `llms.txt` and `llms-full.txt` entry sets equal the baseline; post titles other than MariaDB and the two product pairs equal the baseline; `dist/index.html` keeps its exact baseline `<title>` (no site-title suffix).
  - Done when: every comparison passes with no unintended change.
  - _Covers requirements: 9_

- [x] 7.4 Lint
  - Command: `pnpm lint:check`
  - Done when: biome reports no findings.
  - _Covers requirements: 10_
