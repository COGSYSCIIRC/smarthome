<script setup lang="ts">
import { computed } from 'vue';
import { data } from '../../data/inventory.data';

const props = defineProps<{ profileId: string }>();

const profile = computed(() => data.profiles.find((p) => p.id === props.profileId));

function flags(cap: any): string {
  const out: string[] = [];
  if (cap.commandable) out.push('commandable');
  if (cap.brightness) out.push('brightness');
  if (cap.color) out.push('color');
  return out.length ? out.join(', ') : '—';
}
</script>

<template>
  <div v-if="profile" class="ciirc-table">
    <table>
      <thead>
        <tr>
          <th>Capability</th>
          <th>HA komponenta</th>
          <th>device_class</th>
          <th>Vlastnosti</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="cap in profile.capabilities" :key="cap.key">
          <td>
            <code>{{ cap.key }}</code>
          </td>
          <td>
            <code>{{ cap.component }}</code>
          </td>
          <td>{{ cap.device_class ?? '—' }}</td>
          <td>{{ flags(cap) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
  <div v-else class="ciirc-panel">
    <p class="ciirc-muted">
      Profil <code>{{ props.profileId }}</code> nebyl v inventory nalezen.
    </p>
  </div>
</template>
