import type { Post } from '@ansidev-oss/vitepress-theme-ansidev'
import { createContentLoader } from 'vitepress'
import { canonicalizeTerms, useCanonicalTerms } from '../.vitepress/lib/terms'

declare const data: Post[]

export { data }

// One authored spelling per term, so the listings never show SSH and ssh (or
// Makefile and makefile) as separate badges for the same page.
const categories = useCanonicalTerms('content/posts/**/!(index).md', 'categories')
const tags = useCanonicalTerms('content/posts/**/!(index).md', 'tags')

export default createContentLoader('posts/**/!(index).md', {
  excerpt: '<!-- more -->',
  transform(raw): Post[] {
    return raw
      .map(({ url, frontmatter, excerpt }) => ({
        type: frontmatter.type,
        title: frontmatter.title,
        author: frontmatter.author,
        gravatar: frontmatter.gravatar,
        twitter: frontmatter.twitter,
        url,
        excerpt: excerpt?.replace('<p>', '').replace('</p>\n', ''),
        date: new Date(frontmatter.date as string),
        categories: canonicalizeTerms(frontmatter.categories, categories),
        tags: canonicalizeTerms(frontmatter.tags, tags),
      }))
      .sort((a: Post, b: Post) => b.date.getTime() - a.date.getTime())
  },
})
