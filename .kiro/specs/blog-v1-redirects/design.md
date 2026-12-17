# Design: blog-v1 redirects

## Overview

Two layers, each owning one concern:

| Layer | Lives in | Responsibility |
|-------|----------|----------------|
| Cloudflare Single Redirect rule | Cloudflare zone `ansidev.xyz` (applied via `cf`) | Retire host `blog-v1.ansidev.xyz`: 301 every request to `https://ansidev.xyz` + same path |
| Netlify `_redirects` | `content/public/_redirects` in `ansidev/blog` | Path mapping on `ansidev.xyz`: strip `.html`, project-page mappings, about page |

Rationale: Cloudflare cannot strip `.html` on this plan (`regex_replace` requires
Business), and the blog deploy pipeline ships `dist/` to Netlify manually, so
`_redirects` in the publish dir is the supported mechanism (netlify.toml at repo
root would not be read).

## Components

### 1. `content/public/_redirects` (blog-v3)

Static file copied by VitePress into `dist/_redirects`; deployed with every site
release. Rules use **explicit literal paths and relative targets**:

```
/posts/2019-02-07-legoiv-power-tool.html  /projects/legoiv-power-tool   301!
/posts/2019-06-25-the-new-blog.html       /projects/ansidev-dot-xyz-v0  301!
/posts/flutter-cheatsheet.html            /                             301!
/posts/<the 14 matching filenames>.html   /posts/<same filename>        301!
/about-me.html                            /about                        301!
```

`301!` forces the redirect even though `/posts/<slug>.html` files exist in the
publish directory. Relative targets keep the redirect on the requesting host, so
the same file works on the `staging--` alias and in production.

**Why not placeholders:** Netlify documents that a placeholder "matches a final
path segment including a file extension". A rule `/posts/:slug.html` is therefore
parsed as placeholder `:slug.html`; it also matches clean URLs and the destination
`:slug` is emitted literally (`https://ansidev.xyz/posts/:slug`). Verified on the
staging preview. Splats (`*`) are only allowed at the end of a path, so a generic
`.html` strip is not expressible in `_redirects`.

**Why not strip at Cloudflare:** `regex_replace` requires a Business plan on this
zone, and `substring()` only accepts literal start/end values, so the edge cannot
remove a trailing `.html` either.

### 2. Cloudflare DNS record `blog-v1.ansidev.xyz`

- Before: `CNAME ansidev-blog.onrender.com`, DNS-only.
- After: `A 192.0.2.1`, proxied (orange cloud). The origin address is a
  documentation-range placeholder; no traffic reaches it because the redirect
  rule fires at the edge.

### 3. Cloudflare ruleset `http_request_dynamic_redirect` (zone entrypoint)

One rule:

- Expression: `(http.host eq "blog-v1.ansidev.xyz")`
- Action: redirect, status 301, `preserve_query_string: true`
- Target expression: `concat("https://ansidev.xyz", http.request.uri.path)`

`concat` is available on the current plan; `regex_replace` is not.

## Request flows

1. `blog-v1/posts/x.html` → Cloudflare 301 → `ansidev.xyz/posts/x.html` →
   Netlify `_redirects` 301 → `ansidev.xyz/posts/x` (200).
2. `blog-v1/` → Cloudflare 301 → `ansidev.xyz/` (200).
3. `ansidev.xyz/posts/x.html` (direct, e.g. old v1-era link) → Netlify 301 →
   `ansidev.xyz/posts/x` (200).
4. Cached Render responses survive until the Cloudflare cache TTL (`s-maxage=300`)
   expires; after that the rule applies to every request.

## Error handling and edge cases

- Unknown paths on the legacy host still 301 to `ansidev.xyz` and then 404 there;
  no 404 is served from the legacy host.
- The `.html` rule is safe from loops: clean URLs do not match `:slug.html`.
- If the Cloudflare rule were removed while the dummy A record stayed, requests
  to the legacy host would return 522 — the redirect rule is the load-bearing part.

## Testing strategy

- Build check: `pnpm run build` → `dist/_redirects` present and identical to source.
- Edge check (curl against the live host):
  - `curl -I https://blog-v1.ansidev.xyz/posts/2019-05-20-hello-world-again.html`
    → 301, Location `https://ansidev.xyz/posts/2019-05-20-hello-world-again.html`
  - `curl -I https://blog-v1.ansidev.xyz/` → 301 `https://ansidev.xyz/`
  - cache-busting query on a cached URL to confirm the rule, then re-check after TTL.
- Post-deploy check: `ansidev.xyz/posts/<slug>.html` → 301 → `/posts/<slug>` (200);
  the three special paths land on their project pages.

## Out of scope

- Recovering or porting `flutter-cheatsheet` content (redirected to home).
- Deleting the Render service (can be done after DNS no longer points at it).
- Bulk Redirects / single-hop rewriting (would move path logic out of the repo).
