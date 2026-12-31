# Implementation Plan

- [x] 1. Add the Mermaid rendering dependency
  - Add Mermaid `12.3.0` as a runtime dependency and lock its dependency graph.
  - Confirm the deploy workflow's Node 24 runtime satisfies the package's documented engine requirement.
  - The package manifest and lockfile contain the dependency.
  - _Requirements: 1.1_

- [ ] 2. Mermaid rendering and fence handling
- [x] 2.1 (P) Build the client diagram component
  - Load Mermaid only after client mount and initialize it with `startOnLoad: false` and strict security.
  - Apply current VitePress theme variables; serialize render calls so multiple diagrams render independently.
  - Valid source appears as rendered SVG; invalid source remains visible with a concise error and no raw stack.
  - Zoom buttons and wheel input update the displayed percentage; scale remains between 50% and 300%; the fullscreen control toggles the selected diagram.
  - _Boundary: MermaidDiagram_
  - _Requirements: 1.1, 1.2, 3.1, 3.2, 3.3_
- [x] 2.2 (P) Add the Mermaid-only Markdown fence adapter
  - Emit the design-defined `MermaidDiagram` tag with a page-local stable `id` and URI-encoded `graph` props for lower-case `mermaid` fences.
  - Delegate other languages to the previously active fence renderer; posts without Mermaid keep the current path.
  - _Boundary: MarkdownFenceAdapter_
  - _Requirements: 1.1, 2.1, 2.2_

- [x] 3. Register the diagram component in the theme
  - Register the local diagram component under the exact name emitted by the Markdown adapter.
  - The theme's `enhanceApp` registers `MermaidDiagram`; no other theme component registrations change.
  - _Requirements: 1.1, 1.2_

- [ ] 4. Integrate the Mermaid guide and verify rendering behavior
- [ ] 4.1 Integrate supported Mermaid guidance with the rendered post
  - Update the guide examples to use supported lower-case `mermaid` fences and describe zoom, wheel zoom, fullscreen, ordinary code fences, and render-error fallback accurately.
  - Keep the post changes focused on supported Mermaid behavior.
  - Build and inspect the guide so its Mermaid examples render as diagrams in the published page.
  - _Boundary: Mermaid guide, MarkdownFenceAdapter, MermaidDiagram_
  - _Requirements: 4.1_
- [ ] 4.2 Verify Mermaid output and diagram controls
  - Verify valid examples render, invalid source remains visible with a concise error, and multiple diagrams render independently.
  - Verify zoom percentage updates, the 50% and 300% limits, and fullscreen entry and exit.
  - _Boundary: MermaidDiagram_
  - _Requirements: 1.1, 1.2, 3.1, 3.2, 3.3_
- [ ] 4.3 Verify ordinary code and Mermaid-free posts
  - Confirm an ordinary language fence retains VitePress's existing code presentation and the guide describes that behavior accurately.
  - Confirm a post without a Mermaid fence retains its existing rendering.
  - _Boundary: MarkdownFenceAdapter_
  - _Requirements: 2.1, 2.2, 4.2_
