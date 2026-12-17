# Requirements: solve-resolve-post-enhancement

## Project Description

The blog post "The difference between `solve` and `resolve`" (`/english/the-difference-between-solve-and-resolve`) is stuck around positions 15-18 in US search results for its target queries. Ranks 1-10 lead with a direct answer, a comparison table, and worked examples; this post opens with two dictionary definitions and a quote, so readers get no scannable answer above the fold and search engines have thin extractable content. The blog needs this post enhanced in place with a direct answer, a `solve` vs `resolve` comparison table, practical examples, and a dedicated `resolved` vs `solved` section, while preserving its URL and existing content.

## Requirements

### 1. Direct answer at the top of the post

The blog post shall present a direct answer to the `solve` vs `resolve` question before its detailed sections.

**Acceptance Criteria**
- When the post is read, the blog post shall present a direct answer stating the difference between `solve` and `resolve` before the `Meanings` section.
- The direct answer shall state that `solve` focuses on finding an answer to a problem, while `resolve` focuses on ending a problem conclusively.
- The direct answer shall mention the difference between the past participles `solved` and `resolved`.
- The direct answer shall be no longer than three sentences.

### 2. Comparison table

The blog post shall include a comparison table contrasting `solve` and `resolve`.

**Acceptance Criteria**
- The blog post shall include a table comparing `solve` and `resolve`.
- The comparison table shall contrast the two verbs on core meaning, focus (answer vs ending), typical objects/contexts, and past-participle use.
- When the post is rendered, the comparison table shall appear as a table with a header row and at least three compared rows.

### 3. Practical examples

The blog post shall include practical example sentences for the verbs and their past participles.

**Acceptance Criteria**
- The blog post shall include practical example sentences for each of `solve`, `resolve`, `solved`, and `resolved`.
- Each example sentence shall be a natural, grammatically correct sentence illustrating the distinction stated in the direct answer.

### 4. Dedicated "resolved vs solved" section

The blog post shall include a dedicated section distinguishing the past participles `resolved` and `solved`.

**Acceptance Criteria**
- The blog post shall include a dedicated section whose heading names both `resolved` and `solved`.
- The section shall distinguish `solved` (a solution to a problem has been found/implemented) from `resolved` (a problem or issue has been dealt with conclusively).
- The section shall note that `resolve`/`resolved` can describe a conclusion reached even when the outcome is not ideal or satisfactory.
- The section shall include at least one example sentence for each of `solved` and `resolved`.

### 5. Preservation of existing content and URL

The blog post shall keep its existing published identity and supporting content intact.

**Acceptance Criteria**
- The blog post shall keep its permalink `/english/the-difference-between-solve-and-resolve`.
- The blog post shall keep its existing frontmatter values (title, date, author, categories, tags).
- The blog post shall keep the substance of its existing `Meanings`, `More details`, and `References` sections, including the definitions and reference links.
- The blog site shall not modify any post other than `content/posts/2022-08-24-the-difference-between-solve-and-resolve.md`.

### 6. Render and lint quality

The enhanced blog post shall render and lint cleanly.

**Acceptance Criteria**
- When the site is built, the blog post shall render the direct answer, comparison table, examples, and `resolved` vs `solved` section without raw Markdown markers or broken markup.
- When the project's linter runs on the changed source, the linter shall report no findings.

## Adjacent Expectations

- Other posts, site configuration, theme, content loaders, and scripts are out of scope for this feature.
- The post's title and slug are unchanged, so its document title and social metadata are unaffected.
- The enhancement is content-only: no new pages, routes, or dependencies are introduced.
