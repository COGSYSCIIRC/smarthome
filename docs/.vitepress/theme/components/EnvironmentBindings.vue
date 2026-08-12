<script setup lang="ts">
import { computed } from 'vue';
import { data } from '../../data/inventory.data';

const props = defineProps<{ environment: string }>();

const env = computed(() => data.environments.find((e) => e.environment === props.environment));

const roleName = (roleId: string) =>
  data.site.roles.find((r) => r.id === roleId)?.display_name ?? roleId;
</script>

<template>
  <div v-if="env" class="ciirc-table">
    <p>
      Prostředí <code>{{ env.environment }}</code> · lokalita <code>{{ env.site }}</code> ·
      commissioned:
      <span
        class="ciirc-badge"
        :class="env.commissioned ? 'ciirc-badge--ok' : 'ciirc-badge--warn'"
        >{{ env.commissioned ? 'ano' : 'ne' }}</span
      >
    </p>
    <table>
      <thead>
        <tr>
          <th>Role</th>
          <th>Popis</th>
          <th>Driver</th>
          <th>Model / friendly_name</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="b in env.bindings" :key="b.role">
          <td>
            <code>{{ b.role }}</code>
          </td>
          <td>{{ roleName(b.role) }}</td>
          <td>
            <span
              class="ciirc-badge"
              :class="b.driver === 'simulator' ? 'ciirc-badge--warn' : 'ciirc-badge--ok'"
              >{{ b.driver }}</span
            >
          </td>
          <td>
            <template v-if="b.expected_model">
              <code>{{ b.expected_model }}</code>
              <span v-if="b.friendly_name"> · {{ b.friendly_name }}</span>
            </template>
            <template v-else>—</template>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <div v-else class="ciirc-panel">
    <p class="ciirc-muted">
      Prostředí <code>{{ props.environment }}</code> nebylo nalezeno.
    </p>
  </div>
</template>
