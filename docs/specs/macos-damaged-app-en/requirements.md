# Requirements: macos-damaged-app-en

## Project Description

English-speaking readers searching for the "is damaged and can't be opened" macOS fix (880 searches) cannot find the existing Vietnamese-only post at `content/posts/2021-01-28-khac-phuc-loi-is-damaged-and-can-t-be-opened-tren-mac-os.md` (`lang: vi`). The blog needs an English version published alongside the Vietnamese post so English search traffic can discover and benefit from the two GateKeeper/quarantine workarounds.

## Requirements

### 1. English post file exists with correct frontmatter

The blog shall publish an English version of the macOS troubleshooting post as a new VitePress post page.

**Acceptance Criteria**
- A new file exists at `content/posts/2021-01-28-fix-is-damaged-and-cant-be-opened-on-macos.md`.
- Its frontmatter declares `type: post`, `lang: en-US`, an English `title`, a `date`, `author: ansidev`, `categories: [macOS]`, and `tags: [damaged, opened]`.
- Its `permalink` is `/mac-os/2021-01-28-fix-is-damaged-and-cant-be-opened-on-macos/`.

### 2. Content translated from Vietnamese to English

The English post shall convey the same two solutions as the Vietnamese post: disabling GateKeeper and removing the quarantine extended attribute.

**Acceptance Criteria**
- The English post explains the root cause: Apple's app notarization mechanism means only Apple-notarized apps run by default.
- The English post documents the GateKeeper disable procedure (`sudo spctl --master-disable`) with the same steps as the Vietnamese post, translated to English.
- The English post documents the quarantine removal procedure (`sudo xattr -rd com.apple.quarantine /Applications/AppName.app`) with the same note about replacing the app path.
- The English post documents how to re-enable GateKeeper (`sudo spctl --master-enable`) and check its status (`spctl --status`).
- The expected `spctl --status` output (`assessments enabled` / `assessments disabled`) is included in English.

### 3. Images and assets referenced correctly

The English post shall include the same screenshot referenced by the Vietnamese post.

**Acceptance Criteria**
- The `System_Preferences.webp` image at `content/public/uploads/2021/01/28/` is referenced via `withBase('/uploads/2021/01/28/System_Preferences.webp')` with an English alt text.
- The image renders at the same dimensions as in the Vietnamese post.

### 4. Cross-linking between Vietnamese and English posts

The two language versions shall link to each other so readers can switch languages.

**Acceptance Criteria**
- The Vietnamese post includes a link to the English post with English anchor text.
- The English post includes a link to the Vietnamese post with Vietnamese anchor text.

### 5. Build and lint pass

The new post shall not break the site build or lint.

**Acceptance Criteria**
- `pnpm build` completes successfully with the new post included.
- `pnpm lint:check` reports no findings on the new post file.
- The post appears in the generated sitemap, RSS feed, and `llms.txt`/`llms-full.txt`.

## Adjacent Expectations

- The existing Vietnamese post's content is unchanged except for adding the cross-link to the English version.
- No changes to `.vitepress/config.ts`, build pipeline, theme, or layout.
- No new package installations or version bumps.
- No language switcher UI or i18n routing is introduced by this spec.
