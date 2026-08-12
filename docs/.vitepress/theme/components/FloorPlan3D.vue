<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { data } from '../../data/inventory.data';
import { drawFloorPlan, type RenderPlan } from '../floorplan-render';

const plan = computed(() => data.site.floor_plan as unknown as RenderPlan | undefined);

// Build phases: 0 = bare laboratory, then one per construction layer (by order).
const layers = computed(() =>
  [...(data.site.floor_plan?.construction ?? [])].sort((a, b) => a.order - b.order),
);
const maxPhase = computed(() => layers.value.length);
const phaseLabel = computed(() =>
  phase.value === 0
    ? 'Laboratoř (holý stav)'
    : `${phase.value}. ${layers.value[phase.value - 1]?.name ?? ''}`,
);
const phaseDetail = computed(() =>
  phase.value === 0
    ? 'OSB podlaha (holý stav).'
    : (() => {
        const l = layers.value[phase.value - 1];
        return l ? `${l.element} — ${l.profile}${l.note ? ' · ' + l.note : ''}` : '';
      })(),
);

const canvas = ref<HTMLCanvasElement | null>(null);
const yaw = ref(-0.62);
const pitch = ref(0.92);
const phase = ref(6);
let dark = false;
let raf = 0;

function isDark(): boolean {
  return typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
}

function render() {
  if (!canvas.value || !plan.value) return;
  drawFloorPlan(canvas.value, plan.value, {
    yaw: yaw.value,
    pitch: pitch.value,
    phase: phase.value,
    labels: true,
    dark,
  });
}

function schedule() {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(render);
}

// Pointer orbit.
let dragging = false;
let lastX = 0;
let lastY = 0;
function onDown(e: PointerEvent) {
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
  (e.target as Element).setPointerCapture?.(e.pointerId);
}
function onMove(e: PointerEvent) {
  if (!dragging) return;
  yaw.value += (e.clientX - lastX) * 0.008;
  pitch.value = Math.min(1.45, Math.max(0.2, pitch.value - (e.clientY - lastY) * 0.006));
  lastX = e.clientX;
  lastY = e.clientY;
  schedule();
}
function onUp() {
  dragging = false;
}

let observer: MutationObserver | null = null;
let onResize: (() => void) | null = null;

onMounted(() => {
  dark = isDark();
  phase.value = maxPhase.value;
  render();
  onResize = () => schedule();
  window.addEventListener('resize', onResize);
  observer = new MutationObserver(() => {
    const d = isDark();
    if (d !== dark) {
      dark = d;
      schedule();
    }
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
});

onBeforeUnmount(() => {
  cancelAnimationFrame(raf);
  if (onResize) window.removeEventListener('resize', onResize);
  observer?.disconnect();
});

watch([yaw, pitch, phase], schedule);

function resetView() {
  yaw.value = -0.62;
  pitch.value = 0.92;
  schedule();
}
</script>

<template>
  <div v-if="plan" class="fp3d">
    <div
      class="fp3d__stage"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointerleave="onUp"
    >
      <canvas ref="canvas" class="fp3d__canvas"></canvas>
      <div class="fp3d__hint">Táhni myší = otočení · posuvník = fáze stavby</div>
    </div>

    <div class="fp3d__controls">
      <div class="fp3d__phase">
        <strong>{{ phaseLabel }}</strong>
        <span class="fp3d__detail">{{ phaseDetail }}</span>
      </div>
      <input
        class="fp3d__slider"
        type="range"
        min="0"
        :max="maxPhase"
        step="1"
        v-model.number="phase"
        :aria-label="'Fáze stavby'"
      />
      <div class="fp3d__row">
        <div class="fp3d__ticks">
          <button
            v-for="n in maxPhase + 1"
            :key="n"
            class="fp3d__tick"
            :class="{ 'fp3d__tick--on': phase === n - 1 }"
            @click="phase = n - 1"
          >
            {{ n - 1 }}
          </button>
        </div>
        <button class="fp3d__reset" @click="resetView">Výchozí pohled</button>
      </div>
    </div>
  </div>
  <div v-else class="ciirc-panel">
    <p class="ciirc-muted">Lokalita nemá definovaný <code>floor_plan</code>.</p>
  </div>
</template>

<style scoped>
.fp3d {
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  overflow: hidden;
  background: var(--vp-c-bg-soft);
}
.fp3d__stage {
  position: relative;
  touch-action: none;
  cursor: grab;
}
.fp3d__stage:active {
  cursor: grabbing;
}
.fp3d__canvas {
  display: block;
  width: 100%;
  height: 460px;
}
.fp3d__hint {
  position: absolute;
  left: 10px;
  bottom: 8px;
  font-size: 11px;
  color: var(--vp-c-text-2);
  background: color-mix(in srgb, var(--vp-c-bg) 70%, transparent);
  padding: 2px 8px;
  border-radius: 6px;
  pointer-events: none;
}
.fp3d__controls {
  padding: 12px 14px 16px;
  border-top: 1px solid var(--vp-c-divider);
}
.fp3d__phase {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-bottom: 8px;
}
.fp3d__detail {
  font-size: 13px;
  color: var(--vp-c-text-2);
}
.fp3d__slider {
  width: 100%;
  accent-color: var(--vp-c-brand-1);
}
.fp3d__row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 6px;
}
.fp3d__ticks {
  display: flex;
  gap: 4px;
}
.fp3d__tick {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 12px;
  cursor: pointer;
}
.fp3d__tick--on {
  background: var(--vp-c-brand-1);
  color: #fff;
  border-color: var(--vp-c-brand-1);
}
.fp3d__reset {
  font-size: 12px;
  padding: 5px 10px;
  border-radius: 6px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  cursor: pointer;
}
</style>
