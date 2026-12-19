# Requirements Document

## Introduction

The blog publishes posts whose document title is composed as `<authored title> | ansidev's blog`. Twenty-eight post pages on this branch's base (29 on current main, which adds an English twin) currently exceed the 60-character search-display budget (the longest renders 97 characters), so search results truncate the headline and the primary search phrase is buried behind filler words. This feature brings every over-budget post document title within 60 characters, leads each shortened title with the post's primary search phrase, keeps URLs, slugs and all other post content unchanged, and adds a verification check that fails when a post title regresses past the budget.

## Boundary Context

- **In scope**: the document title of post pages; the authored titles of posts whose document title currently exceeds the budget; a post-title length assertion added to the repository's title verification.
- **Out of scope**: post URLs and slugs; post bodies, headings, excerpts, tags, categories and dates; the site-title suffix and the title template; listing pages (`/categories`, `/tags`, `/archives`, `/projects`, `/projects-by-tech` and their per-term routes); `/about`, `/projects/*`, `/products/*` and the home page; theme-package changes.
- **Adjacent expectations**: `listing-page-titles` remains the owner of listing-page document titles, and its existing assertions must keep passing; this feature changes post document titles only.

## Requirements

### Requirement 1: Post document title length budget

**Objective:** As a reader, I want each post's document title to fit the search-result display budget, so that the headline is shown in full instead of being cut off.

#### Acceptance Criteria

1. When any post page is rendered, the blog site shall produce a document title of at most 60 characters, including the site-title suffix.
2. When a post's authored title plus the site-title suffix exceeds 60 characters, the blog site shall use a shortened authored title that keeps the complete document title at or below 60 characters.
3. The blog site shall count title length in characters (Unicode code points), not bytes.
4. The blog site shall render the authored title as authored, without truncating, eliding or padding it at render time.
5. While a post's document title is already at or below 60 characters, the blog site shall keep that post's authored title unchanged.

### Requirement 2: Primary search phrase leading

**Objective:** As a reader scanning search results, I want the post's main subject to lead the title, so that I can identify the topic before any truncation.

#### Acceptance Criteria

1. When a post document title is shortened, the blog site shall begin the title with the post's primary search phrase, meaning the leading words name the specific subject a reader would search for rather than a generic verb phrase.
2. When a post document title is shortened, the blog site shall keep wording that identifies the post's subject and shall not reduce the title to a generic phrase.

### Requirement 3: Title accuracy and uniqueness

**Objective:** As a reader, I want each post title to identify exactly one post and match its content, so that I can trust the search result.

#### Acceptance Criteria

1. When the site is built, no two post pages shall share the same document title.
2. When a post document title is shortened, the blog site shall keep the title consistent with that post's subject.
3. When the site is built, no post document title shall be empty or equal the bare site title.

### Requirement 4: Preservation of URLs, content and other page titles

**Objective:** As the site owner, I want title changes to leave links and content intact, so that existing traffic, references and other pages keep working.

#### Acceptance Criteria

1. When a post title is shortened, the blog site shall keep that post's URL and slug unchanged.
2. When a post title is shortened, the blog site shall keep that post's body, headings, excerpt, tags, categories and date unchanged.
3. When a listing, home, about, product or project page is built, the blog site shall keep its document title unchanged.
4. When a post title is shortened, the blog site shall keep the post's `og:title`, `twitter:title` and structured-data headline consistent with its document title.

### Requirement 5: Post-title regression guard

**Objective:** As the site maintainer, I want an automated check that fails when a post title exceeds the budget, so that the state cannot regress.

#### Acceptance Criteria

1. The blog site shall provide a verification check that reports a failure when any built post document title exceeds 60 characters.
2. The verification check shall report a failure when any built post document title is empty or equals the bare site title.
3. While all post document titles are within the budget, the verification check shall pass.
4. The verification check shall keep the existing listing-page title assertions passing.
5. When the repository's deployment workflow builds the site, the workflow shall run the verification check and shall not deploy when the check fails.
