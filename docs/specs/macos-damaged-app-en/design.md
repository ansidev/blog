# Design: macos-damaged-app-en

## Overview

This design specifies the creation of an English version of the existing Vietnamese macOS troubleshooting post. The approach follows the site's established multilingual pattern: a separate post file per language, cross-linked via in-content links, with identical frontmatter schema and shared assets.

---

## 1. File Structure

### New English Post Location

```
content/posts/2021-01-28-fix-is-damaged-and-cant-be-opened-on-macos.md
```

### Frontmatter Schema

```yaml
---
outline: deep
type: post
lang: en-US
title: Fix "is damaged and can't be opened" on macOS
date: 2021-01-28T18:11:54+07:00
author: ansidev
gravatar: a2ac3c4477e717c7fa15041d907e71fd
twitter: "@ansidev"
permalink: /mac-os/2021-01-28-fix-is-damaged-and-cant-be-opened-on-macos/
categories:
  - macOS
tags:
  - damaged
  - opened
---
```

**Rationale**:
- `lang: en-US` follows the site's convention (Vietnamese uses `vi`, English uses `en-US`).
- Same `date`, `author`, `gravatar`, `twitter` as the Vietnamese post for consistency.
- `permalink` uses English slug under `/mac-os/` prefix (matches category).
- `categories` and `tags` identical to Vietnamese post for taxonomy parity.

---

## 2. Translation Approach

### Content Mapping (Vietnamese → English)

| Vietnamese Section | English Section | Notes |
|---|---|---|
| `Nguyên nhân` | `Root Cause` | Direct translation |
| `Giải pháp` | `Solutions` | Section header |
| `Tắt GateKeeper` | `Disable GateKeeper` | Procedure name |
| `Mở ứng dụng Terminal` | `Open the Terminal app` | UI labels in English |
| `Nhập mật khẩu và nhấn Enter` | `Enter your password and press Enter` | |
| `Mở ứng dụng System Preferences và truy cập Security & Privacy` | `Open System Preferences and go to Security & Privacy` | macOS UI in English |
| `kiểm tra xem có hiện mục Anywhere không, nếu hiện là OK` | `check if the "Anywhere" option appears — if it does, you're set` | |
| Image alt text `System Preferences` | Keep as `System Preferences` | Same image, English alt |
| Note block about re-enabling | Same note, translated | |
| `Kết quả trả về` | `Expected output` | |
| `Thêm ngoại lệ để cho phép ứng dụng chạy` | `Add an exception to allow the app to run` | |
| `Trong một số trường hợp...` | `In some cases, even after disabling GateKeeper the issue may persist. Try this alternative:` | |
| `Thay /Applications/AppName.app bằng đường dẫn đến app bạn cần thêm ngoại lệ` | `Replace `/Applications/AppName.app` with the path to the app you want to allow` | |

### What Stays As-Is (No Translation)

- **Code blocks / Terminal commands**: `sudo spctl --master-disable`, `sudo spctl --master-enable`, `spctl --status`, `sudo xattr -rd com.apple.quarantine /Applications/AppName.app`
- **Command output strings**: `assessments enabled`, `assessments disabled`
- **File paths in commands**: `/Applications/AppName.app` (placeholder)
- **Image path**: `withBase('/uploads/2021/01/28/System_Preferences.webp')`
- **Image dimensions**: `width="780" height="699"`
- **Vue script setup**: `import { withBase } from 'vitepress'`

### Image Handling

The Vietnamese post references:
```markdown
<img class="medium-zoom" :src="withBase('/uploads/2021/01/28/System_Preferences.webp')" alt="System Preferences" width="780" height="699" />
```

The English post uses the **exact same image reference** with English alt text. The image file lives at `content/public/uploads/2021/01/28/System_Preferences.webp` and is already in the repo.

---

## 3. Cross-Linking Mechanism

### Vietnamese Post (Existing) — Add Link to English

Add at the top or bottom of the Vietnamese post content:

```markdown
> **English version**: [Fix "is damaged and can't be opened" on macOS](/mac-os/2021-01-28-fix-is-damaged-and-cant-be-opened-on-macos/)
```

### English Post (New) — Add Link to Vietnamese

Add at the top or bottom of the English post content:

```markdown
> **Tiếng Việt**: [Khắc phục lỗi "is damaged and can't be opened" trên macOS](/mac-os/2021-01-28-khac-phuc-loi-is-damaged-and-can-t-be-opened-tren-mac-os/)
```

**Rationale**:
- Simple, explicit, no JavaScript or config changes needed.
- Anchor text in the target language (English link has English text; Vietnamese link has Vietnamese text).
- Uses the existing permalink URLs — no new routing logic.
- Blockquote style (`>`) visually distinguishes it as a language switch hint.

---

## 4. Build / Lint Verification Steps

### Local Verification Commands

```bash
# 1. Build the site (VitePress)
pnpm build

# 2. Lint markdown files
pnpm lint:check

# 3. Verify the new post appears in generated outputs
#    - Sitemap: check dist/sitemap.xml contains the new permalink
#    - RSS: check dist/feed.xml contains the new post
#    - llms.txt / llms-full.txt: check dist/llms*.txt includes the new post
```

### Expected Outcomes

| Check | Expected Result |
|---|---|
| `pnpm build` | Exits 0, no errors, new page generated at `dist/mac-os/2021-01-28-fix-is-damaged-and-cant-be-opened-on-macos/index.html` |
| `pnpm lint:check` | No findings on the new `.md` file |
| Sitemap | Contains `<url><loc>https://ansidev.xyz/mac-os/2021-01-28-fix-is-damaged-and-cant-be-opened-on-macos/</loc>...</url>` |
| RSS feed | New `<item>` with the English title and permalink |
| `llms.txt` / `llms-full.txt` | New entry listed |

---

## 5. Design Decisions & Rationales

| Decision | Rationale |
|---|---|
| Separate post file per language (not i18n frontmatter) | Matches existing site pattern; no config changes; simple deployment; each language has its own SEO-friendly URL. |
| Cross-links in content (not a language switcher UI) | Zero config/code changes; works immediately; accessible to crawlers and readers. |
| Keep same `date` for both posts | Preserves original publication date; signals they are translations of the same content. |
| Identical `categories`/`tags` | Keeps taxonomy consistent; both posts appear in same category/tag archives. |
| Translate UI references (System Preferences, Terminal) | macOS UI is localized; English readers see English labels. |
| Do NOT translate commands/output | Commands are language-agnostic; output strings are literal terminal output. |
| Reuse existing image asset | Avoids duplication; image is a screenshot of macOS UI (language-independent concept). |

---

## 6. Implementation Notes (for Tasks Phase)

1. **Create the new English post file** at the specified path with the frontmatter and translated content.
2. **Edit the Vietnamese post** to add the cross-link blockquote at the top of the content (after frontmatter).
3. **Run verification commands** (`pnpm build`, `pnpm lint:check`) and confirm outputs.
4. **No other files modified**.

---

## 7. Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Typo in frontmatter (e.g., wrong `lang` value) | Low | Build fails or wrong `<html lang>` | Verify against existing English posts (if any) or VitePress config. |
| Image path incorrect | Low | Broken image | Path is identical to Vietnamese post; verified working. |
| Cross-link URL typo | Low | 404 on language switch | Copy permalink directly from each post's frontmatter. |
| Lint rule violation | Low | CI fails | Run `pnpm lint:check` locally before commit. |

---

## 8. Acceptance Criteria (Design-Level)

The design is approved when:

- [ ] File structure and frontmatter schema are correct.
- [ ] Translation approach covers all content sections with clear keep-as-is rules.
- [ ] Cross-linking mechanism is simple, bidirectional, and uses existing permalinks.
- [ ] Build/lint verification steps are executable and complete.
- [ ] No changes to config, theme, or build pipeline are required.