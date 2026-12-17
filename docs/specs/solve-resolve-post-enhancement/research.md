# Research Log: solve-resolve-post-enhancement

## Summary

Content-only enhancement of one existing VitePress markdown post. No code, config, or dependency changes. Disk inspection of the worktree confirms: the post exists with frontmatter (`permalink`, title, date, author, categories, tags) and only `Meanings` / `More details` / `References` sections; markdown tables are already used in other posts (`content/posts/2021-02-06-thay-doi-theme-trong-alacritty.md`), so the Markdown pipeline supports them; `biome.json` scopes the linter to `**/*.vue`, `**/*.ts`, `**/*.json` (markdown is not linted); the worktree has no `node_modules` or `dist`, so build verification requires `pnpm install` then `pnpm build`.

## Research Log

### Target post content (verified)

`content/posts/2022-08-24-the-difference-between-solve-and-resolve.md` contains: `## Meanings` (Cambridge definitions of `solve` and `resolve`), `## More details` (two quotes with one example each), `## References` (Cambridge + english.stackexchange.com links). No direct answer, no table, one example per verb, no dedicated participle section.

### Post URL and frontmatter (verified)

VitePress locates posts by file path (`content/posts/<file>.md`), so the rendered URL is `/posts/2022-08-24-the-difference-between-solve-and-resolve`. The `permalink` frontmatter field is legacy metadata; it is preserved unchanged as required.

### Markdown pipeline tables (verified)

Existing posts use pipe tables (`content/posts/2021-02-06-thay-doi-theme-trong-alacritty.md:37`), confirming the VitePress Markdown pipeline renders tables without extra config.

### Linter scope (verified)

`biome.json` `files.includes` covers `**/*.vue`, `**/*.ts`, `**/*.json` only. Running `pnpm lint:check` on the changed markdown therefore reports no findings while still confirming no unintended source changes.

### No pre-built artifacts (verified)

`node_modules/` and `dist/` are absent in this fresh worktree; verification must run `pnpm install` before `pnpm build`.

## Synthesis

Single-file content change with no architectural seams. Simplification: no new components, no config touch, no verification script — the existing `pnpm build` output plus grep on the rendered HTML suffices. Adopt plain Markdown (headings, table, bullet examples) matching existing posts.
