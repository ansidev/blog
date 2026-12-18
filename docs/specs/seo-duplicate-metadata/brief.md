# Brief: seo-duplicate-metadata

## Problem

The blog still emits duplicate SEO metadata. The issue's headline counts (38 duplicate titles / 41 duplicate descriptions) predate BLOG-7 (commit `3cc83f9`, "give listing pages distinct titles, metadata and headings"), which gave every listing route a unique title and description. A fresh build (`pnpm build`, 283 HTML pages, `<head>`-scoped extraction) now shows:

- **Duplicate descriptions — 24 pages** all use the site-level `siteDescription` verbatim: `index.html` (home), `about.html`, the MariaDB/MySQL Docker post, and all 21 `projects/*.html` pages. One description is shared by 24 unrelated URLs.
- **Duplicate titles — 2 pairs (4 pages)**: `Resume CLI | ansidev's blog` on `products/resume-cli.html` + `projects/resume-cli.html`, and `skill-manager-cli | ansidev's blog` on `products/skill-manager-cli.html` + `projects/skill-manager-cli.html`. Both are whitelisted in `scripts/verify-titles.ts` (`KNOWN_DUPLICATE_TITLES`) as out of BLOG-7's boundary.
- **Thin listing pages stay indexable**: `categories/<slug>` (36 pages) and `archives/<year>` (5 pages) carry no `robots` meta and are present in `sitemap.xml`. `tags/` (117 pages) and `projects-by-tech/` (39 pages) are already `noindex,follow` and excluded from the sitemap.

So the residue this spec must close is: three named pages with no unique description, 21 project pages inheriting the site description, and two thin listing families that should not be indexed.

## Current State

- `.vitepress/config.ts` resolves the meta description in `transformHead` as:
  `frontmatter.description || (isPost ? firstParagraph(content) : '') || description || siteDescription`.
  VitePress's `description` argument equals the site description for any page without a `description` frontmatter, so every non-post page without an explicit description inherits `siteDescription`.
- `content/index.md` has a unique `title` and `titleTemplate: false` but no `description` frontmatter → site description.
- `content/about.md` has `title: About me` but no `description` frontmatter → site description.
- `content/posts/2019-09-28-how-to-change-character-set-and-collation-setting-mariadb-mysql-docker.md` has no `description`, and its body opens with a fenced `shell` block; `firstParagraph(content)` finds no `<p>` and returns `''` → site description.
- `content/projects/*.md` (21 files, `type: project`) have no `description`; `isPost` is false, so `firstParagraph` is never consulted → site description. Each project still opens with a short, purpose-written summary before `<!-- more -->` (the project loader's `excerpt`).
- `noindexPrefixes = ['tags/', 'projects-by-tech/']` drives both `isNoindex` → `transformHead` (`noindex,follow`) and `sitemap.transformItems` (filter). `categories/` and `archives/` are absent. Because `isNoindex` uses `startsWith(prefix)`, the `categories.md` and `archives.md` index shells would keep indexing if the prefixes are added with a trailing slash.
- The two duplicate titles are authored in `content/products/{resume-cli,skill-manager-cli}.md` vs `content/projects/{resume-cli,skill-manager-cli}.md`.

## Desired Outcome

- Home, `/about`, and the MariaDB post each emit a unique, accurate `<meta name="description">` (and matching `og:description` / `twitter:description`). Their existing document titles are already distinct from every other page and stay unchanged; only the descriptions are missing.
- Every `projects/*` page emits a unique description, so no indexed page falls back to `siteDescription`.
- `categories/<slug>` and `archives/<year>` emit `<meta name="robots" content="noindex,follow">` and disappear from `sitemap.xml`, while remaining crawlable for link discovery.
- The two product/project title pairs are resolved with distinct authored titles, and `KNOWN_DUPLICATE_TITLES` is removed from `verify-titles.ts`.
- `pnpm build && pnpm verify:titles` and `pnpm lint:check` pass.

## Approach

**Chosen — authored `description` frontmatter for the named pages, content-derived descriptions for project pages, and two more `noindexPrefixes`.**

1. Add a `description:` frontmatter value to `content/index.md`, `content/about.md`, and the MariaDB post. Frontmatter is already the first description source in `transformHead`, so these three need no code change.
2. Give project pages unique descriptions without 21 hand-written fields: let `transformHead` use the project's own opening paragraph. Change the derivation branch from `isPost ? firstParagraph(content) : ''` to also accept `frontmatter.type === 'project'` (or any page with a leading `<p>`), falling back cleanly when a project has no paragraph. The summaries already exist before `<!-- more -->` and are exactly the intended excerpt.
3. Add `'categories/'` and `'archives/'` to `noindexPrefixes`. The existing predicate already feeds both the robots meta and the sitemap filter; the trailing slash keeps `categories.md` / `archives.md` (the index shells) indexed.
4. Resolve the two duplicate title pairs by giving the product landing pages and project detail pages distinct authored titles (e.g. keep the product name on `/products/*` and suffix the project page with a different descriptor), then remove `KNOWN_DUPLICATE_TITLES` from `verify-titles.ts` so the check cannot regress.
5. Verification: extend `scripts/verify-titles.ts` (or add a sibling script wired into `package.json`) to assert that no two non-noindex pages share a meta description and that `categories/` and `archives/` are absent from `sitemap.xml`.

**Rejected — global build-time "all metadata must be unique" plugin.** The surface is small and fully enumerable; VitePress hooks + frontmatter cover it without new machinery.

**Rejected — delete the `siteDescription` fallback.** It is a safety net for any future undescribed page; the fix is to describe the pages, not remove the fallback.

**Deferred — rewriting every project summary.** The existing first paragraphs are acceptable 1–2 sentence descriptions; only if a specific one truncates badly at 160 chars should it get an authored `description:`.

## Scope

- **In**: `description` frontmatter on home, about, and the MariaDB post; unique project-page descriptions (content-derived or authored); `categories/` and `archives/` in `noindexPrefixes`; resolving or documenting the two product/project title pairs; verification for duplicate descriptions and noindex/sitemap exclusion.
- **Out**: the site description string itself; titles/canonical URLs/slugs of any post other than the MariaDB description; sitemap hostname or format; theme package changes; new dependencies; restructuring listing routes.

## Boundary Candidates

- **Description policy** (`.vitepress/config.ts` `transformHead`) — the fallback chain and whether project pages derive from content.
- **Authored metadata** (`content/index.md`, `content/about.md`, MariaDB post, `content/projects/*.md`, `content/products/*.md`) — the actual strings.
- **Indexing policy** (`noindexPrefixes`) — which thin pages leave the index and sitemap.
- **Verification** (`scripts/verify-titles.ts` / `package.json`) — what "fixed" means in CI.

## Out of Boundary

- No change to `siteDescription`; it stays the site-wide fallback.
- No slug, permalink, or canonical-URL changes.
- No change to sitemap structure beyond the existing `isNoindex` filter.
- No theme fork, patch-package, or new dependency.
- No meta-description length policy beyond the existing 160-char `firstParagraph` cap.

## Upstream / Downstream

- **Upstream**: VitePress `transformHead` (`pageData`, `title`, `description`, `content`), `frontmatter`, and the theme's `defineWithDefaultThemeConfig` passthrough.
- **Downstream**: `og:description`, `twitter:description`, JSON-LD (`BlogPosting.description` for posts, `WebSite.description` for home), `sitemap.xml`, and the `verify-titles` CI gate.

## Existing Spec Touchpoints

- **Extends**: `docs/specs/listing-page-titles` — BLOG-7 fixed listing titles/descriptions, introduced `noindexPrefixes`, and added `scripts/verify-titles.ts`. This spec reuses all three and finishes the metadata cleanup on non-listing pages.
- **Adjacent**: `docs/specs/windows-ssh-herdr-post` — its post title/content must remain unchanged; its category/tag routes are affected only by the new noindex policy.

## Constraints

- `isNoindex` matches `relativePath.startsWith(prefix)`, so `categories/` covers `categories/<slug>.md` but not `categories.md`; the same applies to `archives/`. Do not add the prefixes without the trailing slash.
- `firstParagraph` strips HTML tags and truncates at 160 characters; project summaries must stay meaningful after truncation.
- `verify-titles.ts` currently checks titles and listing-page anchors only; the description check must be added there or in a new script, and it must skip `noindex` pages (their descriptions are intentionally not held to the uniqueness bar).
- `pnpm lint:check` (Biome) must pass; no suppression comments.
