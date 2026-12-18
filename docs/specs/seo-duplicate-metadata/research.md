# Research Log: seo-duplicate-metadata

## Summary

Extension work on the existing VitePress 2.0.0-alpha.16 blog, continuing `docs/specs/listing-page-titles` (BLOG-7). Discovery was code-reading plus a head-scoped build-artifact scan, not web research. No new dependency is introduced. Findings below are verified against the checked-in source, a fresh `pnpm build` in this worktree, and the installed packages.

Guidance consulted: `kiro-spec-design` `rules/design-principles.md` and `rules/design-review-gate.md` (boundary-first, numeric traceability, concrete file plan, no implementation leakage). The repo has no `docs/steering/` and no `docs/settings/templates/`, so the established `docs/specs/listing-page-titles/` documents are the structural reference.

## Research Log

### Duplicate metadata measured on a fresh build (critical)

`pnpm build` produces 283 HTML pages. Extracting the first `<title>` and `<meta name="description">` **inside `<head>`** gives:

- Duplicate descriptions: **1 group, 24 pages** — the exact `siteDescription` string on `index.html`, `about.html`, the MariaDB post, and all 21 `projects/*.html` pages.
- Duplicate titles: **2 groups, 4 pages** — `Resume CLI | ansidev's blog` on `products/resume-cli.html` + `projects/resume-cli.html`, and `skill-manager-cli | ansidev's blog` on the two matching pages. Both stems are in `KNOWN_DUPLICATE_TITLES` in `scripts/verify-titles.ts`.
- Indexable thin pages: `categories/<slug>` (36 pages) and `archives/<year>` (5 pages) have **no** robots meta and **are** in `dist/sitemap.xml`. `tags/*` (117) and `projects-by-tech/*` (39) are already `noindex,follow`; `dist/sitemap.xml` contains 0 `tags/` and 0 `projects-by-tech/` URLs, proving the existing filter works on the sitemap's relative `<loc>` values.

The issue's headline counts (38 / 41) predate BLOG-7, which fixed the listing routes.

### Description fallback chain (critical, verified)

`.vitepress/config.ts` `transformHead`:

```ts
const pageDescription =
  (frontmatter.description as string | undefined) ||
  (isPost ? firstParagraph(content) : '') ||
  description ||
  siteDescription
```

`description` is VitePress's resolved page description; for a page without `description` frontmatter it equals the site description. Therefore every non-post page without explicit `description` frontmatter (home, about, every project) inherits `siteDescription`, and the MariaDB post inherits it because its body opens with a fenced `shell` block so `firstParagraph(content)` returns `''`.

`firstParagraph(html, max = 160)` matches the first `<p>`, strips tags and the five common HTML entities, and truncates to 160 chars.

### Project content has usable, unique summaries (verified)

Extracting each `content/projects/*.md` first paragraph (before `<!-- more -->`) yields **21 distinct** strings; none collide. Two summaries hit the 160-char cap (`herdr-*` plugins) and remain meaningful. The three `ansidev-dot-xyz-v*` summaries are short (`My personal blog.` etc.) but unique; frontmatter `description` remains an override if a summary ever needs improving.

### `noindexPrefixes` is dual-purpose (verified)

```ts
const noindexPrefixes = ['tags/', 'projects-by-tech/']
const isNoindex = (relativePath: string) => noindexPrefixes.some((prefix) => relativePath.startsWith(prefix))
```

`isNoindex` is used twice: `transformHead` emits `['meta', { name: 'robots', content: 'noindex,follow' }]`, and `sitemap.transformItems` filters `!isNoindex(item.url)`. Because it uses `startsWith`, adding `'categories/'` and `'archives/'` hits the dynamic sub-pages (`categories/<slug>.md`, `archives/<year>.md`) but **not** the index shells `categories.md` / `archives.md`, which lack the trailing slash. That preserves the existing `/categories` and `/archives` indexability (mirroring `/tags` vs `/tags/*`).

### Product page `title` feeds only head metadata (verified)

`content/products/{resume-cli,skill-manager-cli}.md` are `home: true, layout: home` shells whose body is a single custom landing component (`<ResumeCliLanding />` / `<SkillManagerCliLanding />`). `title:` is the document-title source; `navTitle:` is the visible navigation label; the body does not render `title`. Changing `title:` therefore fixes the duplicate `<title>`/`og:title` without changing the nav label or the landing page, and the project page keeps its `title:` (used by the project listing card).

`og:title` and `twitter:title` are emitted by `transformHead` from the resolved `title`, which already includes the ` | ansidev's blog` suffix (verified: `dist/about.html` has both equal to `About me | ansidev's blog`). So social title parity needs no change.

### Existing verification script already covers listing metadata (verified)

`scripts/verify-titles.ts` (added by BLOG-7) already:
- extracts the first `<head>` `<title>` and the first `og:title`, `twitter:title`, `og:description`;
- asserts listing-page title prefixes (≤ 60 chars), anchors, non-empty `<h1>` for categories/tags, one badge per term, and **listing-page description uniqueness** (via `og:description`);
- asserts build-wide title uniqueness with the `KNOWN_DUPLICATE_TITLES` exemption.

It does **not** read `sitemap.xml`, does not check `meta[name=description]` site-wide, and does not assert category/archive noindex. Requirements 3 and 10 therefore extend this one script rather than create a second checker.

### Build artifact stability

The BLOG-7 research log notes that `feed.rss` and every HTML body churn per build (wall-clock `lastBuildDate`, inlined `__VP_HASH_MAP__`). This feature changes metadata only, so verification compares head-scoped metadata and entry sets, not bytes. `dist/sitemap.xml`, `dist/llms.txt` and `dist/llms-full.txt` are stable apart from the category/archive URL removals this feature intends.

## Architecture / Approach Evaluation

| Option | Verdict |
| --- | --- |
| Authored `description:` frontmatter for all 21 project pages | Works but duplicates each project's own opening paragraph 21 times and must be repeated for every future project |
| Derive project descriptions from content in `transformHead` | **Chosen** — the summaries already exist, are unique, and future projects inherit the behaviour; frontmatter remains an explicit override |
| New `scripts/verify-metadata.ts` | Splits title and description checks across two commands and duplicates page walking; extend `verify-titles.ts` instead |
| Make `categories.md` / `archives.md` shells noindex too | Broader than the issue ("thin category and archive pages") and inconsistent with the existing `/tags` shell, which stays indexable |

## Synthesis Outcomes

- **Generalization**: one description-derivation branch in `transformHead` covers posts and projects; no per-project content edits.
- **Build vs adopt**: reuse VitePress `transformHead` + the existing `noindexPrefixes` seam; no new modules, no new dependencies.
- **Simplification**: the two duplicate titles are resolved by editing the two product `title:` strings; no listing-label plumbing or theme change is needed.
- **Deliberate exclusion**: post descriptions other than MariaDB, slug/permalink changes, and the site fallback description itself.
- **Verification**: extend the one post-build checker; its assertions are absolute (no baseline snapshot needed).
