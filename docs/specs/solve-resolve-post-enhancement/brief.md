# Brief: solve-resolve-post-enhancement

## Problem

The post `The difference between solve and resolve` (`/english/the-difference-between-solve-and-resolve`) ranks around positions 15-18 in US search results for its target queries. Ranks 1-10 are held by pages that lead with a direct answer, a comparison table, and worked examples; this post opens with two dictionary definitions and a quote, so a reader gets no scannable answer above the fold and search engines have thin extractable content for featured snippets.

## Current State

`content/posts/2022-08-24-the-difference-between-solve-and-resolve.md` contains only:

- `## Meanings` — two dictionary definitions (Cambridge: `solve` = find an answer to a problem; `resolve` = solve or end a problem or difficulty).
- `## More details` — two blockquotes contrasting finding a solution vs dealing with something conclusively, each with one example sentence.
- `## References` — Cambridge links and an english.stackexchange.com thread.

Missing: a direct answer at the top, a comparison table, practical examples, and a dedicated "resolved vs solved" section.

## Desired Outcome

A reader landing on the post sees a direct answer in the first screen (one-or-two-sentence definition difference), can scan a `solve` vs `resolve` comparison table, sees practical examples of each verb and of `resolved` vs `solved` in real usage (e.g. tickets, problems, meetings), and reads a dedicated section distinguishing the past participles. Permalink, slug, frontmatter, and the existing explanatory content are preserved; the built page renders correct HTML and passes `pnpm lint:check`.

## Approach

**Chosen — in-place enhancement of the existing post.** Keep the frontmatter (date, permalink, categories, tags) and the existing Meanings / More details / References sections intact. Insert, in order:

1. A direct-answer block immediately after the intro heading (before `## Meanings`), giving the one-line difference and the past-participle distinction.
2. A comparison table (`solve` vs `resolve`) covering meaning, focus (answer vs ending), typical objects, and past-tense use.
3. A practical examples section with a few concrete sentences per verb and per participle.
4. A dedicated `## Resolved vs solved` section contrasting the past participles and their contexts.
5. Keep `## Meanings` / `## More details` / `## References` as supporting material below.

**Rejected — full rewrite around search queries.** Higher risk of diluting existing relevance and more editorial churn; the post's current text is accurate, just not structured for intent.

**Rejected — enhancement + internal-linking pass.** Adds links across other English posts; widens scope beyond the issue's stated fix.

## Scope

- **In**: the single post file `content/posts/2022-08-24-the-difference-between-solve-and-resolve.md`; adding the direct answer, comparison table, practical examples, and resolved-vs-solved section; build and lint verification of the rendered page.
- **Out**: changes to other posts, site config, theme, loaders, or scripts; frontmatter/permalink/URL changes; new dependencies; SEO indexing policy.

## Boundary Candidates

- The post content itself (single file, single deliverable).
- Verification: `pnpm build` produces the page with the new content, and `pnpm lint:check` passes.

## Out of Boundary

- No keyword-research-driven rewriting of the title or slug.
- No new posts or internal-linking sweep.
- No changes to `.vitepress`, `loaders/`, or `scripts/`.

## Upstream / Downstream

- **Upstream**: VitePress content pipeline and existing post frontmatter conventions (markdown tables already used in other posts, e.g. `content/posts/2021-02-06-thay-doi-theme-trong-alacritty.md`).
- **Downstream**: future content-quality revisions for other English posts may follow the same enhancement pattern.

## Existing Spec Touchpoints

- **Extends**: none.
- **Adjacent**: `docs/specs/windows-ssh-herdr-post` (content-only post spec style), `docs/specs/listing-page-titles` (post titles/metadata must not change).

## Constraints

- Preserve permalink `/english/the-difference-between-solve-and-resolve` and frontmatter fields.
- Markdown tables and headings must render via the existing VitePress Markdown pipeline (tables already used on this site).
- `pnpm lint:check` (biome) must pass; no lint suppression comments.
- Content must be accurate English usage; examples should be natural and unambiguous.
