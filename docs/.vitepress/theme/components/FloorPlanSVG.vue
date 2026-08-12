<script setup lang="ts">
import { computed } from 'vue';
import { data } from '../../data/inventory.data';

const fp = computed(() => data.site.floor_plan);
const areaName = (id: string) => data.site.areas.find((a) => a.id === id)?.name ?? id;

const PAD = 24;
const SC = 0.06; // mm → svg units

const view = computed(() => {
  if (!fp.value) return { w: 0, h: 0 };
  return {
    w: fp.value.footprint.length_mm * SC + PAD * 2,
    h: fp.value.footprint.width_mm * SC + PAD * 2,
  };
});

const TINT: Record<string, string> = {
  entrance: '#d6e0d0',
  living: '#ded6bc',
  demo: '#d6d2e2',
  media: '#d2e0e0',
  energy: '#e6d6c4',
  _none: '#ece7dc',
};

function pt(x: number, y: number) {
  return `${x * SC + PAD},${y * SC + PAD}`;
}

const rooms = computed(() =>
  (fp.value?.rooms ?? []).map((r) => {
    const pts = r.polygon.map(([x, y]) => pt(x, y)).join(' ');
    let ax = 0;
    let ay = 0;
    for (const [x, y] of r.polygon) {
      ax += x;
      ay += y;
    }
    ax /= r.polygon.length;
    ay /= r.polygon.length;
    return {
      id: r.id,
      name: r.name,
      pts,
      cx: ax * SC + PAD,
      cy: ay * SC + PAD,
      fill: TINT[r.areas[0]] ?? TINT._none,
      areas: r.areas.map(areaName).join(', '),
    };
  }),
);

const openings = computed(() =>
  (fp.value?.openings ?? []).map((o) => ({
    id: o.id,
    kind: o.kind,
    x1: o.from[0] * SC + PAD,
    y1: o.from[1] * SC + PAD,
    x2: o.to[0] * SC + PAD,
    y2: o.to[1] * SC + PAD,
    color: o.kind === 'window' ? '#2b7fc4' : o.kind === 'pass' ? '#8a8f98' : '#c47a2b',
  })),
);

const columns = computed(() =>
  (fp.value?.obstacles ?? []).map((o) => {
    const xs = o.polygon.map((p) => p[0]);
    const ys = o.polygon.map((p) => p[1]);
    return {
      id: o.id,
      x: Math.min(...xs) * SC + PAD,
      y: Math.min(...ys) * SC + PAD,
      w: (Math.max(...xs) - Math.min(...xs)) * SC,
      h: (Math.max(...ys) - Math.min(...ys)) * SC,
    };
  }),
);
</script>

<template>
  <div v-if="fp" class="fpsvg">
    <svg :viewBox="`0 0 ${view.w} ${view.h}`" role="img" aria-label="Půdorys showroomu">
      <polygon
        v-for="r in rooms"
        :key="r.id"
        :points="r.pts"
        :fill="r.fill"
        stroke="#5b4a2c"
        stroke-width="2.2"
      />
      <rect
        v-for="c in columns"
        :key="c.id"
        :x="c.x"
        :y="c.y"
        :width="c.w"
        :height="c.h"
        fill="#b9b9bd"
        stroke="#6a6a70"
        stroke-width="1.5"
      />
      <line
        v-for="o in openings"
        :key="o.id"
        :x1="o.x1"
        :y1="o.y1"
        :x2="o.x2"
        :y2="o.y2"
        :stroke="o.color"
        stroke-width="4.5"
        stroke-linecap="round"
      />
      <text v-for="r in rooms" :key="'t' + r.id" :x="r.cx" :y="r.cy" class="fpsvg__label">
        {{ r.name }}
      </text>
    </svg>
    <p class="fpsvg__legend">
      <span><i class="fpsvg__sw" style="background: #c47a2b"></i> dveře</span>
      <span><i class="fpsvg__sw" style="background: #2b7fc4"></i> okno</span>
      <span><i class="fpsvg__sw" style="background: #8a8f98"></i> průchod</span>
      <span><i class="fpsvg__sw" style="background: #b9b9bd"></i> nosný sloup</span>
    </p>
  </div>
</template>

<style scoped>
.fpsvg {
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  padding: 12px;
  background: var(--vp-c-bg-soft);
}
.fpsvg svg {
  width: 100%;
  height: auto;
  display: block;
}
.fpsvg__label {
  font:
    600 13px system-ui,
    sans-serif;
  fill: #2a2010;
  text-anchor: middle;
  dominant-baseline: middle;
  paint-order: stroke;
  stroke: rgba(255, 255, 255, 0.7);
  stroke-width: 3px;
}
.fpsvg__legend {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin: 10px 2px 2px;
  font-size: 13px;
  color: var(--vp-c-text-2);
}
.fpsvg__sw {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 3px;
  vertical-align: -1px;
  margin-right: 4px;
}
</style>
