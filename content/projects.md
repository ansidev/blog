---

home: true
layout: home
title: Projects
description: "Side projects and open-source tools built by ansidev."
---

<script setup>
import { data as projects } from '../loaders/project.data'
</script>

<ProjectsPage :projects="projects" />
