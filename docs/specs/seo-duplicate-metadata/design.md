# Design: seo-duplicate-metadata

## Boundary Commitments

- **Owns** the meta description of the home page, `/about`, the MariaDB/MySQL Docker post, and every `/projects/<slug>` page.
- **Owns** the document title of the two product landing pages (`/products/resume-cli`, `/products/skill-manager-cli`) where it currently collides with the matching project page.
- **Owns** the indexing policy for the thin per-category and per-year routes (`categories/<slug>`, `archives/<year>`): `noindex,follow` in `<head>` and exclusion from `sitemap.xml`.
- **Owns** one post-build verification entrypoint (`pnpm verify:titles`) that asserts site-wide title uniqueness, indexed-description uniqueness, and the category/archive indexing policy over `dist/`.

## Out of Boundary

- Site-level fallback description (`siteDescription`) and the home JSON-LD `WebSite.description`.
- Post content and every post title other than the MariaDB post's new description; the MariaDB post's `<title>` stays unchanged.
- Project page `title:` values and the project listing cards.
- Navigation labels (`navTitle`) and the landing-page bodies of the two product pages.
- The indexing policy for `/tags/*` and `/projects-by-tech/*` (kept as-is).
- Slugs, permalinks, canonical URLs, and the set of published routes.
- The theme package, RSS/llms generators, and sitemap structure.

## Allowed Dependencies

- Already installed only: `vitepress@2.0.0-alpha.16` (`transformHead`, `PageData`, `HeadConfig`), `@ansidev-oss/vitepress-theme-ansidev@1.4.0` (unchanged), Node built-ins (`node:fs`, `node:path`) in the verification script.
- No new package, no version bump, no `node_modules` patch, no theme fork.

## Revalidation Triggers

Revisit this design if any of these change:

1. A new project page is added without a summary paragraph — the title fallback would describe it with its title, and the checker would still pass but the quality would drop; authors should add `description:` or a summary.
2. VitePress changes `transformHead`'s `description`/`content` arguments or stops resolving `frontmatter.description` first.
3. A new listing taxonomy is added — it must be considered for `noindexPrefixes` and for the checker's sitemap assertion.
4. The theme starts rendering the product page's `title` in the nav or landing body — changing `title` would then become visible.
5. The project/`pages` title policy changes so that product and project pages are meant to share a title — then requirement 5 must be revisited.

## Requirements Traceability

| Req | Design element |
| --- | --- |
| 1 | `description:` frontmatter in `content/index.md`, `content/about.md`, and the MariaDB post |
| 2 | `transformHead` content-derived description for `frontmatter.type === 'project'`, with the project title as a non-empty fallback |
| 3 | Authored + derived descriptions are unique; `scripts/verify-titles.ts` asserts indexed-page description uniqueness |
| 4 | `transformHead` already copies `pageDescription` into `og:description` / `twitter:description`; asserted by the checker |
| 5 | Distinct `title:` in `content/products/{resume-cli,skill-manager-cli}.md`; `navTitle` and project titles untouched |
| 6 | `KNOWN_DUPLICATE_TITLES` removed; checker asserts indexed-page title uniqueness with no exemptions |
| 7 | `noindexPrefixes += 'categories/'` → robots meta in `transformHead` + sitemap filter |
| 8 | `noindexPrefixes += 'archives/'` → robots meta in `transformHead` + sitemap filter |
| 9 | `tags/` and `projects-by-tech/` prefixes untouched; only the two product titles change; artifacts still emitted |
| 10 | `scripts/verify-titles.ts` extended and run via `pnpm verify:titles`; `pnpm lint:check` must pass |

## Architecture

Three small changes and one checker extension; no new module.

### 1. Authored metadata — `content/index.md`, `content/about.md`, MariaDB post

Add one `description:` frontmatter line to each. `transformHead` already treats `frontmatter.description` as the first source, so these pages need no code path.

- Home: a sentence naming the blog and its author, distinct from the site fallback.
- `/about`: a sentence naming the author and what the page covers.
- MariaDB post: a one-sentence answer matching the code-only body (which has no `<p>` for `firstParagraph` to find).

### 2. Description derivation — `.vitepress/config.ts` (`transformHead`)

Extend the existing fallback chain so project pages derive a description from their own rendered content instead of inheriting `siteDescription`:

```ts
const isPost = frontmatter.type === 'post'
const isProject = frontmatter.type === 'project'
const pageDescription =
  (frontmatter.description as string | undefined) ||
  ((isPost || isProject) ? firstParagraph(content) : '') ||
  (isProject && typeof frontmatter.title === 'string' ? frontmatter.title : '') ||
  description ||
  siteDescription
```

- The middle branch reuses `firstParagraph`, so the project summary already authored before `<!-- more -->` becomes the description and no project file needs editing.
- The title fallback guarantees requirement 2.2 (no project page ever falls back to `siteDescription`) even for a future project with no paragraph.
- `frontmatter.description` still wins, so an author can override a weak summary per project.
- Every other page's resolution is unchanged: posts keep `firstParagraph`, noindex listing shells keep their frontmatter description, and anything undescribed still falls back to `siteDescription`.

`og:description` and `twitter:description` are already assigned from `pageDescription`, so requirement 4 needs no code change.

### 3. Indexing policy — `.vitepress/config.ts` (`noindexPrefixes`)

```ts
const noindexPrefixes = ['tags/', 'projects-by-tech/', 'categories/', 'archives/']
```

- The existing `isNoindex` predicate (used by both `transformHead` and `sitemap.transformItems`) then emits `noindex,follow` on `categories/<slug>.md` and `archives/<year>.md` and removes them from the sitemap.
- The trailing slash is required: `categories.md` and `archives.md` (the index shells) must stay indexable, matching the existing `/tags` vs `/tags/*` behaviour. `categories` without the slash would also match `categories.md` and regress requirement 7.3/8.3.
- No other change to `transformHead`, `sitemap.transformItems`, or the generators.

### 4. Product document titles — `content/products/*.md`

Change only `title:` on the two product landing pages; keep `navTitle:` and the project page `title:`.

- `content/products/resume-cli.md`: `title: Resume CLI — PDF and HTML resume generator`, `navTitle: Resume CLI` unchanged.
- `content/products/skill-manager-cli.md`: `title: skill-manager-cli — agent skills manager`, `navTitle: skill-manager-cli` unchanged.

The project pages keep `title: Resume CLI` / `title: skill-manager-cli`, so the project listing cards and their headings are unchanged. The two document titles now diverge and requirement 5 holds without touching the theme or the listing labels.

### 5. Verification — `scripts/verify-titles.ts` (modified)

Keep the script and the `pnpm verify:titles` entry. Remove `KNOWN_DUPLICATE_TITLES` and add:

1. **Site-wide title uniqueness** — already present after removing the exemption (requirement 6).
2. **Indexed-description uniqueness** — walk all pages, skip any page whose `robots` meta starts with `noindex`, read `<meta name="description">`, fail on duplicates (requirements 3, 4, 10.2). Also fail if an indexed page's description equals `siteDescription`, so a future undescribed page cannot silently join the group.
3. **Category/archive indexing** — for every `categories/*.html` and `archives/*.html` page except the index shells, require `robots === 'noindex,follow'`; parse `dist/sitemap.xml` `<loc>` values and fail if any `/categories/` or `/archives/` URL is present (requirements 7, 8, 10.3).
4. Keep the existing listing title-prefix, anchor, `<h1>`, badge, `og:title`, `twitter:title`, and listing-description assertions unchanged.

The script remains absolute (no baseline snapshot) and exits non-zero with a per-failure report.

## File Structure Plan

| File | Change | Responsibility |
| --- | --- | --- |
| `.vitepress/config.ts` | modified | Project description derivation in `transformHead`; `categories/` and `archives/` added to `noindexPrefixes` |
| `content/index.md` | modified | Home page `description:` frontmatter |
| `content/about.md` | modified | About page `description:` frontmatter |
| `content/posts/2019-09-28-how-to-change-character-set-and-collation-setting-mariadb-mysql-docker.md` | modified | MariaDB post `description:` frontmatter |
| `content/products/resume-cli.md` | modified | Distinct document `title:`; `navTitle` untouched |
| `content/products/skill-manager-cli.md` | modified | Distinct document `title:`; `navTitle` untouched |
| `scripts/verify-titles.ts` | modified | Remove title exemption; add indexed-description uniqueness and category/archive noindex/sitemap assertions |
| `package.json` | unchanged | `verify:titles` already exists |

Deliberately untouched: `content/projects/**`, `content/products/*` bodies and `navTitle`, `content/posts/**` other than MariaDB, `.vitepress/lib/terms.ts`, `loaders/**`, `.vitepress/theme/**`, `content/{categories,tags,archives,projects}.md` shells, and the RSS/llms generators.

## Contracts

**Description resolution** (`transformHead`): given `PageData` (`frontmatter`, rendered `content`), the resolved `description`, and the site fallback, the emitted `<meta name="description">` equals `frontmatter.description` when present; otherwise `firstParagraph(content)` for posts and projects; otherwise the project `title`; otherwise the resolved `description`; otherwise `siteDescription`. The emitted `og:description` and `twitter:description` equal that value exactly.

**Indexing predicate** (`isNoindex`): `true` when `relativePath` starts with `tags/`, `projects-by-tech/`, `categories/`, or `archives/`. Consumers: `transformHead` (robots meta) and `sitemap.transformItems` (URL filter). A path without the trailing slash (`categories.md`, `archives.md`) is not noindex.

**Product title contract**: product landing pages own their `title` (document title); project pages own their `title` (listing label). The two must not collide for `resume-cli` and `skill-manager-cli`; `navTitle` is independent of both.

**Verification contract**: `pnpm verify:titles` exits `0` only when, over a fresh `dist/`: no two indexed pages share a `<title>`; no two indexed pages share a `<meta name="description">`; every `categories/<slug>.html` and `archives/<year>.html` has `noindex,follow`; `sitemap.xml` contains no `categories/` or `archives/` URL; and every BLOG-7 listing assertion still holds.

## Testing Strategy

| Test | Verifies | How |
| --- | --- | --- |
| Fresh build | 1, 2, 4, 5, 9 | `pnpm build` completes and produces `dist/` |
| Metadata checker | 3, 4, 6, 7, 8, 10 | `pnpm verify:titles` — zero findings |
| Named-page descriptions | 1 | Read `dist/index.html`, `dist/about.html`, and the MariaDB post's `meta[name=description]`; each is non-empty, differs from `siteDescription`, and differs from every other indexed page |
| Project descriptions | 2 | Every `dist/projects/*.html` has a non-empty description; none equals `siteDescription`; no two match |
| Product/project titles | 5 | `dist/products/resume-cli.html` and `dist/projects/resume-cli.html` titles differ; `navTitle`/project listing labels unchanged; same for `skill-manager-cli` |
| Title uniqueness | 6 | Checker finds no duplicate indexed `<title>` and no exemption set remains in source |
| Category/archive policy | 7, 8 | `dist/categories/<slug>.html` and `dist/archives/<year>.html` carry `noindex,follow`; `dist/sitemap.xml` omits them; `dist/categories.html` and `dist/archives.html` remain indexable |
| Adjacent policy | 9 | `dist/tags/*` and `dist/projects-by-tech/*` still `noindex,follow` and absent from the sitemap; sitemap/RSS/llms still generated |
| Lint | 10 | `pnpm lint:check` (biome) exits clean |

## E2E Critical Flow

1. `pnpm build` in the issue worktree produces `dist/`.
2. `pnpm verify:titles` passes with no findings.
3. Confirm `dist/index.html`, `dist/about.html`, and the MariaDB post each carry a unique, non-fallback description; confirm every `dist/projects/*.html` description differs from the site fallback.
4. Confirm `dist/products/resume-cli.html` and `dist/projects/resume-cli.html` titles differ (same for `skill-manager-cli`), and that both product nav labels are unchanged.
5. Confirm `/categories/<slug>` and `/archives/<year>` carry `noindex,follow`, are absent from `dist/sitemap.xml`, and that `dist/categories.html` / `dist/archives.html` remain indexable.
6. Confirm `dist/tags/*` and `dist/projects-by-tech/*` are still `noindex,follow` and absent from the sitemap, and that `feed.rss`, `llms.txt`, and `llms-full.txt` are still produced.
7. `pnpm lint:check` exits clean.
