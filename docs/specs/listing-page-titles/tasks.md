# Tasks: listing-page-titles

_Boundary: the document title, meta description and social metadata of the eight generated listing route shapes (`/categories`, `/categories/<slug>`, `/tags`, `/tags/<slug>`, `/archives`, `/archives/<year>`, `/projects`, `/projects-by-tech/<slug>`); the server-rendered `<h1>` of `/categories/<slug>` and `/tags/<slug>`; and the canonical term spelling shown in listings._

_Out of boundary: theme package internals, post/product content, indexing policy, and the sitemap/RSS/llms generators._

_Allowed dependencies: already-installed packages only. No version bumps, no patching `node_modules`._

- [ ] 1.1 Install workspace dependencies in this worktree
  - Command: `pnpm install`
  - Done when: `pnpm build` can start (dependencies resolvable from the worktree).
  - _Boundary: worktree_

- [ ] 1.2 Capture the pre-change baseline into `docs/specs/listing-page-titles/baseline.md`
  - Run `pnpm build`, then record in that file:
    (a) a map of every `dist/**/*.html` to its head `<title>`;
    (b) the sorted list of generated routes;
    (c) sha256 of `dist/sitemap.xml`, `dist/llms.txt`, `dist/llms-full.txt`;
    (d) for `dist/feed.rss`, the ordered list of `<item>` `<link>`/`<guid>`/`<title>` values only — **never** a hash, because `feed@5` stamps a wall-clock `<lastBuildDate>`;
    (e) sha256 of each `dist/projects-by-tech/*.html` body with the `<head>` block removed.
  - Done when: `baseline.md` exists with all five sections populated and is committed with the spec so later sessions can diff against it.
  - _Boundary: baseline_
  - _Covers requirements: 7, 10_

- [ ] 2.1 Create the canonical term module
  - Files: **create** `.vitepress/lib/` directory and `.vitepress/lib/terms.ts`, exporting `preferDisplayName(candidate, current)`, `useCanonicalTerms(pattern, key): Map<string, string>` and `useTermRoutes(pattern, key)` per the design's contract (non-all-lower-case spelling wins; otherwise lexicographic; one `{ slug, name }` per slug, `name` never empty).
  - Done when: from the repo root, `node --input-type=module -e "const m = await import('./.vitepress/lib/terms.ts'); console.log([...m.useCanonicalTerms('content/posts/**/!(index).md','tags')].length)"` reports one name per slug, the tags map resolves `ssh`→`SSH`, `makefile`→`Makefile`, `thong-bao`→`Thông báo`, and every `paths()` entry carries a non-empty `name`. Fallback if the import fails: confirm the same values from the built pages in 8.1.
  - _Boundary: .vitepress/lib/terms.ts_
  - _Covers requirements: 3, 4_

- [ ] 3.1 Categories routes carry the display name
  - File: `content/categories/[slug].paths.ts` → `useTermRoutes('content/posts/**/!(index).md', 'categories')`
  - Done when: `node --input-type=module -e "const m = await import('./content/categories/[slug].paths.ts'); console.log(m.default.paths().length)"` prints 36 and each entry has a slug plus a non-empty name. Fallback: after 8.1, `dist/categories/` holds 36 pages whose `<h1>` matches the name in their title.
  - _Boundary: content/categories/[slug].paths.ts_
  - _Depends: 2.1_
  - _Covers requirements: 2, 4_

- [ ] 3.2 Tags routes carry the display name (P)
  - File: `content/tags/[slug].paths.ts` → `useTermRoutes('content/posts/**/!(index).md', 'tags')`
  - Done when: the same probe prints 117 entries and exactly one entry has slug `ssh`. Fallback: after 8.1, `dist/tags/` holds 117 pages including exactly one `ssh.html`.
  - _Boundary: content/tags/[slug].paths.ts_
  - _Depends: 2.1_
  - _Covers requirements: 2, 4_

- [ ] 3.3 Projects-by-tech routes carry the display name (P)
  - File: `content/projects-by-tech/[slug].paths.ts` → `useTermRoutes('content/projects/**/!(index).md', 'techs')`
  - Done when: the same probe prints 39 entries, each with a slug plus a non-empty name. Fallback: after 8.1, `dist/projects-by-tech/` holds 39 pages.
  - _Boundary: content/projects-by-tech/[slug].paths.ts_
  - _Depends: 2.1_
  - _Covers requirements: 2, 4_

- [ ] 4.1 Give the four listing index shells a title and description (P)
  - Files: `content/categories.md` (`Categories` / `Browse posts by category on ansidev's blog.`), `content/tags.md` (`Tags` / `Browse posts by tag on ansidev's blog.`), `content/archives.md` (`Archives` / `Browse posts by publication year on ansidev's blog.`), `content/projects.md` (`Projects` / `Side projects and open-source tools built by ansidev.`).
  - Done when: `git diff --stat` shows those four files changed only by two added frontmatter lines each, with no change to `layout: home`, the script block, or the component usage.
  - _Boundary: the four listing index shells_
  - _Covers requirements: 1, 6_

- [ ] 4.2 Add the title/description hook
  - File: `.vitepress/config.ts` — a `dynamicListingRoutes` table plus a `transformPageData` hook: match `pageData.relativePath` against slug-segment patterns only, skip any page with a non-empty `frontmatter.title`, read `params.name` (archives use `params.slug`), and return `{ title, description }` with `Category: ` / `Tag: ` / `Archives: ` / `Projects: ` prefixes.
  - Done when: a build shows `/categories/go` with document title `Category: Go | ansidev's blog` and a matching `og:title`, and the eight listing pages carry pairwise-distinct `og:description` values.
  - _Boundary: .vitepress/config.ts_
  - _Depends: 2.1, 3.1, 3.2, 3.3_
  - _Covers requirements: 2, 6, 7_

- [ ] 5.1 Derive the category page heading from route params
  - File: `content/categories/[slug].md` — drop the side-effecting `ref` assignment inside the computed, read `params.name`, pass it to `<PostsPage :title="…">`; leave `useSlugFilter(params.value?.slug)` untouched.
  - Done when: after a build, `dist/categories/go.html` `<h1>` text equals `Go` and `dist/categories/thong-bao.html` `<h1>` equals `Thông báo`.
  - _Boundary: content/categories/[slug].md_
  - _Depends: 3.1_
  - _Covers requirements: 5_

- [ ] 5.2 Derive the tag page heading from route params (P)
  - File: `content/tags/[slug].md` — same change as 5.1.
  - Done when: after a build, `dist/tags/unbuffered-channel.html` `<h1>` equals `unbuffered channel` and `dist/tags/ssh.html` `<h1>` equals `SSH`.
  - _Boundary: content/tags/[slug].md_
  - _Depends: 3.2_
  - _Covers requirements: 5_

- [ ] 6.1 Canonicalize terms in post listings (P)
  - File: `loaders/post.data.ts` — map each `categories` and `tags` value through the canonical map (`canonical.get(useSlug(value)) ?? value`).
  - Done when: built `dist/tags.html` contains exactly one `SSH` badge and no `ssh` badge, one `Makefile` badge and no `makefile` badge, and `dist/categories.html` contains `Thông báo` and no `thong-bao`.
  - _Boundary: loaders/post.data.ts_
  - _Depends: 2.1_
  - _Covers requirements: 3, 4_

- [ ] 6.2 Canonicalize techs in project listings (P)
  - File: `loaders/project.data.ts` — same canonical mapping for `techs`.
  - Done when: every `dist/projects-by-tech/*.html` body is unchanged against `baseline.md` once the `<head>` block and the `__VP_HASH_MAP__` script are masked — techs have zero slug collisions, so this must be a visual no-op.
  - _Boundary: loaders/project.data.ts_
  - _Depends: 2.1_
  - _Covers requirements: 3, 4_

- [ ] 7.1 Post-build checker: titles, prefixes, anchors, length
  - Files: **create** `scripts/` and `scripts/verify-titles.ts`.
  - Assertions: extract only the **first** `<title>` inside `<head>` (never the SVG `<title>RSS</title>`); no duplicate document titles; only `dist/index.html` carries the bare site title; each of the eight listing shapes carries its expected prefix and a non-empty name; anchors resolve — `dist/categories/macos.html` → `Category: macOS`, `dist/categories/thong-bao.html` → `Category: Thông báo`, `dist/projects-by-tech/c-sharp.html` → `Projects: C#`, `dist/tags/ssh.html` → `Tag: SSH`, `dist/tags/makefile.html` → `Tag: Makefile`; every title ≤ 60 characters.
  - Done when: the script runs against a fresh `dist/`, prints a per-failure report, and exits non-zero when any assertion fails.
  - _Boundary: scripts/verify-titles.ts_
  - _Covers requirements: 1, 2, 3, 8, 9_

- [ ] 7.2 Checker: social metadata parity
  - File: `scripts/verify-titles.ts` — assert `og:title` and `twitter:title` equal the document title on every page, and that `og:description` values are pairwise distinct across the eight listing pages.
  - Done when: the added assertions run under the same exit-code contract as 7.1.
  - _Boundary: scripts/verify-titles.ts_
  - _Depends: 7.1_
  - _Covers requirements: 6_

- [ ] 7.3 Checker: headings and one-entry-per-term listings
  - File: `scripts/verify-titles.ts` — assert every `dist/categories/*.html` and `dist/tags/*.html` has an `<h1>` equal to the name portion of its title, and that the index pages list one entry per term (`SSH` once and no `ssh`; `Makefile` once and no `makefile`).
  - Done when: the added assertions run under the same exit-code contract as 7.1.
  - _Boundary: scripts/verify-titles.ts_
  - _Depends: 7.1_
  - _Covers requirements: 3, 4, 5_

- [ ] 7.4 Wire the checker into package scripts
  - File: `package.json` — add `"verify:titles": "node scripts/verify-titles.ts"` (Node 26 runs `.ts` via built-in type stripping; no new dependency, and biome's `**/*.ts` include covers the file).
  - Done when: `pnpm verify:titles` runs the checker against `dist/`.
  - _Boundary: package.json_
  - _Depends: 7.1_
  - _Covers requirements: 8_

- [ ] 8.1 Build and run the checker
  - Commands: `pnpm build` then `pnpm verify:titles`
  - Done when: the checker exits 0 with no findings.
  - _Covers requirements: 1, 2, 5, 6, 8, 9_

- [ ] 8.2 Spot-check the built pages
  - Pages: `/categories`, `/categories/go`, `/categories/macos`, `/tags`, `/tags/unbuffered-channel`, `/archives`, `/archives/2022`, `/projects`, `/projects-by-tech/c-sharp`
  - Done when: each page's title, `og:title`, `twitter:title` and (where applicable) `<h1>` read as specified.
  - _Covers requirements: 2, 3, 5_

- [ ] 8.3 Diff against the baseline
  - Compare with `docs/specs/listing-page-titles/baseline.md`: authored titles unchanged for every non-listing page; the built route set identical; `sitemap.xml`, `llms.txt`, `llms-full.txt` byte-identical; `feed.rss` identical entry-for-entry with `<lastBuildDate>` ignored.
  - Done when: every comparison is recorded as unchanged.
  - _Covers requirements: 4, 7, 10_

- [ ] 8.4 Confirm the indexing policy and untouched pages
  - Check: `noindex,follow` still present on every `dist/tags/*.html` and `dist/projects-by-tech/*.html`; projects-by-tech bodies still match the baseline once `<head>` and `__VP_HASH_MAP__` are masked.
  - Done when: both checks pass with no exceptions.
  - _Covers requirements: 10_

- [ ] 8.5 Lint
  - Command: `pnpm lint:check`
  - Done when: biome reports no findings on the changed sources, including `scripts/verify-titles.ts`.
  - _Covers requirements: 10_
