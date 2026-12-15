import { useTermRoutes } from '../../.vitepress/lib/terms'

// projects-by-tech/[slug].paths.ts
export default useTermRoutes('content/projects/**/!(index).md', 'techs')
