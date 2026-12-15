---

home: true
layout: home
title: Categories
description: "Browse posts by category on ansidev's blog."
---

<script setup>
import { data as posts } from '../loaders/post.data'
</script>

<CategoriesPage :posts="posts" />
