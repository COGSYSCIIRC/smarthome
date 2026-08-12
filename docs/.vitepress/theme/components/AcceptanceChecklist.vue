<script setup lang="ts">
const groups = [
  {
    title: 'Infrastruktura',
    items: [
      'Všechny kontejnery běží (Home Assistant, Zigbee2MQTT, Mosquitto, Caddy, controller, simulátor).',
      'Caddy reverzní proxy odpovídá na http://localhost:8080/ a /docs/.',
      'Controller /healthz vrací 200 a /readyz signalizuje připravenost.',
    ],
  },
  {
    title: 'Inventory a role',
    items: [
      'Všechny povinné role z inventory jsou přítomné a mají entitu v Home Assistantu.',
      'Žádná role není v driftu (/api/v1/drift je prázdný).',
      'MQTT availability každé role je online.',
    ],
  },
  {
    title: 'Funkční ověření',
    items: [
      'Senzory hlásí hodnoty v očekávaných rozsazích (teplota, vlhkost, osvětlení, baterie).',
      'Světla reagují na příkazy zapnutí/vypnutí i stmívání; barevné světlo mění barvu.',
      'Roleta najíždí do zadané pozice 0–100 %.',
      'Chytrá zásuvka a měřič spotřeby reportují stav a příkon.',
    ],
  },
  {
    title: 'Scénáře a bezpečnost',
    items: [
      'Simulační scénáře doběhnou bez chyby (např. visitor-enters, showroom-demo).',
      'Alarmové scénáře (device-offline, low-battery) vyvolají očekávané upozornění.',
      'Mutační API endpointy vyžadují bearer token; anonymní požadavek je odmítnut.',
      'V production prostředí je commissioned: true a žádná povinná role není na simulátoru.',
    ],
  },
];
</script>

<template>
  <div class="ciirc-panel">
    <p class="ciirc-panel__title">Acceptance checklist</p>
    <template v-for="group in groups" :key="group.title">
      <p style="font-weight: 600; margin: 12px 0 4px">{{ group.title }}</p>
      <ul class="ciirc-checklist">
        <li v-for="(item, i) in group.items" :key="i">{{ item }}</li>
      </ul>
    </template>
    <p class="ciirc-muted">
      Automatizovanou variantu spustíš přes <code>make acceptance</code> nebo
      <code>POST /api/v1/acceptance/run</code>; výsledky čti přes <code>/api/v1/acceptance</code>.
    </p>
  </div>
</template>
