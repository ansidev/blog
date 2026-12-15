# Design: listing-page-titles

## Boundary Commitments

- **Owns** the document title and meta description of the eight generated listing route shapes: `/categories`, `/categories/<slug>`, `/tags`, `/tags/<slug>`, `/archives`, `/archives/<year>`, `/projects`, `/projects-by-tech/<slug>`.
- **Owns** the route-parameter contract for dynamic listing routes (`{ slug, name }`) and the canonical term-name resolution (slug → display spelling) that feeds it.
- **Owns** the server-rendered `<h1>` of `/categories/<slug>` and `/tags/<slug>`.
- **Owns** one post-build verification entrypoint that asserts the title, metadata, and heading criteria over `dist/`.

## Out of Boundary

- Theme package internals: `ProjectsPage.vue`'s `<h1>` text (`My projects`) and any i18n message bundle. `/projects-by-tech/<slug>` gets a correct `<title>`/`og:title` but keeps its current heading.
- Post, `/about`, `/products/*` and home-page title text.
- Listing route slugs and URLs; the set of published routes.
- Term content in posts/project frontmatter (spellings are adopted, never rewritten).
- Indexing policy (`noindexPrefixes`) and the sitemap/RSS/llms generators.
- SEO copywriting: descriptions are generated from a fixed per-route template, not authored per term.

## Allowed Dependencies

- Already-installed only: `vitepress@2.0.0-alpha.16` (`transformPageData`, `PageData`, `HeadConfig`), `@ansidev-oss/vitepress-theme-ansidev@1.4.0` (`useMarkdownFrontmatter`, `useSlug`, `useSlugFilter`, `useArchiveRoute`), Node built-ins in the verification script, `vue` (already pulled in by VitePress).
- No new package, no version bump, no patch of `node_modules`, no fork of the theme.

## Revalidation Triggers

Revisit this design if any of these change:

1. The theme is upgraded and `Page.vue`/`PostsPage.vue`/`ProjectsPage.vue` change how `title` is rendered — the deferred `/projects-by-tech` heading fix may become possible.
2. VitePress changes `createTitle` (suffix policy) or stops exposing `params` to `transformPageData`.
3. A new taxonomy route is added — it must go through `useTermRoutes`, not a bespoke `.paths.ts`.
4. Authors start writing `title:` frontmatter into a dynamic listing template — the guard in `transformPageData` must then prefer the authored value.

## Requirements Traceability

| Req | Design element |
| --- | --- |
| 1 | `title:` frontmatter in `content/{categories,tags,archives,projects}.md` |
| 2 | `transformPageData` listing-route table in `.vitepress/config.ts`; `params.name` from `useTermRoutes` |
| 3 | `useCanonicalTerms` (authored spelling wins over slug) + `canonicalizeTerms` in loaders |
| 4 | `useTermRoutes` slug-keyed map (one route per slug) + loader canonicalization; slugs untouched |
| 5 | `params.name` fed to `<PostsPage :title>` in `content/{categories,tags}/[slug].md` |
| 6 | `transformPageData` sets `title` + `description`; `transformHead` already forwards both into `og:*`/`twitter:*` |
| 7 | Route-shaped matching in `transformPageData` (no authored-title pages match); no frontmatter added to posts |
| 8 | Prefix templates (`Category: `, `Tag: `, `Archives: `, `Projects: `) are short by construction; asserted at ≤ 60 chars by the checker |
| 9 | Distinct prefix + unique term display names; asserted build-wide by the checker |
| 10 | Untouched `noindexPrefixes`, sitemap/RSS/llms code paths; `pnpm lint:check` must pass |

## Architecture

Four cooperating pieces, each with one responsibility.

### 1. Term canonicalization — `.vitepress/lib/terms.ts` (new)

Build-time module built on the theme's Node composables.

```ts
export type TermRoute = { params: { slug: string; name: string } }

// Later spelling wins only when it is "more authored": a spelling that is not
// entirely lower-case beats an all-lower-case one; otherwise the
// lexicographically smaller wins. Deterministic for a given content set.
export const preferDisplayName = (candidate: string, current: string): string

export const useCanonicalTerms = (pattern: string | string[], key: string): Map<string, string>

export const useTermRoutes = (pattern: string | string[], key: string): { paths(): TermRoute[] }
```

- `useCanonicalTerms` reads frontmatter with `useMarkdownFrontmatter(pattern)`, keeps only `string` entries of `frontmatter[key]` array values, slugs each with `useSlug()`, and folds colliding spellings through `preferDisplayName`. Insertion order is the glob order; the map is keyed by slug so each slug appears exactly once.
- `useTermRoutes` is the drop-in replacement for `useMarkdownFrontmatterRoute` in the blog: it returns `{ params: { slug, name } }` per slug.
- Resolution rule: `SSH` beats `ssh` and `Makefile` beats `makefile` — the all-lower-case spelling loses. These are the two live collisions in current content; both must be exercised by the implementation's own check.

### 2. Route generation — the three `.paths.ts` files (modified)

`content/categories/[slug].paths.ts`, `content/tags/[slug].paths.ts` and `content/projects-by-tech/[slug].paths.ts` become one line each:

```ts
export default useTermRoutes('content/posts/**/!(index).md', 'categories')
```

`content/archives/[slug].paths.ts` is **not** modified: `useArchiveRoute` already emits `{ params: { slug: year } }` and the display name of a year route equals its slug.

### 3. Title + description policy — `.vitepress/config.ts` (modified)

A declarative table drives one hook; no route knowledge leaks elsewhere.

```ts
type DynamicListingRoute = {
  readonly pattern: RegExp                 // matched against pageData.relativePath
  readonly title: (params: Record<string, any>) => string | undefined
  readonly description: (params: Record<string, any>) => string | undefined
}

const dynamicListingRoutes: readonly DynamicListingRoute[] = [
  { pattern: /^categories\/(?!index\.md$)[^/]+\.md$/, title: p => withName('Category: ', p, 'name'), description: ... },
  { pattern: /^tags\/(?!index\.md$)[^/]+\.md$/,       title: p => withName('Tag: ', p, 'name'),       description: ... },
  { pattern: /^archives\/(?!index\.md$)[^/]+\.md$/,   title: p => withName('Archives: ', p, 'slug'),  description: ... },
  { pattern: /^projects-by-tech\/(?!index\.md$)[^/]+\.md$/, title: p => withName('Projects: ', p, 'name'), description: ... },
]
```

- `withName(prefix, params, key)` reads the param, returns `undefined` when it is missing/not a non-empty string, else `prefix + value`. Returning `undefined` leaves `pageData` untouched — a safe no-op rather than a bad title.
- The hook: `transformPageData(pageData) { const route = dynamicListingRoutes.find(r => r.pattern.test(pageData.relativePath)); if (!route) return; if (typeof pageData.frontmatter.title === 'string' && pageData.frontmatter.title) return; return { title: route.title(params), description: route.description(params) } }` — filtered to defined values.
- The table matches only paths with a slug segment, so the four index shells never reach it; they get their titles from frontmatter.
- Descriptions differ per group by wording (`Posts filed under <name>`, `Posts tagged <name>`, `Posts published in <year>`, `Projects built with <name>`), so two routes that share a term name still produce distinct descriptions.
- `transformHead` is unchanged: it already forwards the resolved `title` into `og:title`/`twitter:title` and `pageData.description` into `og:description`/`twitter:description`/`meta[name=description]`.

### 4. Heading and chip consistency (modified content files + loaders)

- `content/{categories,tags}/[slug].md`: drop the side-effecting `ref` assignment inside the computed; derive the heading from the route param — `const displayName = computed(() => params.value?.name ?? '')` — and pass it to `<PostsPage :title="displayName">`. The filter logic (`useSlugFilter(params.value?.slug)`) is unchanged. This is what fixes the empty SSR `<h1>`, because the param exists during server rendering while the previous `ref` did not.
- `content/{categories,tags,archives,projects}.md`: add a `title:` (`Categories`, `Tags`, `Archives`, `Projects`) **and** a route-specific `description:` frontmatter value. The description is required, not cosmetic: the hook below never matches index shells, and `transformHead` otherwise falls back to `siteDescription`, which would give all four shells the same `og:description` and violate requirement 6. No other frontmatter change; `layout: home` and the component-based heading stay as they are.
- Shell descriptions (each distinct from the others and from the dynamic templates): `Browse posts by category on ansidev's blog.`, `Browse posts by tag on ansidev's blog.`, `Browse posts by publication year on ansidev's blog.`, `Side projects and open-source tools built by ansidev.`
- `loaders/post.data.ts` and `loaders/project.data.ts`: map each `categories`/`tags`/`techs` value through the canonical map and de-duplicate within the same post/project (`[...new Set(list.map((value) => canonical.get(useSlug(value)) ?? value))]`). The `Set` is required, not cosmetic: a post that records both `SSH` and `ssh` would otherwise carry `[SSH, SSH]`, doubling that term's chip count (`useRank` on `flatMap`) and listing the term twice in that post's scope (requirement 4). Term chips on `TagsPage`, `CategoriesPage` and `ProjectsPage` then show one canonical spelling per term and the duplicate `SSH`/`ssh` badges collapse.

### 5. Verification — `scripts/verify-titles.ts` (new)

A TypeScript script (no new dependency: Node 26 here, and CI's `node-version: 24`, run `.ts` through built-in type stripping) run against a fresh `dist/`; exits non-zero with a per-failure report. `.ts` rather than `.mjs` so biome's `files.includes` (`**/*.ts`, `**/*.vue`, `**/*.json`) covers it and requirement 10.3 stays honest.

- **Baseline first**: requirement 7 and requirement 10.2 are relative assertions, so capture the pre-change build before the first post-change build: on the pre-change commit run `pnpm build`, then `rm -rf "$TMPDIR/blog-baseline-dist" && cp -R dist "$TMPDIR/blog-baseline-dist"`. Kept out of tree on purpose — `.tmp/` and `.vitepress/temps/` are not in `.gitignore`, so a snapshot inside the worktree could be committed by accident. The checker itself needs the baseline for nothing: every assertion it makes is absolute.
- Extracts the **first** `<title>` inside `<head>` (never SVG `<title>RSS</title>`).
- Asserts: no duplicate document titles; **no page other than `dist/index.html` has a document title equal to the bare site title** (`ansidev's blog`), and `dist/index.html` carries its authored title `ansidev's blog – Notes on code, tools and shipping software` with no suffix (the home page already owns that title via `titleTemplate: false`, so "only `index.html` still shows the bare site title" would fail on a correct build); every route under `categories/`, `tags/`, `archives/`, `projects-by-tech/` has the expected prefix and a non-empty name; the four index pages match `Categories`/`Tags`/`Archives`/`Projects` plus suffix; `og:title` and `twitter:title` equal the document title; `og:description` differs between listing pages; every title ≤ 60 characters; `categories/*.html` and `tags/*.html` have a non-empty `<h1>` equal to the title stem's name part.
- Wired as `pnpm verify:titles` in `package.json` (`node scripts/verify-titles.ts`).

## File Structure Plan

| File | Change | Responsibility |
| --- | --- | --- |
| `.vitepress/lib/terms.ts` | new | Canonical slug→display-name map, collision rule, `useTermRoutes` path generator |
| `.vitepress/config.ts` | modified | `transformPageData` table + typed `DynamicListingRoute` contract |
| `content/categories/[slug].paths.ts` | modified | Delegate to `useTermRoutes('…', 'categories')` |
| `content/tags/[slug].paths.ts` | modified | Delegate to `useTermRoutes('…', 'tags')` |
| `content/projects-by-tech/[slug].paths.ts` | modified | Delegate to `useTermRoutes('…', 'techs')` |
| `content/categories.md` | modified | `title: Categories` frontmatter |
| `content/tags.md` | modified | `title: Tags` frontmatter |
| `content/archives.md` | modified | `title: Archives` frontmatter |
| `content/projects.md` | modified | `title: Projects` frontmatter |
| `content/categories/[slug].md` | modified | Heading from `params.name` |
| `content/tags/[slug].md` | modified | Heading from `params.name` |
| `loaders/post.data.ts` | modified | Canonicalize `categories`/`tags` in `Post[]` |
| `loaders/project.data.ts` | modified | Canonicalize `techs` in `Project[]` |
| `scripts/verify-titles.ts` | new | Post-build assertions for requirements 1–9 |
| `package.json` | modified | `verify:titles` script entry |

Deliberately untouched: `content/archives/[slug].paths.ts`, `content/archives/[slug].md`, `content/projects-by-tech/[slug].md`, `content/projects.md`'s component usage, `.vitepress/theme/**`, all `content/posts/**` and `content/projects/**` files.

## Contracts

**Route params** (`TermRoute`): `slug` is the URL segment, always `useSlug(displayName)`; `name` is the canonical authored spelling, never empty, never derived from `slug`. Consumers: `useData().params` in the two dynamic markdown templates, and `pageData.params` in `transformPageData`.

**Canonical rule** (`preferDisplayName`): given two spellings of one slug, keep the one that is not entirely lower-case; if both or neither qualify, keep the lexicographically smaller. Must be a pure function of the two strings.

**Title templates**: `Category: {name}`, `Tag: {name}`, `Archives: {slug}`, `Projects: {name}`, plus VitePress's ` | ansidev's blog` suffix. Index shells rely on frontmatter + the same suffix.

## Testing Strategy

| Test | Verifies | How |
| --- | --- | --- |
| Full site build | 1, 2, 5, 6, 7, 10 | `pnpm build` completes; `dist/` produced |
| Title/metadata checker | 1, 2, 6, 8, 9 | `pnpm verify:titles` — zero findings |
| Heading assertions | 5 | Checker reads `<h1>` of every `dist/categories/*.html` and `dist/tags/*.html`; non-empty and equal to the name in the title |
| Display-name fidelity | 3 | Checker asserts `dist/categories/macos.html` → `Category: macOS`, `dist/projects-by-tech/c-sharp.html` → `Projects: C#`; spot-check one Vietnamese term |
| One route per term | 4 | Build output lists a single `dist/tags/ssh.html`; its title contains exactly one of `SSH`/`ssh` and the listing badge count for `SSH` equals the combined count |
| Authored titles preserved | 7 | Diff the `<title>` of `dist/index.html`, `dist/about.html`, every `dist/products/*.html` and every post against `"$TMPDIR/blog-baseline-dist"` (captured from the pre-change commit — see §5 baseline step) |
| Lint | 10 | `pnpm lint:check` (biome) exits clean |
| Artifact parity | 10 | `dist/sitemap.xml`, `dist/feed.rss`, `dist/llms.txt`, `dist/llms-full.txt` entries unchanged versus `"$TMPDIR/blog-baseline-dist"` |

## E2E Critical Flow

0. On the pre-change commit: `pnpm build`, then `rm -rf "$TMPDIR/blog-baseline-dist" && cp -R dist "$TMPDIR/blog-baseline-dist"`. Done **before** any edit and before the first post-change build.
1. `pnpm build` in the issue worktree produces `dist/`.
2. `pnpm verify:titles` passes with no findings.
3. `diff -r "$TMPDIR/blog-baseline-dist" dist` for `index.html`, `about.html`, `products/*`, `posts/*`, `sitemap.xml`, `feed.rss`, `llms.txt`, `llms-full.txt`: only `<title>`/meta of listing pages may differ.
4. Spot-check `/categories`, `/categories/go`, `/categories/macos`, `/tags`, `/tags/unbuffered-channel`, `/archives`, `/archives/2022`, `/projects`, `/projects-by-tech/c-sharp` in the built HTML: title, `og:title`, `twitter:title`, `<h1>` where applicable.
5. Confirm the four artifact files and the `noindex,follow` marker are unchanged.
