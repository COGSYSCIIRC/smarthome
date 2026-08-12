<script setup lang="ts">
import { onMounted, ref } from 'vue';

const state = ref<'loading' | 'ok' | 'offline'>('loading');
const payload = ref<any>(null);

const ENDPOINT = '/showroom-api/api/v1/release';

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
</script>

<template>
  <div class="ciirc-panel">
    <p class="ciirc-panel__title">
      Informace o release
      <span v-if="state === 'loading'" class="ciirc-badge ciirc-badge--warn">načítám…</span>
      <span v-else-if="state === 'ok'" class="ciirc-badge ciirc-badge--ok">načteno</span>
      <span v-else class="ciirc-badge ciirc-badge--offline">nedostupné</span>
    </p>

    <ul v-if="state === 'ok' && payload">
      <li v-if="payload.version">
        Verze: <code>{{ payload.version }}</code>
      </li>
      <li v-if="payload.gitSha || payload.git_sha || payload.commit">
        Commit: <code>{{ payload.gitSha ?? payload.git_sha ?? payload.commit }}</code>
      </li>
      <li v-if="payload.builtAt || payload.built_at || payload.buildTime">
        Sestaveno: <code>{{ payload.builtAt ?? payload.built_at ?? payload.buildTime }}</code>
      </li>
      <li v-if="payload.environment">
        Prostředí: <code>{{ payload.environment }}</code>
      </li>
    </ul>
    <p v-else-if="state === 'offline'" class="ciirc-muted">
      Endpoint <code>{{ ENDPOINT }}</code> není dostupný (controller neběží).
    </p>
  </div>
</template>
