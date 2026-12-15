import { useTermRoutes } from '../../.vitepress/lib/terms'

// categories/[slug].paths.ts
export default useTermRoutes('content/posts/**/!(index).md', 'categories')
