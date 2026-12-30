<script lang="ts">
type Mermaid = typeof import('mermaid').default

let mermaidPromise: Promise<Mermaid> | undefined
let renderQueue: Promise<void> = Promise.resolve()

function getMermaid(): Promise<Mermaid> {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then(({ default: mermaid }) => {
      mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'dark' })
      return mermaid
    })
  }
  return mermaidPromise
}

function renderDiagram(id: string, source: string): Promise<string> {
  const result = renderQueue.then(async () => {
    const mermaid = await getMermaid()
    await mermaid.parse(source)
    return (await mermaid.render(`${id}-svg`, source)).svg
  })
  renderQueue = result.then(
    () => undefined,
    () => undefined,
  )
  return result
}
</script>

<script setup lang="ts">
import { onMounted, ref } from 'vue'

const props = defineProps<{ id: string; graph: string }>()
const source = decodeSource(props.graph)
const svg = ref('')
const renderFailed = ref(false)

function decodeSource(graph: string): string {
  try {
    return decodeURIComponent(graph)
  } catch {
    return graph
  }
}

onMounted(async () => {
  try {
    svg.value = await renderDiagram(props.id, source)
  } catch {
    renderFailed.value = true
  }
})
</script>

<template>
  <div :id="id" class="mermaid-diagram">
    <div v-if="svg" class="mermaid-diagram__svg" v-html="svg" />
    <div v-else-if="renderFailed" class="mermaid-diagram__error" role="alert">
      <p>Diagram could not be rendered.</p>
      <pre>{{ source }}</pre>
    </div>
    <pre v-else class="mermaid-diagram__source">{{ source }}</pre>
  </div>
</template>

<style scoped>
.mermaid-diagram {
  margin: 1.5rem 0;
  overflow-x: auto;
}

.mermaid-diagram__svg {
  display: flex;
  justify-content: center;
  overflow-x: auto;
}

.mermaid-diagram__svg :deep(svg) {
  max-width: 100%;
  height: auto;
}

.mermaid-diagram__error {
  padding: 0.75rem 1rem;
  border-inline-start: 3px solid var(--vp-c-danger-1);
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-soft);
}

.mermaid-diagram__error p {
  margin: 0 0 0.5rem;
  color: var(--vp-c-danger-1);
  font-size: 0.9rem;
}

.mermaid-diagram__error pre,
.mermaid-diagram__source {
  margin: 0;
  white-space: pre-wrap;
}
</style>
