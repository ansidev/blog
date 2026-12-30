# Technical Design: mermaid-post-diagrams

## Overview

This feature lets readers see Mermaid diagrams rendered inside Markdown posts. It changes VitePress's post rendering path only for fences tagged `mermaid`; ordinary code fences keep the existing renderer. Mermaid is loaded in the browser when a Mermaid component mounts, so posts without diagrams do not need to render or initialize diagrams.

### Goals
- Render valid `mermaid` fenced blocks as diagrams.
- Keep original source visible with a concise error when rendering fails.
- Preserve existing presentation for other code fences and posts without Mermaid blocks.

### Non-Goals
- Rendering user-submitted or otherwise untrusted Markdown.
- Supporting fence aliases or diagram languages other than `mermaid`.
- Editing post content or adding diagram authoring tools.
- Fullscreen, zoom, pan, or export controls.

## Boundary Commitments

### This Spec Owns
- Recognition and conversion of `mermaid` fences in the VitePress Markdown pipeline.
- Client-side rendering of Mermaid source and user-visible render failure behavior.
- Registration of the local diagram component in the existing VitePress theme.

### Out of Boundary
- Non-Mermaid fence rendering and general post layout.
- Plain-text `llms` files generated with Markdown rendering disabled.
- User-generated Markdown, Mermaid click callbacks, HTML labels, and diagram authoring workflows.

### Allowed Dependencies
- VitePress's existing Markdown-It configuration hook and the renderer it provides.
- The existing Vue and Ansidev theme dependencies.
- The `mermaid` npm package, initialized with its default strict security level.

### Revalidation Triggers
- A change to the emitted Mermaid component tag or its `id`/`graph` props.
- A change to the Mermaid initialization or security configuration.
- A VitePress upgrade that changes Markdown configuration, custom component compilation, SSR, or client hydration behavior.

## Architecture

### Existing Architecture Analysis
- `.vitepress/config.ts` calls `defineWithDefaultThemeConfig`, sets `srcDir: 'content'`, and currently has no `markdown` configuration. It already configures a Vite plugin for RSS.
- `.vitepress/theme/index.ts` extends the Ansidev theme and registers local Vue components through `enhanceApp`.
- Post Markdown is compiled by VitePress. A separate loader creates `llms` text files with `render: false`, outside the rendered-page path.

### Architecture Pattern & Boundary Map

**Selected pattern:** a narrow Markdown fence adapter plus a browser-only Vue component. The adapter owns classification and preservation of default fences; the component owns diagram rendering and render errors. The theme only registers the component.

```mermaid
graph LR
  PostMarkdown --> FenceAdapter
  FenceAdapter -->|mermaid fence| DiagramComponent
  FenceAdapter -->|other fence| DefaultRenderer
  DiagramComponent --> Mermaid
  Theme --> DiagramComponent
```

**Existing patterns preserved:** VitePress configuration remains in `.vitepress/config.ts`; local components remain registered by the existing theme's `enhanceApp` method.

### Technology Stack

| Layer | Choice / Version | Role in Feature | Notes |
|-------|------------------|-----------------|-------|
| Site renderer | VitePress `2.0.0-alpha.16` | Markdown compilation, Vue component rendering, and site build | Existing dependency; verify the alpha's Markdown and hydration behavior with a build |
| Markdown extension | VitePress-provided Markdown-It instance | Recognize Mermaid fences and delegate other fences | No separate Markdown-It package required |
| Client component | Existing Vue `3.5.44` dependency | Render the diagram and expose source/error state | Load Mermaid only after client mount |
| Diagram renderer | `mermaid` `12.3.0` | Convert Mermaid source to SVG | Initialize once in strict security mode |
| Build runtime | Node.js 24 in deploy workflow | Build the static site | Satisfies Mermaid v12's documented Node requirement |

## File Structure Plan

### New Files
- `.vitepress/theme/components/MermaidDiagram.vue` — accepts the encoded diagram source, performs client rendering, and displays the source with a concise error if rendering fails.

### Modified Files
- `package.json` — add the Mermaid runtime dependency.
- `pnpm-lock.yaml` — lock the Mermaid dependency graph.
- `.vitepress/config.ts` — install a fence rule that handles only `mermaid` and delegates other languages to the existing fence renderer.
- `.vitepress/theme/index.ts` — register `MermaidDiagram` with the same theme component registration used by existing local components.

## Components and Interfaces

| Component | Domain/Layer | Intent | Req Coverage | Key Dependencies (P0/P1) | Contracts |
|-----------|--------------|--------|--------------|--------------------------|-----------|
| MarkdownFenceAdapter | VitePress configuration | Convert only Mermaid fences into a component tag and preserve the default fence path | 1.1, 2.1, 2.2 | VitePress Markdown-It (P0), MermaidDiagram (P0) | Fence renderer output |
| MermaidDiagram | Client presentation | Render source to SVG or show source and a concise failure message | 1.1, 1.2 | Mermaid (P0), Vue (P0) | Vue props |
| Theme registration | Existing theme | Make the local diagram component available to compiled post content | 1.1, 1.2 | MermaidDiagram (P0), Vue app (P0) | Component registration |

### Markdown Integration

| Field | Detail |
|-------|--------|
| Intent | Intercept only `mermaid` fences and preserve VitePress's renderer for all other fence languages. |
| Requirements | 1.1, 2.1, 2.2 |
| Dependencies | VitePress Markdown-It instance; registered MermaidDiagram component. |

**Contract:** The handler examines the first language token in a fence's info string. For `mermaid`, it emits the local component tag with a page-unique stable `id` and URI-encoded source. For every other language, it invokes the renderer rule that was active before installation with the original token and render arguments. It does not recognize `mmd` or infer a diagram from untagged source.

### MermaidDiagram Component

| Field | Detail |
|-------|--------|
| Intent | Render one Mermaid source block in the browser and keep its source available when rendering fails. |
| Requirements | 1.1, 1.2 |
| Dependencies | Vue; dynamically loaded Mermaid package. |

**Props contract:**

```typescript
interface MermaidDiagramProps {
  id: string
  graph: string
}
```

**Responsibilities & Constraints**
- Decode `graph` and load Mermaid only from the client mount lifecycle; do not call Mermaid during server rendering.
- Initialize Mermaid once with `startOnLoad: false` and `securityLevel: 'strict'`.
- Render with the supplied unique ID and display the generated SVG on success.
- On a render failure, display a concise generic error and the original source as escaped text; do not expose a stack trace or raw error details.
- Do not use Mermaid's `loose` security mode or enable click callbacks or HTML labels.

**Implementation Notes**
- **Integration**: `.vitepress/theme/index.ts` registers this component under the same name emitted by the Markdown adapter.
- **Validation**: Check valid and invalid Mermaid blocks, multiple Mermaid blocks in one post, a non-Mermaid code fence, a post without Mermaid, and the production site build.
- **Risks**: VitePress alpha behavior is not established by current documentation alone; the build and rendered-page check are required before accepting implementation.

## Requirements Traceability

| Requirement | Summary | Components | Interfaces | Flows |
|-------------|---------|------------|------------|-------|
| 1.1 | Render valid Mermaid fences as diagrams | MarkdownFenceAdapter, MermaidDiagram, Theme registration | Fence renderer output; Vue props | Post Markdown to Mermaid SVG |
| 1.2 | Preserve source and show concise error on failure | MermaidDiagram | Vue props | Mermaid render failure |
| 2.1 | Preserve other fenced code presentation | MarkdownFenceAdapter | Saved default fence renderer | Other fence to default renderer |
| 2.2 | Preserve posts without Mermaid blocks | MarkdownFenceAdapter, Theme registration | Existing VitePress rendering path | No Mermaid component is mounted |

## Error Handling

If dynamic import, parsing, or diagram rendering fails, the component remains usable: it shows the original diagram source as text and a concise generic error. Mermaid's raw exception is not shown. Failure handling stays local to the diagram component and does not fail rendering of the rest of the post.

## Testing Strategy

- Verify a valid Mermaid fence becomes a rendered diagram in a post.
- Verify invalid Mermaid source remains visible as text with a concise error and does not hide the rest of the post.
- Verify two Mermaid fences in one post render independently with unique IDs.
- Verify a non-Mermaid fence retains VitePress's existing code presentation.
- Verify a post without Mermaid retains its existing rendering.
- Run the production VitePress build to check the Markdown extension, client component registration, and SSR/hydration boundary against VitePress `2.0.0-alpha.16`.
