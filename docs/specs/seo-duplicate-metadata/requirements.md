# Requirements: seo-duplicate-metadata

## Project Description

The blog's search and social metadata still duplicates values that BLOG-7 did not cover. In the current build, the home page, `/about`, the MariaDB/MySQL Docker post, and all 21 `/projects/<slug>` pages emit the same site-level meta description; the `/products/resume-cli` and `/projects/resume-cli` pages (and the two `skill-manager-cli` pages) share a document title; and the per-category and per-year listing pages remain in the search index and sitemap despite their thin content. Readers therefore see undifferentiated snippets and social previews, and search engines receive conflicting signals about which of 24 URLs to rank. The blog needs a unique, accurate description on each named page and on every project page, distinct document titles for the two product/project pairs, and a `noindex, follow` policy on the thin per-category and per-year pages — while keeping every other authored title, the existing `tags`/`projects-by-tech` policy, and the generated sitemap, RSS, and llms artifacts intact.

## Requirements

### 1. Unique descriptions for the named key pages

The blog site shall give the home page, the about page, and the MariaDB post a description that identifies that page rather than the site as a whole.

**Acceptance Criteria**

- When the home page is built, the blog site shall emit a `<meta name="description">` value that differs from the site-level fallback description.
- When `/about` is built, the blog site shall emit a `<meta name="description">` value that differs from the site-level fallback description.
- When the MariaDB/MySQL Docker post is built, the blog site shall emit a `<meta name="description">` value that differs from the site-level fallback description.
- When any of those three pages is built, the blog site shall emit a non-empty description that names that page's subject.

### 2. Unique descriptions for project pages

The blog site shall give every project page a description drawn from that project's own content.

**Acceptance Criteria**

- When any `/projects/<slug>` page is built, the blog site shall emit a non-empty `<meta name="description">` that summarises that project.
- When any `/projects/<slug>` page is built, the blog site shall not emit the site-level fallback description.
- When two project pages are built, the blog site shall not emit the same description for both.

### 3. Description uniqueness across the indexed site

The blog site shall not repeat a meta description across pages that search engines are allowed to index.

**Acceptance Criteria**

- When the site is built, no two pages without a `noindex` robots directive shall share the same `<meta name="description">` value.
- When a page is marked `noindex`, the blog site may reuse another page's description without failing this requirement.

### 4. Description parity in social metadata

The blog site shall keep a page's social and search descriptions consistent.

**Acceptance Criteria**

- When any page with a page-specific description is built, the blog site shall emit an `og:description` value equal to that page's `<meta name="description">`.
- When any page with a page-specific description is built, the blog site shall emit a `twitter:description` value equal to that page's `<meta name="description">`.

### 5. Distinct titles for the product/project page pairs

The blog site shall stop the `resume-cli` and `skill-manager-cli` product pages from sharing a document title with their project pages.

**Acceptance Criteria**

- When `/products/resume-cli` and `/projects/resume-cli` are built, the blog site shall emit different document titles for the two pages.
- When `/products/skill-manager-cli` and `/projects/skill-manager-cli` are built, the blog site shall emit different document titles for the two pages.
- When either product page is built, the blog site shall keep its navigation label unchanged (`Resume CLI` and `skill-manager-cli`).
- When either project page is built, the blog site shall keep its project listing label unchanged.

### 6. Document-title uniqueness across the indexed site

The blog site shall not repeat a document title across pages that search engines are allowed to index.

**Acceptance Criteria**

- When the site is built, no two pages without a `noindex` robots directive shall share the same `<title>` value.
- When the site is built, the blog site shall satisfy document-title uniqueness without exempting any indexed page.

### 7. Thin category pages kept out of the index and sitemap

The blog site shall mark per-category listing pages as crawlable but not indexable.

**Acceptance Criteria**

- When `/categories/<slug>` is built, the blog site shall emit `<meta name="robots" content="noindex,follow">`.
- When the sitemap is generated, the blog site shall omit every `/categories/<slug>` URL.
- When `/categories` (the category index page) is built, the blog site shall keep its current indexability.

### 8. Thin archive pages kept out of the index and sitemap

The blog site shall mark per-year archive pages as crawlable but not indexable.

**Acceptance Criteria**

- When `/archives/<year>` is built, the blog site shall emit `<meta name="robots" content="noindex,follow">`.
- When the sitemap is generated, the blog site shall omit every `/archives/<year>` URL.
- When `/archives` (the archive index page) is built, the blog site shall keep its current indexability.

### 9. Preservation of existing policy and generated artifacts

The blog site shall not regress the adjacent metadata behaviour established by BLOG-7.

**Acceptance Criteria**

- When the site is built, the blog site shall keep `/tags/*` and `/projects-by-tech/*` marked `noindex,follow` and excluded from the sitemap.
- When the site is built, the blog site shall keep every post title other than the two product/project pairs unchanged.
- When the site is built, the blog site shall keep the home page's existing document title and its absent site-title suffix.
- When the site is built, the blog site shall still produce `sitemap.xml`, `feed.rss`, `llms.txt` and `llms-full.txt` with the same entry set as before this change, apart from the category and archive URLs removed by requirements 7 and 8.

### 10. Automated metadata verification

The project shall provide an automated check that fails when the metadata guarantees above regress.

**Acceptance Criteria**

- When the site is built and the metadata check runs, the check shall fail if two indexed pages share a document title.
- When the site is built and the metadata check runs, the check shall fail if two indexed pages share a meta description.
- When the site is built and the metadata check runs, the check shall fail if a per-category or per-year page lacks `noindex,follow` or still appears in the sitemap.
- When the project linter runs on the changed sources, the project shall report no findings.

## Adjacent Expectations

- The site-level fallback description is unchanged; it remains the safety net for any future page without a page-specific description.
- Slugs, permalinks, canonical URLs, and the set of published routes are unchanged.
- Post content and post titles are out of scope except for the MariaDB post's description and the two product/project title pairs.
- The `verify-titles` command's existing listing-page checks remain in force; this feature adds metadata checks rather than replacing them.
