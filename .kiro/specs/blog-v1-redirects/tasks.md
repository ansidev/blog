# Tasks: blog-v1 redirects

## 1. Blog-v3 redirect rules (repo)

- [x] 1.1 Add `content/public/_redirects` with explicit literal paths (no
  placeholders — Netlify matches a final segment including its extension), in order:
  - [x] `2019-02-07-legoiv-power-tool.html` → `/projects/legoiv-power-tool`
  - [x] `2019-06-25-the-new-blog.html` → `/projects/ansidev-dot-xyz-v0`
  - [x] `flutter-cheatsheet.html` → `/`
  - [x] each of the 14 matching filenames: `/posts/<filename>.html` → `/posts/<filename>`
  - [x] `/about-me.html`, `/about-me/` → `/about`
- [x] 1.2 Verify `pnpm run build` copies it to `dist/_redirects`.
- [x] 1.3 Verify on the PR staging preview (`staging--ansidev.netlify.app`):
  legacy `.html` → 301 clean; clean URLs 200; unknown `.html` 404; project and
  about mappings correct.

## 2. Retire the legacy host at Cloudflare

- [x] 2.1 Validate the ruleset body (`--dry-run` / `--validate-only`);
  `regex_replace` rejected on plan → switched to `concat` + path passthrough.
- [x] 2.2 Replace `blog-v1.ansidev.xyz` DNS record:
  `CNAME ansidev-blog.onrender.com` (DNS-only) → `A 192.0.2.1` (proxied).
- [x] 2.3 Create `http_request_dynamic_redirect` zone entrypoint with the
  host-level 301 rule (`http.host eq "blog-v1.ansidev.xyz"` →
  `concat("https://ansidev.xyz", http.request.uri.path)`).

## 3. Verification

- [x] 3.1 `blog-v1.ansidev.xyz` resolves to Cloudflare (proxied), Render no longer serves it.
- [x] 3.2 Cache-miss request → `301 https://ansidev.xyz/posts/<slug>.html`.
- [x] 3.3 Cached responses expired after `s-maxage=300`; then all legacy paths 301
  (`/posts/*.html`, `/about-me.html`, `/`).
- [x] 3.4 Staging preview confirms the rules (PR #23); production still 200 for
  `.html` duplicates until that PR merges.

## 4. Follow-up (outside this worktree)

- [ ] 4.1 Open PR from `BLOG-8`; merge triggers Netlify deploy with `_redirects`.
- [ ] 4.2 After deploy, confirm hop 2: `ansidev.xyz/posts/<slug>.html` → 301 → clean URL,
  and the three special paths land on their project pages.
- [ ] 4.3 Optionally delete the Render service `ansidev-blog`.
