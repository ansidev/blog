# Tasks: macos-damaged-app-en

## Task Summary

| ID | Task | Type | Verification |
|----|------|------|--------------|
| T1 | Create English post file with frontmatter and translated content | Create | File exists at correct path with correct frontmatter |
| T2 | Add cross-link from Vietnamese post to English post | Edit | Vietnamese post contains link to English version |
| T3 | Run `pnpm build` and verify success | Verify | Build exits 0, new page generated |
| T4 | Run `pnpm lint:check` and verify no findings | Verify | Lint passes on new post |
| T5 | Verify new post in sitemap, RSS, and llms.txt | Verify | All three outputs contain the new permalink |

---

## T1: Create English Post File

**Description**: Create `content/posts/2021-01-28-fix-is-damaged-and-cant-be-opened-on-macos.md` with complete frontmatter and English content translated from the Vietnamese post.

**Steps**:
1. Create the file at the specified path
2. Add frontmatter exactly as specified in design.md:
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
3. Add the `<script setup>` import block for `withBase`
4. Write translated content following the design.md translation mapping:
   - "Root Cause" section (from "Nguyên nhân")
   - "Solutions" section header (from "Giải pháp")
   - "Disable GateKeeper" subsection with translated steps
   - Same image reference with English alt text
   - Note block about re-enabling GateKeeper
   - Expected output table with `assessments enabled` / `assessments disabled`
   - "Add an exception to allow the app to run" subsection with translated steps
5. Add cross-link to Vietnamese post at the bottom:
   ```markdown
   > **Tiếng Việt**: [Khắc phục lỗi "is damaged and can't be opened" trên macOS](/mac-os/2021-01-28-khac-phuc-loi-is-damaged-and-can-t-be-opened-tren-mac-os/)
   ```

**Acceptance Criteria**:
- File exists at exact path
- Frontmatter matches design.md specification exactly
- All content sections present and correctly translated
- Code blocks and commands unchanged (verbatim from Vietnamese post)
- Image reference identical to Vietnamese post with English alt
- Cross-link to Vietnamese post present at bottom

---

## T2: Add Cross-Link to Vietnamese Post

**Description**: Edit the existing Vietnamese post to add a cross-link to the new English version.

**Steps**:
1. Open `content/posts/2021-01-28-khac-phuc-loi-is-damaged-and-can-t-be-opened-tren-mac-os.md`
2. Add the following blockquote at the top of the content (after frontmatter, before first heading):
   ```markdown
   > **English version**: [Fix "is damaged and can't be opened" on macOS](/mac-os/2021-01-28-fix-is-damaged-and-cant-be-opened-on-macos/)
   ```
3. Save the file

**Acceptance Criteria**:
- Vietnamese post contains the exact blockquote with English anchor text
- Link uses the English post's permalink from design.md
- No other content changes to the Vietnamese post

---

## T3: Run Build Verification

**Description**: Execute `pnpm build` and verify it completes successfully with the new post included.

**Steps**:
1. Run `pnpm build` from the project root
2. Verify exit code is 0
3. Verify `dist/mac-os/2021-01-28-fix-is-damaged-and-cant-be-opened-on-macos/index.html` exists

**Acceptance Criteria**:
- `pnpm build` exits with code 0
- No build errors or warnings related to the new post
- Generated HTML file exists at expected path

---

## T4: Run Lint Verification

**Description**: Execute `pnpm lint:check` and verify no findings on the new post file.

**Steps**:
1. Run `pnpm lint:check` from the project root
2. Verify exit code is 0
3. Verify no lint findings reference the new English post file

**Acceptance Criteria**:
- `pnpm lint:check` exits with code 0
- No lint errors or warnings on `content/posts/2021-01-28-fix-is-damaged-and-cant-be-opened-on-macos.md`
- No new lint findings introduced

---

## T5: Verify Sitemap, RSS, and llms.txt Inclusion

**Description**: Verify the new post appears in all generated output artifacts.

**Steps**:
1. Check `dist/sitemap.xml` contains:
   ```
   <url><loc>https://ansidev.xyz/mac-os/2021-01-28-fix-is-damaged-and-cant-be-opened-on-macos/</loc>...
   ```
2. Check `dist/feed.xml` contains an `<item>` with the English title and permalink
3. Check `dist/llms.txt` and `dist/llms-full.txt` contain an entry for the new post

**Acceptance Criteria**:
- New permalink present in `sitemap.xml`
- New post entry present in `feed.xml` with correct title
- New post entry present in both `llms.txt` and `llms-full.txt`

---

## Execution Order

Tasks must be executed in order: **T1 → T2 → T3 → T4 → T5**

T3-T5 depend on T1 and T2 being complete. T3 should run before T4 and T5 (build generates the artifacts that T5 checks).

---

## Rollback Plan

If any verification fails:
1. Revert the Vietnamese post edit (T2) if cross-link is the issue
2. Delete the English post file (T1) if content/frontmatter is the issue
3. Re-run failed verification step