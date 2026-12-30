## Summary
- **Feature**: `mermaid-post-diagrams`
- **Discovery Scope**: Extension
- **Key Findings**:
  - VitePress exposes a Markdown-It customization hook; the repo has no existing custom Markdown fence handling.
  - The existing theme can register a local Vue component, and post Markdown is served from `content/`.
  - `vitepress-plugin-mermaid-viewer` handles Mermaid fences but its current component displays an error without preserving the original diagram source, which conflicts with approved requirement 1.2.

## Research Log

### VitePress integration points
- **Context**: Find a narrow place for Mermaid handling while preserving default code-block behavior.
- **Sources Consulted**: [VitePress Markdown Extensions](https://vitepress.dev/guide/markdown); repository `.vitepress/config.ts` and `.vitepress/theme/index.ts`.
- **Findings**:
  - VitePress uses Markdown-It and allows plugins through `markdown.config`.
  - This repository configures `srcDir: 'content'` and has no `markdown` configuration. It has an existing `vite.plugins` list for the RSS plugin.
  - The theme extends the Ansidev theme and registers local components through `enhanceApp`.
  - The posts loader that generates `llms` files sets `render: false`; this feature concerns rendered post pages, not that plain-text output.
- **Implications**: Add a narrow fence handler in `.vitepress/config.ts`; register the local Mermaid component in `.vitepress/theme/index.ts`. Leave non-Mermaid fence handling delegated to the existing renderer.

### Mermaid rendering and failure behavior
- **Context**: Verify a direct browser rendering API and security defaults for the source-preserving error behavior.
- **Sources Consulted**: [Mermaid Usage and JavaScript API](https://mermaid.js.org/config/usage.html); [Mermaid npm package](https://www.npmjs.com/package/mermaid).
- **Findings**:
  - Mermaid supports rendering a diagram definition through its JavaScript API and returns SVG output.
  - Mermaid's documented default security level is `strict`; `loose` allows HTML labels and click functionality and is not needed for this feature.
  - The npm page observed during discovery listed Mermaid `12.3.0`; its documentation states Node.js `>=22.12.0` for Mermaid v12. The repository deploy workflow uses Node 24.
- **Implications**: Load Mermaid only when a Mermaid component mounts, retain strict security, render the returned SVG, and show the original source plus a concise error on failure.

### Existing plugin evaluation
- **Context**: Assess whether an existing VitePress integration can satisfy the requirements without app-owned rendering behavior.
- **Sources Consulted**: [`vitepress-plugin-mermaid-viewer` configuration](https://syaning.github.io/vitepress-plugin-mermaid-viewer/configuration); [fence handler source](https://raw.githubusercontent.com/syaning/vitepress-plugin-mermaid-viewer/master/src/markdown.ts); [viewer component source](https://raw.githubusercontent.com/syaning/vitepress-plugin-mermaid-viewer/master/src/MermaidViewer.vue); [package manifest](https://raw.githubusercontent.com/syaning/vitepress-plugin-mermaid-viewer/master/package.json).
- **Findings**:
  - The plugin intercepts only `mermaid` and `mmd` fences and delegates other fences to Markdown-It's prior renderer.
  - The viewer runs rendering on mount and records a rendering error, but its error template does not display the original graph source.
  - The package is MIT licensed. Its manifest does not declare a supported VitePress version range; source-level integration points are plausible, but alpha compatibility is not documented.
- **Implications**: Do not use the plugin component because it cannot meet requirement 1.2 as shipped. Use Mermaid directly with a small local fence handler and component; validate the VitePress alpha integration with the site build.

## Architecture Pattern Evaluation

| Option | Description | Strengths | Risks / Limitations | Notes |
|--------|-------------|-----------|---------------------|-------|
| Existing VitePress Mermaid viewer plugin | Use its Markdown-It handler, Vite plugin, and client component | Existing diagram rendering, viewer controls, and fence delegation | Error UI hides source; no VitePress alpha compatibility matrix | Rejected for the source-preserving error requirement |
| Direct Mermaid integration | Local Markdown-It fence handler plus local client Vue component | Meets exact error and fallback behavior; minimal site-specific boundary | Site owns the fence adapter and error UI; alpha compatibility needs build validation | Selected |
| Build-time SVG generation | Convert diagrams before page rendering | Avoids client rendering | Adds a separate build pipeline and complicates per-page source errors | Rejected as unnecessary scope |

## Design Decisions

### Decision: Own the narrow Markdown and client rendering integration
- **Context**: The approved requirements require preserving invalid Mermaid source, which the evaluated viewer does not do.
- **Alternatives Considered**:
  1. Use the existing viewer package unchanged.
  2. Use Mermaid directly with a local Markdown-It fence handler and Vue component.
  3. Add a patch or wrapper around the viewer package's component.
- **Selected Approach**: Intercept only `mermaid` fences, delegate every other fence, and render Mermaid in a client-mounted component that retains source on failure.
- **Rationale**: It directly implements the approved output behavior with one narrow site-owned boundary and no plugin patch lifecycle.
- **Trade-offs**: The site owns the small integration and error UI. The VitePress alpha build remains a compatibility check.
- **Follow-up**: Verify multiple diagrams have unique render IDs, Mermaid is loaded only in the browser, and malformed syntax displays source plus a concise error.

## Risks & Mitigations
- VitePress `2.0.0-alpha.16` integration behavior may differ from current documentation — verify with the repository build and a rendered post containing Mermaid and ordinary fences.
- Mermaid's asynchronous module and renderer could be evaluated during server rendering — defer module loading and render calls until the component mounts in the browser.
- Mermaid output can contain generated HTML/SVG — retain Mermaid's `strict` security level and do not enable loose HTML labels or click callbacks.
- A render failure could hide source or expose an internal stack — render the source as escaped text and show a concise user-facing error.

## References
- [VitePress Markdown Extensions](https://vitepress.dev/guide/markdown) — Markdown-It extension hook.
- [Mermaid Usage and JavaScript API](https://mermaid.js.org/config/usage.html) — render API and security levels.
- [Mermaid npm package](https://www.npmjs.com/package/mermaid) — package and release metadata observed during discovery.
- [`vitepress-plugin-mermaid-viewer` configuration](https://syaning.github.io/vitepress-plugin-mermaid-viewer/configuration) — evaluated integration setup.
- [Plugin Markdown fence handler](https://raw.githubusercontent.com/syaning/vitepress-plugin-mermaid-viewer/master/src/markdown.ts) — Mermaid-only fence interception.
- [Plugin viewer component](https://raw.githubusercontent.com/syaning/vitepress-plugin-mermaid-viewer/master/src/MermaidViewer.vue) — error handling behavior that led to rejection.
