<script setup lang="ts">
const steps = [
  'Ověř, že role existuje v inventory (inventory/sites/ciirc-showroom.yaml) a v production.yaml má driver zigbee2mqtt.',
  'Zkontroluj, že Zigbee koordinátor je připojen a Zigbee2MQTT běží (kontejner zigbee2mqtt).',
  'Otevři párovací okno příkazem `make commission ROLE=<role>` (permit-join na omezenou dobu).',
  'Uveď fyzické zařízení do párovacího režimu podle výrobce (obvykle podržet tlačítko 5–10 s).',
  'Počkej, až se zařízení objeví v Zigbee2MQTT a controller detekuje shodu očekávaného modelu.',
  'Ověř, že hlášený model odpovídá poli expected_model v production.yaml.',
  'Zapiš skutečnou IEEE adresu zařízení do bindings.<role>.ieee_address v production.yaml.',
  'Zavři párovací okno (permit-join se ukončí automaticky po vypršení limitu).',
  'Spusť reconcile (`POST /api/v1/provision/reconcile`), aby vznikly entity v Home Assistantu.',
  'Zkontroluj stav a drift přes /api/v1/status a /api/v1/drift — role nesmí být v driftu.',
  'Po zapojení všech povinných rolí nastav commissioned: true v production.yaml.',
];
</script>

<template>
  <div class="ciirc-panel">
    <p class="ciirc-panel__title">Checklist párování Zigbee zařízení</p>
    <ul class="ciirc-checklist">
      <li v-for="(step, i) in steps" :key="i">{{ step }}</li>
    </ul>
    <p class="ciirc-muted">
      Nikdy nevymýšlej IEEE adresy — jsou externím vstupem z reálného párování a validují se
      fail-fast při deploymentu.
    </p>
  </div>
</template>
