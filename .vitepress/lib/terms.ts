import { useMarkdownFrontmatter, useSlug } from '@ansidev-oss/vitepress-theme-ansidev/composables'

export type TermRoute = { params: { slug: string; name: string } }

const isAllLowerCase = (value: string) => value === value.toLowerCase()

// Slugs are lossy, so one route can be reached by several authored spellings
// ("SSH" and "ssh"). Keep the spelling that preserves authoring: a value with
// upper-case letters beats an all-lower-case one, otherwise the smaller string
// wins, so the choice is deterministic for a given content set.
export const preferDisplayName = (candidate: string, current: string): string => {
  if (isAllLowerCase(candidate) !== isAllLowerCase(current)) return isAllLowerCase(candidate) ? current : candidate
  return candidate < current ? candidate : current
}

export const useCanonicalTerms = (pattern: string | string[], key: string): Map<string, string> => {
  const names = new Map<string, string>()
  for (const frontmatter of useMarkdownFrontmatter(pattern)) {
    const values = frontmatter[key]
    if (!Array.isArray(values)) continue
    for (const value of values) {
      if (typeof value !== 'string' || value.length === 0) continue
      const slug = useSlug(value)
      const existing = names.get(slug)
      names.set(slug, existing === undefined ? value : preferDisplayName(value, existing))
    }
  }
  return names
}

// VitePress dynamic-route paths(): one entry per slug, each carrying the display
// name so pages and transformPageData never have to reverse a slug.
export const useTermRoutes = (pattern: string | string[], key: string) => ({
  paths(): TermRoute[] {
    return [...useCanonicalTerms(pattern, key)].map(([slug, name]) => ({ params: { slug, name } }))
  },
})

export const canonicalizeTerms = (
  values: readonly string[] | undefined,
  terms: Map<string, string>,
): string[] | undefined => values?.map((value) => terms.get(useSlug(value)) ?? value)
