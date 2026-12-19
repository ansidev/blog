# Brief: post-title-length

## Problem

Search results truncate long document titles, so readers see a cut-off headline instead of the post's actual subject. Today 28 published posts on this branch's base (29 on current main, which adds an English macOS twin) render a `<title>` longer than the recommended 50–60 character display budget, because VitePress appends the site suffix ` | ansidev's blog` (17 characters) to every post's authored title. Truncation hides the tail of the title, weakens click-through, and makes the primary search phrase compete with filler words instead of leading the title. (Source: BLOG-15.)

## Current State

- A post's document title is composed by VitePress as `<frontmatter title> | ansidev's blog` (verified in `dist/posts/*.html`, e.g. `Hello world again | ansidev's blog`). `.vitepress/config.ts` does not override `titleTemplate` for posts; only `content/index.md` sets `titleTemplate: false`.
- Frontmatter `title` lives at the top of each `content/posts/*.md` file. Post URLs/slugs come from the filename, not the title, so titles can change without breaking links.
- **28 posts** on this branch's base (**29** on current main, which adds an English `is damaged...` twin) have a rendered `<title>` over 60 characters (frontmatter title > 43 characters). The longest are 97 and 96 characters. A frontmatter budget of at most **43 characters** keeps the complete rendered title at or below 60.
- `scripts/verify-titles.ts` (run via `pnpm verify:titles` against a built `dist/`) already checks listing-page titles for uniqueness, composition and a ≤ 60 character limit, but it does **not** check post titles.
- `listing-page-titles` (spec already implemented) deliberately left post document titles unchanged; that assumption is superseded for posts by this work.

## Desired Outcome

Every post page ships a complete document title of at most 60 characters (including the ` | ansidev's blog` suffix), with the post's primary search query leading the title. Post URLs, slugs, bodies, tags and categories are unchanged. The repository gains a check that fails when any post document title exceeds the budget, so the state cannot regress.

## Approach

**Chosen — content-only title rewrite plus a post-title guard (Approach A).**

- Rewrite the frontmatter `title` of each of the 28 over-budget posts so that `title + " | ansidev's blog"` is ≤ 60 characters (frontmatter ≤ 43), leading with the main search query and dropping redundant filler/stop-words. Filenames and slugs stay untouched, so no URL changes.
- Extend `scripts/verify-titles.ts` to also inspect `dist/posts/*.html`: assert every post document title is non-empty and ≤ 60 characters, and keep the existing listing-page assertions intact. Expose it through the existing `pnpm verify:titles` script and wire it into the repo's verification path so a regression fails verification.
- Do not change the site-title suffix, `titleTemplate`, `transformHead`, the theme package, or any listing-page behaviour.

**Rejected — drop ` | ansidev's blog` from post titles.** It would shrink the number of edits but removes the brand from SERP results, browser tabs, `og:title`, `twitter:title` and the JSON-LD `headline`, and diverges from listing-page composition; a bigger, cross-cutting change for a smaller-copy benefit.

**Rejected — shorten the brand suffix site-wide.** It ripples into every page's title (including the listing pages owned by `listing-page-titles`) and still needs title rewrites, so it trades one content change for a config change plus content change.

## Scope

- **In**: the frontmatter `title` of every post whose rendered title currently exceeds 60 characters (28 on this branch's base, 29 on current main); a post-title length + non-empty assertion in `scripts/verify-titles.ts`; wiring that check into the repository verification path; the primary-query-first rewrite of those titles.
- **Out**: post filenames, slugs and URLs; post body/headings/excerpts; tags, categories, dates; the site-title suffix; `titleTemplate`; `transformHead` and social/JSON-LD generation beyond consuming the new titles; listing-page titles (owned by `listing-page-titles`); `/about`, `/products/*`, `/projects/*` and `content/index.md` titles; theme package changes.

## Boundary Candidates

- **Post title copy** (`content/posts/*.md` frontmatter) — decides the rendered document title.
- **Title verification** (`scripts/verify-titles.ts` + verification wiring) — decides whether a title regression fails the check.

## Out of Boundary

- No URL/slug changes and no redirects.
- No change to the site-title suffix or VitePress `titleTemplate`/`createTitle` behaviour.
- No change to `og:title`/`twitter:title`/JSON-LD composition (they inherit the corrected titles).
- No rewriting of post bodies or headings to match the new titles.
- No listing-page title changes; `listing-page-titles` remains the owner there.
- No new dependencies.

## Upstream / Downstream

- **Upstream**: VitePress `createTitle` (`pageData.title || siteData.title`, plus ` | <site>` unless `titleTemplate` is `false`) and the `@ansidev-oss/vitepress-theme-ansidev` config wrapper; existing `scripts/verify-titles.ts`.
- **Downstream**: search-engine display, sitemap/RSS/`llms.txt` consumers of titles, and any future post; the guard governs all future post titles.

## Existing Spec Touchpoints

- **Extends**: none.
- **Adjacent**: `listing-page-titles` — it asserted post document titles stay unchanged and owns listing-page titles; this spec changes post titles only and must not alter listing pages. Its `verify-titles.ts` checks remain and must keep passing.

## Constraints

- Rendered title = `frontmatter title + " | ansidev's blog"`; to stay ≤ 60 characters the frontmatter must be ≤ 43 characters (character count, not bytes).
- Vietnamese titles use multi-byte characters; the budget is counted in characters, matching how search engines truncate.
- `pnpm lint:check` (Biome) must pass for any changed TypeScript.
- The guard reads a built `dist/`, so it runs after `pnpm build`; the repo must document/automate that ordering.
- Titles must still identify the post honestly — shortening must not make two posts share a title or mislead about the content.
