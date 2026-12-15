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

const tagFilter = useSlugFilter(params.value?.slug)
const tagName = computed(() => params.value?.name ?? '')
const postsByTag = computed(() => data.filter(post => {
  const filteredTags = post.tags.filter(tagFilter)
  return filteredTags.length === 1
}))
</script>

<PostsPage :title="tagName" :posts="postsByTag" />
