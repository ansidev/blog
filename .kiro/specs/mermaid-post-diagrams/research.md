## Summary
- **Feature**: `mermaid-post-diagrams`
- **Discovery Scope**: Extension
- **Key Findings**:
  - VitePress's Markdown-It hook and the local theme component registration remain the narrow integration points.
  - The implemented component supports rendering fallback, zoom controls, wheel zoom, a 50%–300% scale range, and fullscreen.
  - The approved scope now includes those controls and accuracy updates to the Mermaid guide; ordinary fences remain delegated to VitePress.

## Research Log

### VitePress and theme integration
- **Context**: Preserve ordinary code fences while rendering Mermaid in post pages.
- **Sources Consulted**: [VitePress Markdown Extensions](https://vitepress.dev/guide/markdown); `.vitepress/config.ts`; `.vitepress/theme/index.ts`.
- **Findings**:
  - The repository's `markdown.config` hook saves the previous fence renderer and calls it for languages other than lower-case `mermaid`.
  - The adapter emits a `MermaidDiagram` component, registered by the existing theme's `enhanceApp` method.
  - The `llms` loader uses unrendered source and remains separate from the rendered post path.
- **Implications**: Keep the adapter and theme registration seams. Verify ordinary code blocks and Mermaid-free pages alongside Mermaid pages.

### Mermaid rendering and failure behavior
- **Context**: Preserve invalid diagram source and avoid exposing parser internals.
- **Sources Consulted**: [Mermaid Usage and JavaScript API](https://mermaid.js.org/config/usage.html); [Mermaid npm package](https://www.npmjs.com/package/mermaid); `.vitepress/theme/components/MermaidDiagram.vue`.
- **Findings**:
  - Mermaid `12.3.0` is dynamically imported by the client component and initialized with strict security.
  - Failed rendering sets an error state; the template shows a generic message and the source as text.
  - Render calls are serialized through a module-level queue.
- **Implications**: Keep Mermaid client-side and strict. Validate both valid output and source-preserving failure behavior.

### Reconciliation after PR #30
- **Context**: The issue reported drift between the approved design, current component behavior, and the Mermaid guide.
- **Sources Consulted**: `.vitepress/config.ts`; `.vitepress/theme/components/MermaidDiagram.vue`; `content/posts/2026-12-30-using-mermaid-diagrams-in-blog-posts.md`; existing `design.md` and `tasks.md`.
- **Findings**:
  - The component exposes zoom buttons, wheel zoom, a visible percentage, a 50%–300% clamp, and fullscreen, although the previous design listed zoom and fullscreen as non-goals.
  - The Mermaid guide documents fence recognition and ordinary code fences but does not explain the diagram controls.
  - Existing implementation tasks do not describe validating the controls or checking guide accuracy.
- **Implications**: The user approved retaining the implemented controls and updating the spec and guide. Requirements, design, tasks, and post content must now include the same behavior.

## Architecture Pattern Evaluation

| Option | Description | Strengths | Risks / Limitations | Notes |
|--------|-------------|-------------------|---------------------|-------|
| VitePress Mermaid viewer plugin | Use its Markdown-It handler and viewer | Existing integration and viewer controls | Its error view omits original source; alpha compatibility is not declared | Rejected because source preservation is required |
| Direct Mermaid integration | Local fence adapter and Vue component | Exact control over failure output and narrow fence handling | Site owns integration and must verify VitePress alpha behavior | Existing selected approach |
| Build-time SVG generation | Convert diagrams before page rendering | Avoids client rendering | Adds a separate pipeline and does not fit component controls | Rejected as unnecessary |

## Design Decisions

### Decision: Keep the local Mermaid integration
- **Context**: The required error fallback must preserve source, and the site already owns a local component with the needed behavior.
- **Alternatives Considered**:
  1. Use the viewer plugin unchanged.
  2. Keep the direct Mermaid integration.
  3. Replace the current implementation with build-time SVG generation.
- **Selected Approach**: Keep the local adapter and Vue component, delegating non-Mermaid fences to the previous renderer.
- **Rationale**: It meets the source-preserving error behavior and uses existing VitePress/theme extension points.
- **Trade-offs**: The repository owns the small integration and validates compatibility with its VitePress alpha version.
- **Follow-up**: Verify rendering, independent IDs, failure fallback, and ordinary fence delegation.

### Decision: Include the existing diagram inspection controls
- **Context**: The component already provides zoom, wheel input, a percentage, bounded scale, and fullscreen, while the previous approved design excluded those behaviors.
- **Alternatives Considered**:
  1. Remove the controls to restore rendering-only scope.
  2. Keep the controls and update the approved requirements, design, tasks, and guide.
- **Selected Approach**: Keep the implemented controls and make their behavior part of the feature contract.
- **Rationale**: This preserves the current reader experience and matches the user's selected planning direction.
- **Trade-offs**: Validation must cover control behavior in addition to diagram rendering and fence regressions.
- **Follow-up**: Check percentage updates, both scale limits, and fullscreen entry/exit in the rendered page.

## Risks & Mitigations
- VitePress alpha behavior may differ from current documentation — build and inspect the rendered Mermaid guide.
- Mermaid import or render failures could hide source or expose internals — retain escaped source and a concise generic error.
- Mermaid render calls are shared across component instances — keep serialization and verify multiple diagrams render independently.
- Browser fullscreen behavior may vary — exercise the control in the target browser and keep it isolated from rendering failure state.

## References
- [VitePress Markdown Extensions](https://vitepress.dev/guide/markdown) — Markdown-It extension hook.
- [Mermaid Usage and JavaScript API](https://mermaid.js.org/config/usage.html) — render API and security configuration.
- [Mermaid npm package](https://www.npmjs.com/package/mermaid) — dependency metadata.
- [VitePress Mermaid viewer configuration](https://syaning.github.io/vitepress-plugin-mermaid-viewer/configuration) — evaluated alternative.
