<script setup lang="ts">
import { data } from '../../data/inventory.data';
</script>

<template>
  <div class="ciirc-table">
    <table>
      <thead>
        <tr>
          <th>ID scénáře</th>
          <th>Název</th>
          <th>Popis</th>
          <th>Kroky</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="s in data.scenarios" :key="s.id">
          <td>
            <code>{{ s.id }}</code>
          </td>
          <td>{{ s.name }}</td>
          <td>{{ s.description }}</td>
          <td>
            <ol style="margin: 0; padding-left: 18px">
              <li v-for="(step, i) in s.steps" :key="i">
                <code>{{ step.raw }}</code>
              </li>
            </ol>
          </td>
        </tr>
      </tbody>
    </table>
    <div class="ciirc-panel">
      <p class="ciirc-panel__title">Spuštění scénáře</p>
      <p class="ciirc-muted">
        Toto je pouze čtecí přehled. Scénář spustíš přes
        <code>POST /showroom-api/api/v1/scenarios/&lt;scenario&gt;/run</code>, který vyžaduje
        controller bearer token. Token se v dokumentaci nezobrazuje ani neukládá — čti jej z
        <code>runtime/secrets/bootstrap-credentials.txt</code> na hostiteli.
      </p>
    </div>
  </div>
</template>
