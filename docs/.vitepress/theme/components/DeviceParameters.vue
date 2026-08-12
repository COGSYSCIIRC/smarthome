<script setup lang="ts">
import { computed } from 'vue';
import { data } from '../../data/inventory.data';

const props = defineProps<{ profileId: string }>();

const profile = computed(() => data.profiles.find((p) => p.id === props.profileId));

function range(cap: { min?: number; max?: number }): string {
  if (cap.min === undefined && cap.max === undefined) return '—';
  return `${cap.min ?? '−∞'} … ${cap.max ?? '∞'}`;
}
</script>

<template>
  <div v-if="profile" class="ciirc-table">
    <p>
      <strong>{{ profile.name }}</strong>
      — kategorie <code>{{ profile.category }}</code
      >, podporované modely:
      <code v-for="m in profile.expected_models" :key="m" style="margin-right: 6px">{{ m }}</code>
    </p>
    <table>
      <thead>
        <tr>
          <th>Parametr</th>
          <th>Vlastnost (source)</th>
          <th>Typ</th>
          <th>Jednotka</th>
          <th>Rozsah</th>
          <th>Zapisovatelný</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="cap in profile.capabilities" :key="cap.key">
          <td>
            <code>{{ cap.key }}</code>
          </td>
          <td>
            <code>{{ cap.source_property }}</code>
          </td>
          <td>{{ cap.value_type }}</td>
          <td>{{ cap.unit ?? '—' }}</td>
          <td>
            <template v-if="cap.values">{{ cap.values.join(' / ') }}</template>
            <template v-else>{{ range(cap) }}</template>
          </td>
          <td>{{ cap.commandable ? 'ano' : 'ne' }}</td>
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
