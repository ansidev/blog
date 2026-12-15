---

home: true
layout: home
title: Archives
description: "Browse posts by publication year on ansidev's blog."
---

<script setup>
import { data as posts } from '../loaders/post.data'
</script>

<ArchivesPage :posts="posts" />
