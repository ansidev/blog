# Requirements: blog-v1 redirects

## Requirement 1: Legacy host redirects to blog-v3

**When** a request reaches `https://blog-v1.ansidev.xyz<path>`, the **Redirect
System** shall respond with HTTP 301 to `https://ansidev.xyz<path>`, preserving
the path and query string.

### Acceptance criteria

- `https://blog-v1.ansidev.xyz/posts/2019-05-20-hello-world-again.html` → `301 https://ansidev.xyz/posts/2019-05-20-hello-world-again.html`
- `https://blog-v1.ansidev.xyz/` → `301 https://ansidev.xyz/`
- `https://blog-v1.ansidev.xyz/unknown-path` → `301 https://ansidev.xyz/unknown-path`
- No Render origin is contacted; `blog-v1.ansidev.xyz` no longer serves the old site.

## Requirement 2: Legacy `.html` post URLs resolve to clean blog-v3 URLs

**When** `https://ansidev.xyz/posts/<slug>.html` is requested (arriving from the
legacy host or directly), the **Redirect System** shall respond with HTTP 301 to
`https://ansidev.xyz/posts/<slug>`.

### Acceptance criteria

- `/posts/2021-04-23-force-ssh-client-to-use-given-private-key-identity-file.html` → `301 /posts/2021-04-23-force-ssh-client-to-use-given-private-key-identity-file`
- The 14 matching legacy filenames are enumerated explicitly; no pattern rule is used.
- Clean URLs (`/posts/<slug>`) and unrelated `/posts/*.html` paths are unaffected:
  clean URLs return 200, unknown `.html` paths return 404.

## Requirement 3: Unmigrated blog-v1 posts resolve to their new location

**When** a legacy post URL has no matching v3 post, the **Redirect System** shall
301 to the page that now holds its content, or to the home page when no
equivalent exists.

### Acceptance criteria

- `/posts/2019-02-07-legoiv-power-tool.html` → `301 https://ansidev.xyz/projects/legoiv-power-tool`
- `/posts/2019-06-25-the-new-blog.html` → `301 https://ansidev.xyz/projects/ansidev-dot-xyz-v0`
- `/posts/flutter-cheatsheet.html` → `301 https://ansidev.xyz/`

## Requirement 4: Legacy about page redirects

**When** `/about-me.html` or `/about-me/` is requested, the **Redirect System**
shall respond with HTTP 301 to `https://ansidev.xyz/about`.

### Acceptance criteria

- `/about-me.html` → `301 https://ansidev.xyz/about`
- `/about-me/` → `301 https://ansidev.xyz/about`

## Requirement 5: Redirects ship with the normal deploy

**When** the blog is built, the redirect rules shall be present in the Netlify
publish directory as `_redirects`, so a standard `ansidev/blog` deploy applies
them without extra infrastructure.

### Acceptance criteria

- `pnpm run build` produces `dist/_redirects` containing the rules above.
- No build script or CI change is required beyond the committed file in `content/public/`.
