<script setup lang="ts">
import { onMounted, ref } from 'vue';

const state = ref<'loading' | 'ok' | 'offline'>('loading');
const items = ref<any[]>([]);

const ENDPOINT = '/showroom-api/api/v1/drift';

onMounted(async () => {
  if (typeof window === 'undefined') return;
  try {
    const res = await fetch(ENDPOINT, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    items.value = Array.isArray(data) ? data : (data.drift ?? data.items ?? []);
    state.value = 'ok';
  } catch {
    state.value = 'offline';
  }
});
</script>

<template>
  <div class="ciirc-panel">
    <p class="ciirc-panel__title">
      Drift (inventory vs. skutečný stav)
      <span v-if="state === 'loading'" class="ciirc-badge ciirc-badge--warn">načítám…</span>
      <span v-else-if="state === 'ok' && items.length === 0" class="ciirc-badge ciirc-badge--ok"
        >bez driftu</span
      >
      <span v-else-if="state === 'ok'" class="ciirc-badge ciirc-badge--error"
        >{{ items.length }} položek</span
      >
      <span v-else class="ciirc-badge ciirc-badge--offline">nedostupné</span>
    </p>

    <ul v-if="state === 'ok' && items.length">
      <li v-for="(item, i) in items" :key="i">
        <code>{{ typeof item === 'string' ? item : JSON.stringify(item) }}</code>
      </li>
    </ul>
    <p v-else-if="state === 'ok'" class="ciirc-muted">
      Skutečný stav odpovídá inventory — žádné odchylky.
    </p>
    <p v-else-if="state === 'offline'" class="ciirc-muted">
      Endpoint <code>{{ ENDPOINT }}</code> není dostupný (controller neběží).
    </p>
  </div>
</template>
