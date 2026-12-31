# Requirements Document

## Introduction
Readers of Markdown posts need Mermaid diagrams to appear as diagrams and need basic controls to inspect them. The Mermaid guide must describe the supported behavior accurately. Posts must continue to present ordinary code blocks as code and preserve their existing rendering when they do not contain Mermaid diagrams.

## Boundary Context
- **In scope**: Rendering lower-case `mermaid` fenced blocks in blog posts, retaining their source when rendering fails, providing diagram zoom and fullscreen controls, and keeping the Mermaid guide's examples and claims accurate.
- **Out of scope**: User-submitted Markdown, diagram authoring, unrelated post edits, and diagram languages or fence aliases other than `mermaid`.
- **Adjacent expectations**: Fenced blocks tagged with other languages and posts without Mermaid fences retain their existing presentation.

## Requirements

### Requirement 1: Mermaid diagram rendering
**Objective:** As a post reader, I want Mermaid source rendered as a diagram, so that I can understand the visual relationships in the post.

#### Acceptance Criteria
1. When a reader views a Markdown post containing a lower-case `mermaid` fenced block with valid source, the blog site shall display that block as a rendered diagram.
2. If a `mermaid` fenced block cannot be rendered, the blog site shall keep its original source visible and show a concise rendering error.

### Requirement 2: Existing post rendering
**Objective:** As a post reader, I want unrelated code and posts to retain their current presentation, so that Mermaid support does not change other content.

#### Acceptance Criteria
1. When a reader views a Markdown post containing a fenced code block whose language is not `mermaid`, the blog site shall retain that block's existing code presentation.
2. When a reader views a Markdown post with no `mermaid` fenced blocks, the blog site shall retain the post's existing rendering.

### Requirement 3: Diagram inspection controls
**Objective:** As a post reader, I want to adjust and enlarge a rendered diagram, so that I can inspect its details.

#### Acceptance Criteria
1. When a reader uses a diagram's zoom controls or scrolls over the diagram, the blog site shall adjust the diagram's displayed scale and show the current scale as a percentage.
2. The blog site shall keep a diagram's displayed scale between 50% and 300%.
3. When a reader activates a diagram's fullscreen control, the blog site shall toggle that diagram between its normal and fullscreen presentation.

### Requirement 4: Mermaid usage guidance
**Objective:** As a post author, I want the Mermaid guide to describe supported behavior accurately, so that I can follow its examples and explain the feature correctly.

#### Acceptance Criteria
1. When the Mermaid guide includes a Mermaid example, the blog site shall render that example according to the supported Mermaid fence behavior.
2. The Mermaid guide shall describe supported diagram controls and ordinary code fence presentation without claiming unsupported behavior.
