# Brief: mermaid-post-diagrams

## Problem
Readers of Markdown posts need diagrams written in Mermaid to appear as diagrams. Today, VitePress handles fenced blocks through its default Markdown rendering, and this site has no Mermaid integration.

## Current State
Posts live under `content/posts/` and are rendered by VitePress. The site has no custom Markdown fence renderer and no Mermaid dependency. The existing custom theme can register client components.

## Desired Outcome
A fenced block tagged `mermaid` in a post renders as a Mermaid diagram. Other fenced blocks keep VitePress's existing code presentation, and posts without Mermaid fences keep their existing rendering.

## Approach
Use Mermaid directly with a narrow repository-owned Markdown-It fence handler and client Vue component. The handler will replace only `mermaid` fences with the component while delegating every other fence to VitePress's existing renderer. The component will render valid diagrams in the browser and keep the source visible with a concise error when rendering fails. The repository uses VitePress `2.0.0-alpha.16`, so confirm the integration with a site build. The existing `vitepress-plugin-mermaid-viewer` was evaluated but rejected because its error UI does not retain the source as required.

## Scope
- **In**: Render `mermaid` fences in Markdown posts as diagrams; retain default rendering for all other fences; validate existing post rendering without Mermaid fences; add only the dependencies and theme/config wiring needed for this behavior.
- **Out**: User-submitted or otherwise untrusted Markdown; new diagram authoring UI; changes to post content unrelated to Mermaid; additional diagram languages.

## Boundary Candidates
- Markdown-It fence recognition and HTML/component output in VitePress configuration.
- Client-side Mermaid initialization and Vue component registration in the existing theme.
- Build-time compatibility between the integration and the repository's VitePress alpha version.

## Out of Boundary
- Editing existing posts to add diagrams.
- Supporting Mermaid in non-post content pipelines such as generated plain-text or LLM output.
- Custom diagram styling or interactive viewer features beyond what is required to render diagrams.

## Upstream / Downstream
- **Upstream**: VitePress Markdown-It configuration, Vite plugin configuration, Mermaid, and the existing Vue theme.
- **Downstream**: Markdown post readers and the static site build.

## Existing Spec Touchpoints
- **Extends**: None.
- **Adjacent**: `blog-v1-redirects`, which is unrelated and remains unchanged.

## Constraints
- The current repository declares VitePress `2.0.0-alpha.16`; verify the Markdown-It integration and client-only rendering with the site build.
- Mermaid's strict security mode should remain enabled; this feature does not enable diagram HTML labels or click callbacks.
- Ordinary code fences and posts with no Mermaid block must retain current rendering.
