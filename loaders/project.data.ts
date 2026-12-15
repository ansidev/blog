import type { Project } from '@ansidev-oss/vitepress-theme-ansidev'
import { createContentLoader } from 'vitepress'
import { canonicalizeTerms, useCanonicalTerms } from '../.vitepress/lib/terms'

declare const data: Project[]

export { data }

const techs = useCanonicalTerms('content/projects/**/!(index).md', 'techs')

export default createContentLoader('projects/**/!(index).md', {
  excerpt: '<!-- more -->',
  transform(raw): Project[] {
    return raw
      .map(({ url, frontmatter, excerpt }) => ({
        title: frontmatter.title,
        url,
        showcaseUrl: frontmatter.showcaseUrl,
        repositoryUrl: frontmatter.repositoryUrl,
        excerpt,
        license: frontmatter.license,
        licenseUrl: frontmatter.licenseUrl,
        developmentStatus: frontmatter.developmentStatus,
        techs: canonicalizeTerms(frontmatter.techs, techs),
        date: new Date(frontmatter.date),
      }))
      .sort((a, b) => b.date.getTime() - a.date.getTime())
  },
})
