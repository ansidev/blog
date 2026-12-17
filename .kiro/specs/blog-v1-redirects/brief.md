# Brief: Retire blog-v1 URLs with 301 redirects

## Problem

Legacy blog-v1 URLs (`https://blog-v1.ansidev.xyz/posts/<filename>.html`, VuePress)
still rank in search results. They either serve duplicate old content from Render
or 404, instead of sending visitors to the matching blog-v3 page.

## Verified current state (2026-12-17)

- `blog-v1.ansidev.xyz` was a Render static site (`ansidev-blog.onrender.com`,
  Cloudflare DNS-only CNAME). Its 17 posts live at `/posts/<filename>.html`.
- `ansidev.xyz` is the blog-v3 VitePress site on Netlify (`ansidev.netlify.app`,
  Cloudflare-proxied CNAME on the apex).
- blog-v3 routes posts as `/posts/<filename>` (`cleanUrls: true`); its canonical
  URL is the clean form. The `.html` variants are also emitted and currently
  return 200 duplicates.
- v3 `permalink:` frontmatter (e.g. `/thong-bao/hello-world-again/`) is **not**
  used for routing: those paths return 404 on both hosts.
- blog-v1 filenames match v3 filenames for 14 of 17 posts. The remaining three:
  - `2019-02-07-legoiv-power-tool` → exists as project page `/projects/legoiv-power-tool`
  - `2019-06-25-the-new-blog` → content moved into project page `/projects/ansidev-dot-xyz-v0`
  - `flutter-cheatsheet` → no equivalent content anywhere in v3

## Decision (Option B)

Retire the `blog-v1.ansidev.xyz` host and route its traffic to blog-v3:

1. **Cloudflare edge** — one host-level 301 rule:
   `blog-v1.ansidev.xyz/*` → `https://ansidev.xyz` + same path.
   DNS record becomes a proxied dummy `A 192.0.2.1`, so no origin (Render) is
   involved and no Netlify domain alias is needed.
2. **blog-v3 `_redirects`** (Netlify publish dir, committed in `content/public/`)
   performs the path mapping with explicit literal rules (Netlify placeholders
   cannot strip a suffix; a generic `/posts/:slug.html` rule matches clean URLs
   too and emits a literal `:slug`):
   - the 14 matching legacy posts, each `/posts/<filename>.html` → `/posts/<filename>`
   - two explicit project-page mappings (legoiv, the-new-blog)
   - `flutter-cheatsheet` → home
   - `/about-me.html`, `/about-me/` → `/about`

Legacy `.html` URLs therefore take two hops (Cloudflare 301 → Netlify 301 →
clean URL); acceptable for SEO and keeps all path logic in the repo.

## Constraints

- No Cloudflare regex (`regex_replace` requires Business plan).
- Single Redirect rules quota on this plan: 10 rules; the plan uses 1.
- Deployment of `_redirects` requires a normal PR deploy/merge of `ansidev/blog`.
