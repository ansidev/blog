# Design: post-title-length

## Overview

**Purpose**: Bring every post page's document title within the 60-character search-display budget, with the post's main subject leading, without changing URLs, bodies, or any other page's title.
**Users**: Readers who see the headline in search results, browser tabs and social cards; the site maintainer who needs the state to stay fixed.
**Impact**: the 29 over-budget `content/posts/*.md` frontmatter titles are rewritten; `scripts/verify-titles.ts` gains post-title assertions; the existing deploy workflow test step runs the verifier after build. No render pipeline, theme, suffix, URL, listing-page, or workflow change.

### Goals

- Every post `<title>` is ≤ 60 characters including ` | ansidev's blog`.
- Each rewritten title leads with its primary search phrase and stays descriptive.
- A verification failure blocks deployment when a post title regresses.

### Non-Goals

- Removing or shortening the site suffix; changing `titleTemplate`/`createTitle`.
- Rewriting post bodies/headings or changing slugs/URLs.
- Touching listing pages, `/about`, `/projects/*`, `/products/*`, or the home page.
- Automated SEO scoring of "keyword first" (reviewed via the title map).

## Boundary Commitments

### This Spec Owns

- The authored `title` frontmatter of the posts whose rendered title exceeds 60 characters (28 on this branch's base, 29 on current main).
- The post-page assertions added to the repository title verifier.
- Confirming the existing post-build test step runs the verifier and gates deployment.

### Out of Boundary

- The site-title suffix, VitePress title composition, and `transformHead` metadata generation.
- Listing-page document titles (owned by `listing-page-titles`).
- Post URLs/slugs, bodies, headings, excerpts, tags, categories, dates.
- `/about`, `/projects/*`, `/products/*`, `content/index.md` titles.
- The theme package and any dependency.

### Allowed Dependencies

- VitePress `createTitle` behaviour and the `@ansidev-oss/vitepress-theme-ansidev` config wrapper.
- The built `dist/` output and the existing `scripts/verify-titles.ts` helpers (head parsing, suffix derivation, duplicate check).
- `ghacts/static-site` build environment (Node 24 + pnpm) in the deploy workflow.

### Revalidation Triggers

- Changing the site title or the ` | <site>` suffix length (invalidates the 43-character authored budget).
- Changing `titleTemplate` for posts.
- Adding or renaming a post (must satisfy the guard).
- Changing listing-page title ownership.

## Architecture

Title composition is unchanged; only the authored input and the verification path change.

```mermaid
graph LR
  PostFrontmatter[Post frontmatter] --> CreateTitle[VitePress title composition]
  CreateTitle --> BuiltTitle[Built HTML title]
  BuiltTitle --> Verifier[Title verifier]
  Verifier --> DeployGate[Deploy workflow gate]
```

- The verifier remains authoritative because it reads the built `<title>`, not the frontmatter, so it cannot drift from the render-time suffix.
- Deployment is gated: a failed verification stops the job before Deploy.

### Existing Architecture Analysis

- `.vitepress/config.ts` sets `title: siteTitle` and leaves `titleTemplate` at the default for posts; `transformPageData` only resolves listing routes; `transformHead` copies the resolved title into `og:title`/`twitter:title` and JSON-LD `headline`.
- `scripts/verify-titles.ts` walks `dist/`, derives the suffix from `og:site_name`, and asserts listing-page composition, length ≤ 60, and build-wide title uniqueness.
- `package.json` defines `test` as `pnpm verify:titles`; `.github/workflows/deploy_to_netlify.yaml` builds with `ghacts/static-site` and `skip-test: false`, which runs `pnpm test` after `pnpm build` and fails the job before `Deploy` when the verifier exits non-zero.

### Technology Stack

| Layer | Choice / Version | Role in Feature | Notes |
|-------|------------------|-----------------|-------|
| Content | Markdown frontmatter | Authored post titles | 29 files edited |
| Build | VitePress 2.0.0-alpha.16 | Composes `<title>` | Unchanged |
| Verification | Node 24+/26, `node scripts/verify-titles.ts` | Post-title assertions | Extended existing script |
| CI | GitHub Actions (`deploy_to_netlify.yaml`) | Runs verifier after build before Deploy | Existing `test` step, no workflow change |

## File Structure Plan

### Directory Structure

```
content/posts/                     # 29 post files: replace only the frontmatter title
scripts/
└── verify-titles.ts               # add post-page length/empty/bare-title assertions
```

### Modified Files

- `content/posts/<29 files>.md` — replace the `title:` frontmatter line with the approved short title (see Title Rewrite Map). No other line changes.
- `scripts/verify-titles.ts` — add a post-page section after the listing assertions; keep the existing duplicate-title check and listing assertions intact.
- No workflow change: `.github/workflows/deploy_to_netlify.yaml` already sets `skip-test: false`, and `package.json` maps `test` to `pnpm verify:titles`.

## Components and Interfaces

| Component | Domain/Layer | Intent | Req Coverage | Key Dependencies | Contracts |
|-----------|--------------|--------|--------------|------------------|-----------|
| PostTitleContent | Content | Authored titles within budget | 1, 2, 3, 4 | VitePress compose | None |
| TitleVerifier | Verification | Fails on over-budget/empty/bare post titles | 1, 3, 5 | built `dist/`, existing helpers | CLI exit code |
| DeployWorkflow | CI | Gate deployment on verifier | 5 | `pnpm test` → `pnpm verify:titles`, build action | Existing build-action test step |

### PostTitleContent

**Responsibilities & Constraints**
- Owns only the `title:` frontmatter value of the 29 listed posts.
- Keeps the authored title ≤ 43 characters so the rendered title is ≤ 60.
- Keys the title map on the file slug, so URLs are untouched.

**Implementation Notes**
- Edit is a single-line replacement per file; no body, heading, tag or date change.
- Titles validated in characters (Unicode code points) during design.

### TitleVerifier

**Responsibilities & Constraints**
- Reads `dist/posts/*.html` document titles and fails when any title is empty, equals the bare site title, or exceeds 60 characters.
- Preserves all existing listing-page assertions and the build-wide duplicate-title check.

**Contracts**: CLI exit code — `0` when all assertions pass, non-zero with one line per finding.

**Implementation Notes**
- Reuse `docTitle`, `stem`, `suffix`, and `siteTitle` already computed in the script.
- Count length in characters (`[...title].length`), not bytes, so Vietnamese titles measure correctly.
- Select post pages by path prefix `posts/`.

### DeployWorkflow

**Responsibilities & Constraints**
- Relies on the existing `ghacts/static-site` build action, which runs `pnpm build` then `pnpm test` (`pnpm verify:titles`) when `skip-test: false`.
- A failing test step fails the Build job and skips `Deploy`.

**Implementation Notes**
- No workflow file change is required; BLOG-11 already wired `test` to `pnpm verify:titles` and set `skip-test: false`.
- Do not add a separate verifier step, which would run the same check twice.

## Title Rewrite Map

Budget: authored ≤ 43 characters; rendered = authored + 17-character ` | ansidev's blog` ≤ 60. The `2021-01-28-fix-is-damaged-and-cant-be-opened-on-macos` row is the English twin merged from main before implementation, so all 29 rows are applied.

| File | Old len | Old title | New title | New len | Rendered |
|---|---|---|---|---|---|
| `2022-08-24-how-to-resolve-authentication-error-on-login-screen-after-locking-your-ubuntu` | 80 | How to resolve "Authentication error" on login screen after locking your Ubuntu? | Ubuntu authentication error after lock | 38 | 55 |
| `2026-11-18-ssh-from-non-admin-windows-to-macos-with-cloudflared-and-putty` | 79 | SSH from a non-admin Windows machine to a remote Mac with cloudflared and PuTTY | SSH Windows to Mac via cloudflared + PuTTY | 42 | 59 |
| `2026-10-28-how-to-publish-releases-of-a-private-github-repo-to-a-public-repo` | 78 | How to publish releases of a private GitHub repository to a public repository? | Publish private GitHub releases publicly | 40 | 57 |
| `2021-02-27-vuepress-build-cannot-find-dist-manifest-client-json` | 71 | Lỗi không tìm thấy file manifest/client.json khi build project VuePress | VuePress lỗi thiếu manifest/client.json | 39 | 56 |
| `2019-09-28-how-to-change-character-set-and-collation-setting-mariadb-mysql-docker` | 71 | How to change character set and collation setting MariaDB/MySQL Docker? | MariaDB/MySQL Docker charset & collation | 40 | 57 |
| `2022-11-12-how-to-generate-the-public-key-in-another-format-from-ssh-private-key` | 70 | How to generate the public key in another format from SSH private key? | SSH public key in another format | 32 | 49 |
| `2021-03-31-mysql-list-all-tables-contain-specific-column-name` | 67 | MySQL - How to list all tables that contain a specific column name? | MySQL: list tables with a specific column | 41 | 58 |
| `2026-11-01-align-renovate-with-pnpm-minimum-release-age` | 67 | Aligning Renovate with pnpm's minimumReleaseAge supply-chain policy | Renovate + pnpm minimumReleaseAge policy | 40 | 57 |
| `2022-10-06-what-is-the-maximum-length-of-the-multiplication-of-two-integers` | 65 | What is the maximum length of the multiplication of two integers? | Maximum product length of two integers | 38 | 55 |
| `2022-11-05-how-to-fix-dirname-is-not-defined-in-es-module-scope-in-js` | 62 | How to fix "__dirname is not defined in ES module scope" in JS | __dirname not defined in ES modules | 35 | 52 |
| `2021-03-04-kiem-tra-xem-prop-co-duoc-truyen-gia-tri-hay-khong-trong-vue` | 60 | Kiểm tra xem prop có được truyền giá trị hay không trong Vue | Vue: kiểm tra prop truyền giá trị | 33 | 50 |
| `2021-03-05-cach-khac-phuc-loi-failed-to-append-child-on-node` | 60 | Cách khắc phục lỗi Failed to execute 'appendChild' on 'Node' | Lỗi appendChild on Node | 23 | 40 |
| `2022-04-02-why-shell-commands-in-makefile-usually-start-with-at-symbol` | 60 | Why shell commands in makefile usually start with at symbol? | Makefile: why shell commands start with @ | 41 | 58 |
| `2022-10-10-how-to-work-with-multiple-git-accounts-on-a-single-machine` | 59 | How to work with multiple git accounts on a single machine? | Multiple git accounts on one machine | 36 | 53 |
| `2023-02-17-how-to-take-a-screenshot-on-macos-without-the-drop-shadow` | 58 | How to take a screenshot on macOS without the drop shadow? | macOS screenshot without drop shadow | 36 | 53 |
| `2021-01-28-khac-phuc-loi-is-damaged-and-can-t-be-opened-tren-mac-os` | 57 | Khắc phục lỗi "is damaged and can't be opened" trên macOS | macOS lỗi is damaged and can't be opened | 40 | 57 |
| `2023-04-25-how-to-change-the-highlight-style-using-vim-illuminate` | 55 | How to change the highlight style using vim-illuminate? | vim-illuminate highlight style | 30 | 47 |
| `2022-12-12-how-to-read-environment-variables-in-astro-config` | 54 | How to read environment variables in astro.config.mjs? | Environment variables in astro.config.mjs | 41 | 58 |
| `2022-12-31-how-to-configure-conventional-commit-for-your-project` | 54 | How to configure conventional commit for your project? | Conventional commits for a project | 34 | 51 |
| `2023-01-25-how-to-debug-interactive-go-cli-command-using-vscode` | 53 | How to debug interactive Go CLI command using VSCode? | Interactive Go CLI debugging with VSCode | 40 | 57 |
| `2026-10-28-how-to-create-a-dynamic-help-command-for-makefile` | 50 | How to create a dynamic help command for Makefile? | Makefile dynamic help command | 29 | 46 |
| `2026-10-31-bulk-import-directories-into-zoxide-with-zx-import` | 50 | Bulk-import directories into zoxide with zx-import | zoxide: bulk-import directories | 31 | 48 |
| `2022-12-13-how-to-set-nvim-telescope-prompt-input-position` | 48 | How to set nvim telescope prompt input position? | nvim telescope prompt input position | 36 | 53 |
| `2021-02-09-xac-dinh-bien-duoc-khai-bao-o-dau-unix-system` | 47 | Xác định biến được khai báo ở đâu (*nix system) | Xác định biến khai báo ở đâu (*nix) | 35 | 52 |
| `2023-02-28-how-to-set-github-job-environment-dynamically` | 46 | How to set GitHub job environment dynamically? | Dynamic GitHub job environment | 30 | 47 |
| `2021-01-28-fix-is-damaged-and-cant-be-opened-on-macos` | 45 | Fix "is damaged and can't be opened" on macOS | macOS: is damaged and can't be opened | 37 | 54 |
| `2021-07-04-fix-font-awesome-icon-being-huge-on-page-load` | 45 | Fix FontAwesome icons being huge on page load | FontAwesome icons huge on page load | 35 | 52 |
| `2022-08-24-the-difference-between-solve-and-resolve` | 44 | The difference between `solve` and `resolve` | Difference between solve and resolve | 36 | 53 |
| `2023-04-16-how-to-solve-alt-key-binding-issue-on-macos` | 44 | How to solve Alt key binding issue on macOS? | Alt key binding issue on macOS | 30 | 47 |

## Requirements Traceability

| Requirement | Summary | Components | Interfaces | Flows |
|-------------|---------|------------|------------|-------|
| 1.1–1.5 | Length budget and authored-title fidelity | PostTitleContent, TitleVerifier | frontmatter title, CLI check | Composition, verification |
| 2.1–2.2 | Primary phrase leading, descriptive | PostTitleContent | Title map | Reviewed copy |
| 3.1–3.3 | Accuracy, uniqueness, non-empty | TitleVerifier, PostTitleContent | Duplicate check, post assertions | Verification |
| 4.1–4.4 | URLs, content, other pages, metadata parity | PostTitleContent | Unchanged slug/metadata | Composition |
| 5.1–5.5 | Regression guard and deploy gate | TitleVerifier, DeployWorkflow | CLI exit code, existing `test` step | Verification, deploy gate |

## Testing Strategy

- **Build + test**: `pnpm build` then `pnpm test` (alias of `pnpm verify:titles`) exits 0; output reports all pages verified.
- **Negative check**: temporarily author one post title longer than 43 characters, rebuild, and confirm the verifier fails with the specific post path, then revert.
- **Lint**: `pnpm lint:check` passes.
- **Metadata parity spot check**: for a rewritten post, confirm `og:title` and `twitter:title` equal the document `<title>`.
- **Preservation**: `git diff --stat` shows only the over-budget `title:` lines plus `scripts/verify-titles.ts` and spec docs; no slug/URL, listing pages, or workflow changed.
- **Unchanged pages**: confirm a few posts already within budget and all listing/about/product/project titles are byte-identical to before.
