# Requirements: listing-page-titles

## Project Description

Search engines, readers and social platforms all see the same `<title>` — `ansidev's blog` — on every generated listing page of the blog: `/categories`, `/tags`, `/archives`, `/projects` and each of their per-term routes (`/categories/<slug>`, `/tags/<slug>`, `/archives/<year>`, `/projects-by-tech/<slug>`). Only the home page legitimately carries the bare site title, so 179+ pages are currently indistinguishable in result lists, browser tabs and shared links, and the same duplicated value flows into `og:title` and `twitter:title`. In addition, `/categories/<slug>` and `/tags/<slug>` ship an empty `<h1>`, because the heading is populated only during client-side evaluation. The site needs each generated listing page to identify itself in the document title and social metadata, and to render a real server-side heading, while every page that already has an authored title keeps it unchanged.

## Requirements

### 1. Titles of the listing index pages

The blog site shall give each of the four listing index pages a document title that names its route.

**Acceptance Criteria**
- When `/categories` is rendered, the blog site shall use the document title `Categories` followed by the site-title suffix.
- When `/tags` is rendered, the blog site shall use the document title `Tags` followed by the site-title suffix.
- When `/archives` is rendered, the blog site shall use the document title `Archives` followed by the site-title suffix.
- When `/projects` is rendered, the blog site shall use the document title `Projects` followed by the site-title suffix.

### 2. Titles of the per-term listing pages

The blog site shall give each per-term listing page a document title that names both the route group and the term it lists.

**Acceptance Criteria**
- When `/categories/<slug>` is rendered, the blog site shall use the document title `Category: <display name>` followed by the site-title suffix.
- When `/tags/<slug>` is rendered, the blog site shall use the document title `Tag: <display name>` followed by the site-title suffix.
- When `/archives/<year>` is rendered, the blog site shall use the document title `Archives: <year>` followed by the site-title suffix.
- When `/projects-by-tech/<slug>` is rendered, the blog site shall use the document title `Projects: <display name>` followed by the site-title suffix.
- While rendering a per-term listing page, the blog site shall not use the bare site title as that page's document title.

### 3. Display-name fidelity

The blog site shall present each term with the spelling authors used, not with its route slug.

**Acceptance Criteria**
- When a term whose spelling differs from its slug is listed, the blog site shall display the authored spelling in the page heading and the document title.
- Where a term contains upper-case letters, symbols, spaces or non-ASCII characters, the blog site shall preserve them in the display name (for example `macOS`, `C#`, `CI/CD`, `Thông báo`).
- When the same term is recorded with two spellings that differ only in letter case, the blog site shall display the spelling that keeps its upper-case letters (for example `SSH` rather than `ssh`).

### 4. One page and one entry per term

The blog site shall publish exactly one listing page per term, regardless of how many spellings that term has in content.

**Acceptance Criteria**
- When two authored spellings resolve to the same listing route, the blog site shall publish exactly one page for that route.
- When a term index page lists terms, the blog site shall list each term once, using the same canonical display name used by that term's listing page.
- The blog site shall keep every existing listing route URL unchanged.

### 5. Server-rendered heading on category and tag pages

The blog site shall render a non-empty heading in the static HTML of each per-category and per-tag listing page.

**Acceptance Criteria**
- When the static HTML of `/categories/<slug>` is produced, the blog site shall include an `<h1>` whose text equals that category's display name.
- When the static HTML of `/tags/<slug>` is produced, the blog site shall include an `<h1>` whose text equals that tag's display name.
- While the page is rendered without client-side scripts having run, the blog site shall already show that heading.

### 6. Social and search metadata parity

The blog site shall keep each listing page's social metadata consistent with its document title.

**Acceptance Criteria**
- When any generated listing page's head is inspected, the blog site shall emit `og:title` and `twitter:title` values equal to that page's document title.
- When any generated listing page's head is inspected, the blog site shall emit a meta description that identifies the listed term or route and differs from the meta description of every other generated listing page.
- When any generated listing page's head is inspected, the blog site shall not emit the bare site title as its `og:title` or `twitter:title`.

### 7. Preservation of authored titles

The blog site shall not change the document title of any page that already declares one.

**Acceptance Criteria**
- When a post page is built, the blog site shall keep its existing document title unchanged.
- When `/about` or any `/products/*` page is built, the blog site shall keep its existing document title unchanged.
- When the home page is built, the blog site shall keep its existing document title and shall not gain the site-title suffix.

### 8. Title length budget

The blog site shall keep generated listing titles short enough to display without truncation in search results.

**Acceptance Criteria**
- When a listing page title is generated, the blog site shall keep the complete document title, including the site-title suffix, at or below 60 characters for every term present in content today.

### 9. Build-wide title uniqueness

The blog site shall not repeat a document title across generated pages.

**Acceptance Criteria**
- When the site is built, no two listing pages shall share the same document title.
- When the site is built, no listing page shall reuse the document title of a non-listing page.

### 10. Adjacent expectations

The blog site's existing indexing policy and generated artifacts shall be unaffected by this change.

**Acceptance Criteria**
- When the site is built, the blog site shall keep `/tags/*` and `/projects-by-tech/*` marked `noindex,follow` and shall keep them excluded from the sitemap.
- When the site is built, the blog site shall produce `sitemap.xml`, `feed.rss`, `llms.txt` and `llms-full.txt` with the same entries as before this change.
- When the project's linter runs on the changed sources, the blog site shall report no findings.

## Adjacent Expectations

- The listing route URLs, their slugs, and the set of published routes are owned by this feature; they must not change.
- Term content in posts and project pages is out of scope: this feature adopts the spellings already authored, it does not rewrite them.
- The heading text of `/projects` and `/projects-by-tech/<slug>` is out of scope; only their document titles change.
- A pre-existing duplication outside this feature's boundary stays as it is: `/products/resume-cli` and `/projects/resume-cli` share the title `Resume CLI`, and the same holds for `skill-manager-cli`. Those pages are marketing/project landing pages with unrelated content ownership, so this feature neither introduces nor fixes that duplication; it only guarantees that no listing page joins it.
