# Design: solve-resolve-post-enhancement

## Boundary Commitments

- **Owns** the content of `content/posts/2022-08-24-the-difference-between-solve-and-resolve.md`: the added direct answer, comparison table, practical examples, and `resolved` vs `solved` section, placed relative to the existing sections.
- **Owns** preserving the post's frontmatter, permalink metadata, and the substance of `Meanings`, `More details`, and `References`.
- **Owns** verifying the rendered page contains the new content as valid HTML and that `pnpm lint:check` passes.

## Out of Boundary

- Any other post under `content/posts/`.
- Site configuration, theme, loaders, scripts, styles, or dependencies.
- The post's title, slug/URL, categories, tags, or publication date.
- Keyword research, meta-description changes, internal-linking sweeps, or new posts.

## Allowed Dependencies

- Existing VitePress Markdown pipeline (tables and headings already supported by the site).
- Existing `pnpm build` and `pnpm lint:check` commands.
- No new packages, no version bumps, no config edits.

## Revalidation Triggers

Revisit this design if:

1. The VitePress Markdown pipeline stops rendering pipe tables.
2. The post's frontmatter or URL convention changes (e.g. permalink becomes the routed URL).
3. The issue's fix list changes beyond the four content additions.

## Requirements Traceability

| Req | Design element |
| --- | --- |
| 1 | Direct answer block inserted before `## Meanings` |
| 2 | Pipe table with `solve` / `resolve` columns and comparison rows |
| 3 | Practical examples list covering `solve`, `resolve`, `solved`, `resolved` |
| 4 | Dedicated `## Resolved vs solved` section with examples |
| 5 | Frontmatter, existing sections, and other posts left untouched |
| 6 | `pnpm build` output check + `pnpm lint:check` |

## Architecture

Single-file content change. No components, routes, or runtime code.

### Document structure of the post (final order)

1. Frontmatter (unchanged).
2. `## Solution` (or equivalent lead heading) — the direct answer: 1-3 sentences stating `solve` = find an answer to a problem, `resolve` = deal with/end a problem conclusively, plus the `solved` vs `resolved` participle note.
3. `## Comparison table` — pipe table:
   | Aspect | solve | resolve |
   | --- | --- | --- |
   | Core meaning | ... | ... |
   | Focus | finding an answer | ending the problem conclusively |
   | Typical objects/contexts | puzzles, math problems, equations, technical issues | disputes, conflicts, tickets, meetings, uncertainties |
   | Past participle | solved | resolved |
4. `## Practical examples` — example sentences for each of `solve`, `resolve`, `solved`, `resolved`.
5. `## Resolved vs solved` — dedicated section distinguishing the participles, noting `resolved` can mean a conclusive ending even when the outcome is not ideal, with at least one example each.
6. Existing `## Meanings`, `## More details`, and `## References` sections, preserved in substance.

### Content constraints

- Markdown pipe tables only (no HTML, no MDX components).
- Keep existing frontmatter byte-identical.
- Do not delete or alter the substance of the existing definitions, quotes, or reference links.

## File Structure Plan

- **Modify** `content/posts/2022-08-24-the-difference-between-solve-and-resolve.md` — add the four content elements per the document structure above; keep frontmatter and existing sections.
- **Unchanged** (referenced only for verification): `package.json` (`build`, `lint:check` scripts), `biome.json` (linter scope).

## Contracts

- **Post frontmatter**: unchanged (`title`, `date`, `author`, `permalink`, `categories`, `tags`).
- **Heading contract**: the direct answer appears before `## Meanings`; a section heading names both `resolved` and `solved`; a comparison table has `solve` and `resolve` columns and ≥3 rows.
- **Example contract**: at least one example sentence per form `solve`, `resolve`, `solved`, `resolved`, all grammatical and illustrating the stated distinction.

## Testing Strategy

| Requirement | Verification |
| --- | --- |
| 1 | Build; confirm the rendered HTML places the direct answer before the `Meanings` heading and its text states both verb meanings and the participle distinction. |
| 2 | Build; confirm `<table>` with the header row and ≥3 `<tr>` data rows exists in the post HTML. |
| 3 | Source read: example sentences exist for all four forms. |
| 4 | Build; confirm the section heading contains `resolved` and `solved`, its text distinguishes them, notes the imperfect-outcome nuance, and includes examples. |
| 5 | `git diff` shows only the post file (plus spec docs); frontmatter and existing section text still present. |
| 6 | `pnpm build` exits 0 and the post HTML has no raw Markdown table pipes; `pnpm lint:check` exits 0. |

## E2E Critical Flow

1. Run `pnpm install` (fresh worktree).
2. Run `pnpm build`.
3. Inspect `dist/posts/2022-08-24-the-difference-between-solve-and-resolve.html`: direct answer precedes `Meanings`, table renders as `<table>`, `Resolved vs solved` section exists.
4. Run `pnpm lint:check` and confirm zero findings.
