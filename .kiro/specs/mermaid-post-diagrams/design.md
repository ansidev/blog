# Technical Design: mermaid-post-diagrams

## Overview

This feature renders lower-case `mermaid` fences in blog posts as diagrams. Readers can zoom each rendered diagram, view the current scale, and toggle fullscreen. A failed diagram render leaves its source visible with a concise error. The Mermaid guide documents these supported behaviors and uses examples that the site can render.

Ordinary code fences continue through VitePress's existing renderer. Posts without Mermaid fences retain the existing rendering path.

### Goals
- Render supported Mermaid fences and preserve source on rendering failure.
- Provide zoom and fullscreen controls with a bounded scale from 50% through 300%.
- Keep the Mermaid guide's examples and claims aligned with the rendered behavior.
- Preserve the existing presentation of non-Mermaid fences and Mermaid-free posts.

### Non-Goals
- Rendering user-submitted Markdown or supporting other diagram languages and fence aliases.
- Diagram authoring, pan, or export controls.
- Editing post content unrelated to Mermaid behavior.

## Boundary Commitments

### This Spec Owns
- Recognition and conversion of lower-case `mermaid` fences in blog post Markdown.
- Client-side Mermaid rendering, source-preserving failure output, zoom, scale display, and fullscreen behavior.
- Registration of the local diagram component in the existing theme.
- Accuracy of the Mermaid guide's examples and feature claims.

### Out of Boundary
- Rendering of other fenced languages and general post layout.
- User-generated Markdown and plain-text `llms` output.
- Mermaid features beyond rendering, zoom, and fullscreen, including authoring, pan, export, HTML labels, and click callbacks.

### Allowed Dependencies
- VitePress's Markdown-It configuration hook and prior fence renderer.
- Existing Vue and Ansidev theme dependencies.
- Mermaid `12.3.0`, initialized with strict security.
- The browser Fullscreen API for the component's fullscreen control.

### Revalidation Triggers
- Changes to the emitted `MermaidDiagram` tag or its `id` and `graph` props.
- Changes to Mermaid initialization, security configuration, scale limits, or fullscreen behavior.
- A VitePress upgrade that changes Markdown configuration, component compilation, SSR, or hydration behavior.

## Architecture

### Existing Architecture Analysis
- `.vitepress/config.ts` owns VitePress configuration and intercepts only the lower-case `mermaid` language token. It delegates all other fences to the renderer that was active before the adapter was installed.
- `.vitepress/theme/index.ts` extends the existing theme and registers local Vue components through `enhanceApp`.
- `.vitepress/theme/components/MermaidDiagram.vue` dynamically loads Mermaid on the client, renders the source, and owns diagram-specific state and controls.
- The Mermaid guide is a post under `content/posts/`. The `llms` loader uses `render: false` and remains outside this rendered-page feature.

### Architecture Pattern & Boundary Map
**Selected pattern:** narrow Markdown fence adapter plus one client-side Vue component. The post is the user-facing documentation surface; it does not own rendering behavior.

```mermaid
graph LR
  PostMarkdown --> FenceAdapter
  FenceAdapter -->|mermaid fence| DiagramComponent
  FenceAdapter -->|other fence| DefaultRenderer
  DiagramComponent --> Mermaid
  DiagramComponent --> BrowserFullscreen
  Theme --> DiagramComponent
```

The adapter owns fence classification and default-renderer delegation. The component owns diagram rendering, error fallback, scale state, and fullscreen state. The theme only registers the component.

### Technology Stack

| Layer | Choice / Version | Role in Feature | Notes |
|-------|------------------|-----------------|-------|
| Site renderer | VitePress `2.0.0-alpha.16` | Markdown compilation and page rendering | Existing dependency; build and rendered-page checks cover alpha integration |
| Markdown extension | VitePress-provided Markdown-It instance | Mermaid-only fence handling | Other fence tokens go to the saved renderer |
| Client component | Vue `3.5.44` | Diagram display and controls | Existing theme registration pattern |
| Diagram renderer | Mermaid `12.3.0` | Convert diagram source to SVG | Dynamically loaded; strict security |
| Browser API | Fullscreen API | Toggle a diagram's fullscreen presentation | Used only after a reader activates the control |

## File Structure Plan

### Modified Files
- `.vitepress/config.ts` — handle only `mermaid` fences and delegate other fences unchanged.
- `.vitepress/theme/components/MermaidDiagram.vue` — render Mermaid source, show failure fallback, and provide zoom and fullscreen controls.
- `.vitepress/theme/index.ts` — register the component emitted by the Markdown adapter.
- `content/posts/2026-12-30-using-mermaid-diagrams-in-blog-posts.md` — keep examples valid and explain the supported controls and ordinary fence behavior.
- `.kiro/specs/mermaid-post-diagrams/requirements.md` — state user-visible behavior and boundaries.
- `.kiro/specs/mermaid-post-diagrams/design.md` — define component responsibilities and integration contracts.
- `.kiro/specs/mermaid-post-diagrams/tasks.md` — provide executable implementation and validation work aligned with the requirements.

## Components and Interfaces

| Component | Domain/Layer | Intent | Req Coverage | Key Dependencies (P0/P1) | Contracts |
|-----------|--------------|--------|--------------|--------------------------|-----------|
| MarkdownFenceAdapter | VitePress configuration | Convert only Mermaid fences and preserve default fence handling | 1.1, 2.1, 2.2, 4.1 | Markdown-It renderer (P0), MermaidDiagram (P0) | Fence output |
| MermaidDiagram | Client presentation | Render one diagram and own error and inspection controls | 1.1, 1.2, 3.1, 3.2, 3.3 | Vue (P0), Mermaid (P0), Fullscreen API (P1) | Vue props and local state |
| Theme registration | Existing theme | Expose the local component to compiled post content | 1.1, 1.2 | MermaidDiagram (P0) | Component name |
| Mermaid guide | Post content | Show valid examples and explain supported behavior | 4.1, 4.2 | Rendered post path (P0) | User-facing prose and examples |

### MarkdownFenceAdapter
- Reads the first token from a fence's info string and handles it only when it equals lower-case `mermaid`.
- Emits `MermaidDiagram` with a page-local stable ID and URI-encoded diagram source.
- Calls the previously active fence renderer with the original tokens and arguments for every other language.
- Does not treat `mmd` or untagged source as Mermaid.

### MermaidDiagram

```typescript
interface MermaidDiagramProps {
  id: string
  graph: string
}
```

- Decodes the source and loads Mermaid from the client mount path; Mermaid is not invoked during server rendering.
- Renders the source as SVG using strict security and the current VitePress theme variables.
- On parse, import, or render failure, keeps the source visible as escaped text and shows a concise generic error.
- Owns the displayed scale. Button and wheel interactions update the scale, which remains between 0.5 and 3.0 and is shown as a percentage.
- Uses the browser Fullscreen API to enter or exit fullscreen for the diagram container.
- Queues Mermaid render calls so diagram instances do not initialize or render concurrently.

## Requirements Traceability

| Requirement | Summary | Components | Interfaces | Flows |
|-------------|---------|------------|------------|-------|
| 1.1 | Render valid Mermaid fences | MarkdownFenceAdapter, MermaidDiagram, Theme registration | Fence output; Vue props | Post Markdown to SVG |
| 1.2 | Preserve source and show an error on failure | MermaidDiagram | Vue props and render state | Render failure fallback |
| 2.1 | Preserve other code fences | MarkdownFenceAdapter | Saved default fence renderer | Non-Mermaid fence delegation |
| 2.2 | Preserve Mermaid-free posts | MarkdownFenceAdapter, Theme registration | Existing VitePress path | No diagram component mount |
| 3.1 | Adjust zoom and display percentage | MermaidDiagram | Local scale state | Button or wheel input |
| 3.2 | Bound diagram scale from 50% to 300% | MermaidDiagram | Local scale invariant | Scale clamping |
| 3.3 | Toggle fullscreen | MermaidDiagram | Browser Fullscreen API | Control activation |
| 4.1 | Keep Mermaid guide examples renderable | Mermaid guide, MarkdownFenceAdapter, MermaidDiagram | Post Markdown | Guide example rendering |
| 4.2 | Keep guide claims aligned with controls and code fences | Mermaid guide | User-facing prose | Guide content review |

## Error Handling

If dynamic import, parsing, or SVG rendering fails, the component shows the original source as escaped text with a concise generic error. It does not expose raw exception details, and a diagram failure does not hide the rest of the post. Fullscreen API failures are not converted into diagram render failures.

## Testing Strategy

- Build the site and inspect the Mermaid guide in a browser to verify that supported Mermaid examples render as SVG.
- Verify invalid Mermaid source remains visible with a concise error while surrounding post content remains available.
- Verify multiple Mermaid blocks render independently.
- Verify zoom buttons and wheel input update the percentage, clamp at 50% and 300%, and fullscreen toggles the selected diagram.
- Verify an ordinary language fence retains its existing code presentation and a Mermaid-free post retains its existing rendering.
- Review the Mermaid guide's examples and prose against the supported fence, zoom, fullscreen, error, and ordinary-code behavior.
