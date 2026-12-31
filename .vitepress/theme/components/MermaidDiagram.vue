<script lang="ts">
type Pele = typeof import('pele')

let pelePromise: Promise<Pele> | undefined

function getPele(): Promise<Pele> {
  if (!pelePromise) {
    pelePromise = import('pele')
  }
  return pelePromise
}

async function renderDiagram(source: string): Promise<string> {
  const { render } = await getPele()
  return render(source).svg
}
</script>

<script setup lang="ts">
import { useData } from 'vitepress'
import { onMounted, ref, watch } from 'vue'

const props = defineProps<{ id: string; graph: string }>()
const diagram = ref<HTMLElement>()
const zoom = ref(1)
const pan = ref({ x: 0, y: 0 })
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

function setZoom(nextZoom: number) {
  zoom.value = Math.min(3, Math.max(0.5, nextZoom))
}

function fitToView() {
  const viewport = diagram.value?.querySelector('.mermaid-diagram__svg')
  const svgElement = viewport?.querySelector('svg')
  if (!viewport || !svgElement) return

  const bounds = svgElement.getBBox()
  if (!bounds.width || !bounds.height) return

  const scale = Math.min(3, viewport.clientWidth / bounds.width, viewport.clientHeight / bounds.height)
  zoom.value = scale
  pan.value = { x: 0, y: Math.max(0, (viewport.clientHeight - bounds.height * scale) / 2) }
}

function zoomByWheel(event: WheelEvent) {
  setZoom(zoom.value * (event.deltaY < 0 ? 1.1 : 0.9))
}

function startPan(event: PointerEvent) {
  if (event.button !== 0 || (event.target as HTMLElement).closest('a, button')) return

  const viewport = event.currentTarget as HTMLElement
  const startX = event.clientX
  const startY = event.clientY
  const startPan = pan.value
  viewport.setPointerCapture(event.pointerId)

  function move(event: PointerEvent) {
    if (!(event.buttons & 1)) {
      stop()
      return
    }

    pan.value = {
      x: startPan.x + event.clientX - startX,
      y: startPan.y + event.clientY - startY,
    }
  }

  function stop() {
    viewport.removeEventListener('pointermove', move)
    viewport.removeEventListener('pointerup', stop)
    viewport.removeEventListener('pointercancel', stop)
    viewport.removeEventListener('lostpointercapture', stop)
    if (viewport.hasPointerCapture(event.pointerId)) {
      viewport.releasePointerCapture(event.pointerId)
    }
  }

  viewport.addEventListener('pointermove', move)
  viewport.addEventListener('pointerup', stop)
  viewport.addEventListener('pointercancel', stop)
  viewport.addEventListener('lostpointercapture', stop)
}

function toggleFullscreen() {
  if (document.fullscreenElement === diagram.value) {
    void document.exitFullscreen()
  } else {
    void diagram.value?.requestFullscreen()
  }
}

async function render() {
  svg.value = ''
  renderFailed.value = false
  try {
    svg.value = await renderDiagram(source)
  } catch {
    renderFailed.value = true
  }
}

onMounted(render)
watch(isDark, render)
</script>

<template>
  <div ref="diagram" :id="id" class="mermaid-diagram">
    <div class="mermaid-diagram__controls" aria-label="Diagram controls">
      <button type="button" aria-label="Zoom out" @click="setZoom(zoom / 1.2)">−</button>
      <span aria-live="polite">{{ Math.round(zoom * 100) }}%</span>
      <button type="button" aria-label="Zoom in" @click="setZoom(zoom * 1.2)">+</button>
      <button type="button" aria-label="Zoom to fit" @click="fitToView">Fit</button>
      <button type="button" aria-label="Toggle fullscreen" @click="toggleFullscreen">⛶</button>
    </div>
    <div
      v-if="svg"
      class="mermaid-diagram__svg"
      @wheel.prevent="zoomByWheel"
      @pointerdown="startPan"
    >
      <div :style="{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }" v-html="svg" />
    </div>
    <div v-else-if="renderFailed" class="mermaid-diagram__error" role="alert">
      <p>Diagram could not be rendered.</p>
      <pre>{{ source }}</pre>
    </div>
    <pre v-else class="mermaid-diagram__source">{{ source }}</pre>
  </div>
</template>

<style scoped>
.mermaid-diagram {
  --pele-bg: var(--vp-c-bg-soft);
  --pele-fg: var(--vp-c-text-1);
  --pele-muted: var(--vp-c-text-2);
  --pele-line: var(--vp-c-text-1);
  --pele-surface: var(--vp-c-bg);
  --pele-surface-alt: var(--vp-c-bg-alt);
  --pele-border: var(--vp-c-divider);
  --pele-accent: var(--vp-c-brand-1);
  --pele-font: var(--vp-font-family-base);
  margin: 1.75rem 0;
  padding: clamp(1rem, 3vw, 1.5rem);
  overflow-x: auto;
  border: 1px solid var(--vp-c-divider);
  border-radius: 0.875rem;
  background: var(--vp-c-bg-soft);
}

.mermaid-diagram__controls {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.mermaid-diagram__controls button {
  min-width: 2rem;
  min-height: 2rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 0.375rem;
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg);
  cursor: pointer;
}

.mermaid-diagram__controls span {
  min-width: 3ch;
  text-align: center;
  font-size: 0.85rem;
}

.mermaid-diagram:fullscreen {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  margin: 0;
  border: 0;
  border-radius: 0;
}

.mermaid-diagram:fullscreen .mermaid-diagram__svg {
  flex: 1;
  min-height: 0;
}

.mermaid-diagram__svg {
  display: flex;
  justify-content: center;
  overflow: auto;
  cursor: grab;
  touch-action: none;
}

.mermaid-diagram__svg:active {
  cursor: grabbing;
}

.mermaid-diagram__svg > div {
  flex: none;
  transform-origin: top center;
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
