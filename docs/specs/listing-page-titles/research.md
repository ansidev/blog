# Research Log: listing-page-titles

## Summary

Extension work on an existing VitePress 2.0.0-alpha.16 blog. Discovery was code-reading plus a build-artifact check, not web research: the whole change runs through VitePress page-data hooks and an existing theme composer library (`@ansidev-oss/vitepress-theme-ansidev@1.4.0`). No new dependency is introduced, so no maintenance/license/version compatibility risk applies. Findings below are verified against the checked-in source and the installed packages.

## Research Log

### Title composition (critical, verified)

`node_modules/vitepress/dist/client/shared.js:72` `createTitle(siteData, pageData)`:

- `title = pageData.title || siteData.title`
- `template = pageData.titleTemplate ?? siteData.titleTemplate`
- template `undefined`/`true` → suffix ` | ${siteTitle}`; template `false` → no suffix.
- If the resolved title equals the site title, the suffix is dropped entirely (that is why the home page and all broken listing pages render exactly `ansidev's blog`).

Implication: setting `pageData.title` per listing route is sufficient; `og:title`/`twitter:title` then follow because `transformHead` receives the same resolved title.

### `PageData.params` reaches `transformPageData` (critical, verified)

`node_modules/vitepress/dist/node/chunk-CCYAX98b.js` builds `pageData` including `params`, then runs `[siteConfig.transformPageData, <dynamic route's own transformPageData>]` in order and shallow-merges each return value into `pageData`. `node_modules/vitepress/types/shared.d.ts` declares `params?: Record<string, any>` on `PageData`.

Implication: one global `transformPageData` in `.vitepress/config.ts` can read dynamic route params. No per-route `.paths.ts` transformer is needed.

### "Has an authored title" must be read from frontmatter (critical)

`pageData.title` is `inferTitle(md, frontmatter, title)`, i.e. it is pre-filled with the site title for titleless pages. A `pageData.title === siteTitle` test would be ambiguous; `frontmatter.title` presence is the correct signal. In practice the guard is route-shaped anyway: only the four dynamic listing shapes are matched, and none of them may own an authored title.

### Route generation and its dedup defect (critical)

`@ansidev-oss/vitepress-theme-ansidev/src/node/composables/slug.ts` `useSlugFromMarkdownFrontMatter`:

- flattens the chosen frontmatter key across all matched files,
- dedups with `new Set(arr)` on the **display string**, then slugs each value,
- emits `{ params: { slug } }` only.

Consequence: `tags: [SSH, ssh]` produces two route objects with slug `ssh` (verified: only one `dist/tags/ssh.html` is written, silently). Measured across current content with the theme's own `useSlug` + `useMarkdownFrontmatter` (ground truth, not a regex approximation): categories 56 files / 112 values → 36 slugs, **0** collisions; tags 56 files / 128 values → 117 slugs, **2** collisions (`ssh` → `SSH|ssh`, `makefile` → `Makefile|makefile`); project techs 21 files / 76 values → 39 slugs, **0** collisions.

Longest values per key (title budget check): categories `Server Administrations` (22); tags `migrating application strategy` (30) → `Tag: migrating application strategy | ansidev's blog` = 56 characters; techs `ZCode (zcode-app-cli)` (21). All stay under the 60-character budget.

`useSlug()` (shared/composables/useSlug.ts) is lossy by design: `#`→`-sharp-`, `.`→`-dot-`, case folding, NFD diacritic strip, `đ`→`d`, everything else → `-`. So display names must come from frontmatter, never from the slug.

### Theme page components (verified)

- `src/client/pages/Page.vue` renders the `<h1>` from its `title` prop.
- `src/client/pages/PostsPage.vue` forwards `title` to `Page` and is registered globally, so markdown pages pass `:title`.
- `src/client/pages/CategoriesPage.vue` / `TagsPage.vue` / `ArchivesPage.vue` render `<Page :title="t(...)">` — their index pages already have real headings.
- `TagsPage`/`ProjectsPage` build their term chips from the `posts`/`projects` props, so the spellings shown there come from the content loaders.
- `src/client/pages/ProjectsPage.vue` hardcodes `<Page :title="t('my_projects')">`; its i18n messages are a static locale bundle with no config hook from the blog repo.

### Empty SSR heading (verified in build output)

`content/{categories,tags}/[slug].md` set the heading from a `ref` that is only assigned inside a computed during client-side evaluation. In `dist/categories/go.html` and `dist/tags/unbuffered-channel.html` the `<h1>` content is empty. `dist/archives/2022.html` renders `2022` and `dist/projects-by-tech/c-sharp.html` renders `My projects`, so only the category and tag shapes are broken.

### Verification command in the issue has false positives (critical)

`grep -rho '<title>[^<]*</title>' dist --include=*.html | sort | uniq -d` matches `<title>RSS</title>` from the inline SVG icon present on every page, and the site-title line itself. Any check must scope to the first `<title>` inside `<head>`.

### Build state of the local `dist/`

The `dist/` in the main checkout predates `transformHead` (no `og:` tags) and predates the home page's authored title, so its counts are stale. Verification must be done on a fresh `pnpm build` in the issue worktree, not against the old artifacts.

### Build output is not byte-stable (critical)

Two artifacts churn between builds even when the rendered content is identical, so byte comparison would produce false failures:

1. `dist/feed.rss` — `feed@5` stamps `<lastBuildDate>` from the wall clock (`rssOptions` sets no `updated`). Compare entry-wise instead.
2. Every HTML body — VitePress inlines `window.__VP_HASH_MAP__ = JSON.parse("{...}")` (client chunk hashes) into the page body. Any source edit changes every chunk hash, so *every* page's bytes change. Compare with the `<head>` block and the `__VP_HASH_MAP__` script masked out.

Verified: after masking both, all 39 `dist/projects-by-tech/*.html` bodies are identical before and after the change (techs canonicalization is an identity for the current content set, as the zero-collision measurement predicts). `dist/sitemap.xml`, `dist/llms.txt` and `dist/llms-full.txt` are byte-stable.

### Pre-existing duplicate titles outside this boundary

`/products/resume-cli` and `/projects/resume-cli` both render the title `Resume CLI`; the same holds for `skill-manager-cli`. These are marketing landing pages and project pages, unrelated to the listing routes, and their content is out of this spec's boundary. Requirement 9 therefore asserts uniqueness among listing pages and against non-listing pages, and the checker carries these two stems as a recorded allow-list so the exception cannot grow silently.

## Architecture / Approach Evaluation

| Option | Verdict |
| --- | --- |
| `transformPageData` for all eight shapes | Works, but duplicates knowledge of four static routes that frontmatter already expresses declaratively |
| Hybrid: `title:` frontmatter for the four index shells + `transformPageData` for the four dynamic shapes | **Chosen** — each mechanism is used where it is native |
| Titles only from `.paths.ts` per-route transformers | Four copies of the prefix policy in `content/`, and the prefix would live next to route data instead of in config |

## Synthesis Outcomes

- **Simplification**: `content/archives/[slug].paths.ts` stays untouched. A year route's display name *is* its slug (`useSlug('2022') === '2022'`), so `useArchiveRoute`'s `{ params: { slug } }` already carries everything needed; adding a redundant `name` param would be speculative.
- **Generalization**: one canonical term map (slug → display name) serves three consumers — dynamic route params, `transformPageData` titles, and content loaders (chip dedup). It belongs in a single module, not in each consumer.
- **Build vs adopt**: extend the existing theme composables (`useMarkdownFrontmatter`, `useSlug`) rather than hand-rolling frontmatter parsing; the wrappers are thin and stay in this repo.
- **Deliberate exclusion**: `/projects-by-tech/<slug>` `<h1>` text would require changing `ProjectsPage.vue` inside the published theme package. Deferred; that route still gets a correct document title and `og:title`.
- **Verification build vs manual greps**: because the naive duplicate check is unreliable (see above) and several acceptance criteria are build-artifact assertions, a small post-build checker is warranted instead of ad-hoc shell pipelines.
