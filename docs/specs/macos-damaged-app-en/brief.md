# Brief: macos-damaged-app-en

## Problem
The macOS post "Khắc phục lỗi 'is damaged and can't be opened' trên macOS" is only available in Vietnamese (`lang: vi`). There is significant English search demand for this topic (880 searches), so English-speaking users cannot find or benefit from the fix.

## Current State
- Existing post: `content/posts/2021-01-28-khac-phuc-loi-is-damaged-and-can-t-be-opened-tren-mac-os.md` with `lang: vi` and a Vietnamese permalink.
- The post covers two solutions: disabling GateKeeper (`sudo spctl --master-disable`) and removing the quarantine extended attribute (`sudo xattr -rd com.apple.quarantine`).
- No English version exists.
- The site supports multilingual posts via the `lang` frontmatter field (VitePress renders `<html lang>` per page; `ogLocale` maps `vi` → `vi_VN`, else `en_US`).

## Desired Outcome
An English version of the macOS post is published and discoverable by English-speaking search traffic, following the same multilingual conventions as the rest of the blog.

## Approach
**A1: New English post alongside the existing Vietnamese post.** Create a new markdown post under `content/posts/` with `lang: en-US`, translated content, and a date-prefixed English slug. Cross-link from the Vietnamese post to the English one (and vice versa). This follows the site's established per-language `lang`/`permalink` pattern, preserves the Vietnamese URL for current readers, and requires no changes to site config or build.

## Scope
- **In**:
  - Create `content/posts/2021-01-28-fix-is-damaged-and-cant-be-opened-on-macos.md` with `lang: en-US`, English title, English body translated from the Vietnamese post.
  - Add appropriate frontmatter (type: post, lang: en-US, date, author, categories, tags, permalink).
  - Include the same images/assets referenced by the Vietnamese post (via `withBase('/uploads/...')`).
  - Cross-link: add an English-language link on the Vietnamese post pointing to the English post, and a Vietnamese-language link on the English post pointing back.
- **Out**:
  - No changes to the existing Vietnamese post content beyond adding a cross-link.
  - No changes to `.vitepress/config.ts` or build pipeline.
  - No new layout/theme work.
  - No SEO sitemap changes (sitemap is auto-generated).

## Boundary Candidates
- Translation of the macOS troubleshooting content (this spec).
- Future: translations of other Vietnamese posts (separate specs).
- Future: language switcher UI (separate spec, not needed here).

## Out of Boundary
- Translating other posts.
- Building a language switcher or i18n routing.
- Changing the existing Vietnamese post's content (only a cross-link is added).

## Upstream / Downstream
- **Upstream**: Existing Vietnamese post `2021-01-28-khac-phuc-loi-is-damaged-and-can-t-be-opened-tren-mac-os.md` (source content to translate).
- **Downstream**: English-speaking readers searching for the "is damaged and can't be opened" macOS fix.

## Existing Spec Touchpoints
- **Extends**: None — this is a new spec, not an extension of an existing spec.
- **Adjacent**: `listing-page-titles` and `windows-ssh-herdr-post` specs — unrelated domains, no overlap.

## Constraints
- Must follow the existing frontmatter schema used by other posts (type, lang, date, author, categories, tags, permalink).
- Images live under `content/public/uploads/2021/01/28/` and are referenced via `withBase('/uploads/...')`.
- Build tool: VitePress; package manager: pnpm.