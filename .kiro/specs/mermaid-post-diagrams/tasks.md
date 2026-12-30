# Implementation Plan

- [x] 1. Add the Mermaid rendering dependency
  - Add Mermaid `12.3.0` as a runtime dependency and lock its dependency graph.
  - Confirm the deploy workflow's Node 24 runtime satisfies the package's documented engine requirement.
  - The package manifest and lockfile contain the dependency.
  - _Requirements: 1.1, 1.2_

- [ ] 2. Mermaid rendering
- [ ] 2.1 (P) Build the client diagram component
  - Load Mermaid only after client mount and initialize it once with `startOnLoad: false` and strict security.
  - Valid source appears as rendered SVG; invalid source remains visible with a concise error and no raw stack.
  - _Boundary: MermaidDiagram_
  - _Depends: 1_
  - _Requirements: 1.1, 1.2_

- [ ] 2.2 (P) Add the Mermaid-only Markdown fence adapter
  - Emit the design-defined `MermaidDiagram` tag with page-unique stable `id` and URI-encoded `graph` props for `mermaid` fences; this uses the design contract and does not require the component implementation to be complete.
  - Delegate other languages to the previously active fence renderer; posts without Mermaid keep the current path.
  - _Boundary: MarkdownFenceAdapter_
  - _Requirements: 1.1, 2.1, 2.2_

- [ ] 3. Register the diagram component in the theme
  - Register the local diagram component under the exact name emitted by the Markdown adapter.
  - The theme's `enhanceApp` registers `MermaidDiagram`; no other theme component registrations change.
  - _Depends: 2.1, 2.2_
  - _Requirements: 1.1, 1.2, 2.2_

- [ ] 4. Validate Mermaid rendering and existing-post regressions
- [ ] 4.1 Verify Mermaid rendering and build compatibility
  - Build the site using the VitePress alpha version and inspect a rendered page in a browser.
  - Verify valid source renders as SVG, two diagrams render independently, and invalid source stays visible with a concise error and no raw stack.
  - Confirm Mermaid loads only after client mount, uses strict security, and automatic page scanning is disabled.
  - _Boundary: MermaidDiagram, MarkdownFenceAdapter_
  - _Depends: 3_
  - _Requirements: 1.1, 1.2_

- [ ] 4.2 Verify non-Mermaid rendering is unchanged
  - Check that an ordinary language fence retains its existing code presentation.
  - Check that a post without a Mermaid fence retains its existing rendering.
  - _Boundary: MarkdownFenceAdapter_
  - _Depends: 3_
  - _Requirements: 2.1, 2.2_
