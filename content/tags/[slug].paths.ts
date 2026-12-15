import { useTermRoutes } from '../../.vitepress/lib/terms'

// tags/[slug].paths.ts
export default useTermRoutes('content/posts/**/!(index).md', 'tags')
