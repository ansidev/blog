<script lang="ts">
type Mermaid = typeof import('mermaid').default

let mermaidPromise: Promise<Mermaid> | undefined
let renderQueue: Promise<void> = Promise.resolve()

function getMermaid(): Promise<Mermaid> {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then(({ default: mermaid }) => mermaid)
  }
  return mermaidPromise
}

function getThemeVariables(): Record<string, string> {
  const styles = getComputedStyle(document.documentElement)
  return {
    background: styles.getPropertyValue('--vp-c-bg-soft').trim(),
    primaryColor: styles.getPropertyValue('--vp-c-bg').trim(),
    primaryTextColor: styles.getPropertyValue('--vp-c-text-1').trim(),
    primaryBorderColor: styles.getPropertyValue('--vp-c-brand-1').trim(),
    lineColor: styles.getPropertyValue('--vp-c-text-2').trim(),
    secondaryColor: styles.getPropertyValue('--vp-c-bg-alt').trim(),
    secondaryTextColor: styles.getPropertyValue('--vp-c-text-1').trim(),
    secondaryBorderColor: styles.getPropertyValue('--vp-c-brand-2').trim(),
    tertiaryColor: styles.getPropertyValue('--vp-c-bg-elv').trim(),
    tertiaryTextColor: styles.getPropertyValue('--vp-c-text-1').trim(),
    tertiaryBorderColor: styles.getPropertyValue('--vp-c-divider').trim(),
    mainBkg: styles.getPropertyValue('--vp-c-bg').trim(),
    nodeBorder: styles.getPropertyValue('--vp-c-brand-1').trim(),
    clusterBkg: styles.getPropertyValue('--vp-c-bg-alt').trim(),
    clusterBorder: styles.getPropertyValue('--vp-c-divider').trim(),
    edgeLabelBackground: styles.getPropertyValue('--vp-c-bg').trim(),
    titleColor: styles.getPropertyValue('--vp-c-text-1').trim(),
    pie1: styles.getPropertyValue('--vp-c-brand-1').trim(),
    pie2: styles.getPropertyValue('--vp-c-brand-2').trim(),
    pie3: styles.getPropertyValue('--vp-c-brand-3').trim(),
    pieSectionTextColor: styles.getPropertyValue('--vp-c-text-1').trim(),
    pieLegendTextColor: styles.getPropertyValue('--vp-c-text-1').trim(),
    pieStrokeColor: styles.getPropertyValue('--vp-c-bg-soft').trim(),
    pieStrokeWidth: '2px',
    fontFamily: styles.getPropertyValue('--vp-font-family-base').trim(),
  }
}

function renderDiagram(id: string, source: string): Promise<string> {
  const result = renderQueue.then(async () => {
    const mermaid = await getMermaid()
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'base',
      themeVariables: getThemeVariables(),
    })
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
import { useData } from 'vitepress'
import { onMounted, ref, watch } from 'vue'

const props = defineProps<{ id: string; graph: string }>()
const { isDark } = useData()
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

async function render() {
  svg.value = ''
  renderFailed.value = false
  try {
    svg.value = await renderDiagram(props.id, source)
  } catch {
    renderFailed.value = true
  }
}

onMounted(render)
watch(isDark, render)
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
  margin: 1.75rem 0;
  padding: clamp(1rem, 3vw, 1.5rem);
  overflow-x: auto;
  border: 1px solid var(--vp-c-divider);
  border-radius: 0.875rem;
  background: var(--vp-c-bg-soft);
}

.mermaid-diagram__svg {
  display: flex;
  justify-content: center;
  overflow-x: auto;
}

.mermaid-diagram__svg :deep(svg) {
  max-width: 100%;
  height: auto;
  font-family: var(--vp-font-family-base);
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
