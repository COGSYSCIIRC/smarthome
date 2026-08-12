<script setup lang="ts">
import { onMounted, ref } from 'vue';

const state = ref<'loading' | 'ok' | 'offline'>('loading');
const payload = ref<any>(null);

const ENDPOINT = '/showroom-api/api/v1/status';

onMounted(async () => {
  if (typeof window === 'undefined') return;
  try {
    const res = await fetch(ENDPOINT, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    payload.value = await res.json();
    state.value = 'ok';
  } catch {
    state.value = 'offline';
  }
});

function count(obj: unknown): number {
  if (Array.isArray(obj)) return obj.length;
  if (obj && typeof obj === 'object') return Object.keys(obj as object).length;
  return 0;
}
</script>

<template>
  <div class="ciirc-panel">
    <p class="ciirc-panel__title">
      Stav systému
      <span v-if="state === 'loading'" class="ciirc-badge ciirc-badge--warn">načítám…</span>
      <span v-else-if="state === 'ok'" class="ciirc-badge ciirc-badge--ok">online</span>
      <span v-else class="ciirc-badge ciirc-badge--offline">nedostupné</span>
    </p>

    <template v-if="state === 'ok' && payload">
      <ul>
        <li v-if="payload.environment">
          Prostředí: <code>{{ payload.environment }}</code>
        </li>
        <li v-if="payload.site">
          Lokalita: <code>{{ payload.site }}</code>
        </li>
        <li v-if="payload.commissioned !== undefined">
          Commissioned: <code>{{ payload.commissioned }}</code>
        </li>
        <li v-if="payload.roles">
          Rolí: <code>{{ count(payload.roles) }}</code>
        </li>
        <li v-if="payload.drift !== undefined">
          Drift položek: <code>{{ count(payload.drift) }}</code>
        </li>
      </ul>
    </template>
    <p v-else-if="state === 'offline'" class="ciirc-muted">
      Endpoint <code>{{ ENDPOINT }}</code> není dostupný. Živý stav se zobrazí, jen když běží
      controller (např. po <code>make up</code>). Při buildu dokumentace je tato sekce záměrně
      prázdná.
    </p>
  </div>
</template>
