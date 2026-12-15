---
home: true
layout: home
---

<script setup>
import { useSlugFilter } from '@ansidev-oss/vitepress-theme-ansidev'
import { useData } from 'vitepress'
import { computed } from 'vue'
import { data } from '../../loaders/post.data'

const { params } = useData()

const categoryFilter = useSlugFilter(params.value?.slug)
const categoryName = computed(() => params.value?.name ?? '')
const postsByCategory = computed(() => data.filter(post => {
  const filteredCategories = post.categories.filter(categoryFilter)
  return filteredCategories.length === 1
}))
</script>

<PostsPage :title="categoryName" :posts="postsByCategory" />
