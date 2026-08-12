<script setup>
import { data } from '../.vitepress/data/inventory.data'
const site = data.site
const fp = site.floor_plan
const areaName = (id) => site.areas.find((a) => a.id === id)?.name ?? id
const layers = fp ? [...fp.construction].sort((a, b) => a.order - b.order) : []
const roomsForArea = (id) => (fp?.rooms ?? []).filter((r) => r.areas.includes(id)).map((r) => r.name)
</script>

# Půdorys a dřevostavba

Showroom fyzicky žije v **dřevostavbě (KVH stick-frame)** — bytě pro asistivní
technologie postaveném uvnitř laboratoře CIIRC. Tato stránka je generovaná z
`inventory/sites/ciirc-showroom.yaml` (sekce `floor_plan`) a popisuje **fyzické
rozložení místností** a **skladbu konstrukce**. Geometrie vychází z výkresu
dispozice a konstrukce 1:50 (`260309 ASIST BYT CIIRK`). Logické oblasti (`areas`)
a role zůstávají neměnné — místnosti se na oblasti pouze odkazují, identita entit
se tím nemění.

::: tip Zákres senzorů na dashboardu Home Assistant
Podkladem dashboardu (postranní panel → _Půdorys_) je **přímo tento výkres**;
`npm run floorplan:generate` na něj přes kalibraci rastru umístí entity showroomu
(`homeassistant/dashboards/floorplan.yaml`). Podklad je
`homeassistant/www/floorplan.svg` — výřez výkresu.
:::

## Původní výkres dispozice (1:50)

Autoritativní podklad — výřez z výkresu `260309 ASIST BYT CIIRK`.

![Půdorys dispozice 1:50](/floorplan.svg)

::: tip Vztah k logickým oblastem
`areas` jsou stabilní logická vrstva, na kterou se vážou entity a automatizace.
`floor_plan.rooms` je fyzická vrstva (zdi, kóty, otvory). Jedna místnost může hostit
více oblastí (např. obývací prostor hostí `living` i `media`).
:::

## Interaktivní 3D model

Táhnutím myší model otočíš; posuvníkem procházíš **fázemi výstavby** (0 = holá
laboratoř, dále po jednotlivých vrstvách konstrukce až po stropní trámy). Fáze
odpovídají konstrukčním náčrtkům, ze kterých je model odvozen.

<FloorPlan3D />

## Půdorys (pohled shora)

<FloorPlanSVG />

## Skladba konstrukce

Pořadí montáže od podlahy nahoru. Každá vrstva odpovídá jednomu konstrukčnímu
náčrtku (`sketch`).

<!-- wiki:data floor-layers -->
<table>
  <thead>
    <tr>
      <th>#</th><th>Vrstva</th><th>Prvek</th><th>Profil / materiál</th>
      <th>Rozteč</th><th>Poznámka</th>
    </tr>
  </thead>
  <tbody>
    <tr v-for="l in layers" :key="l.id">
      <td>{{ l.order }}</td>
      <td><strong>{{ l.name }}</strong></td>
      <td>{{ l.element }}</td>
      <td><code>{{ l.profile }}</code></td>
      <td>{{ l.spacing_mm ? l.spacing_mm + ' mm' : '—' }}</td>
      <td>{{ l.note ?? '—' }}</td>
    </tr>
  </tbody>
</table>

## Místnosti a mapování na oblasti

<!-- wiki:data floor-rooms -->
<table>
  <thead>
    <tr><th>Místnost</th><th>ID</th><th>Plocha</th><th>Hostované oblasti</th></tr>
  </thead>
  <tbody>
    <tr v-for="r in (fp?.rooms ?? [])" :key="r.id">
      <td>{{ r.name }}<span v-if="r.outdoor"> · venkovní</span></td>
      <td><code>{{ r.id }}</code></td>
      <td>{{ r.area_m2 ? r.area_m2 + ' m²' : '—' }}</td>
      <td>
        <template v-if="r.areas.length">
          <code v-for="a in r.areas" :key="a" style="margin-right:6px">{{ a }}</code>
        </template>
        <template v-else>—</template>
      </td>
    </tr>
  </tbody>
</table>

### Kde fyzicky sídlí která oblast

<!-- wiki:data floor-area-rooms -->
<table>
  <thead>
    <tr><th>Oblast</th><th>Název</th><th>Místnosti</th></tr>
  </thead>
  <tbody>
    <tr v-for="a in site.areas" :key="a.id">
      <td><code>{{ a.id }}</code></td>
      <td>{{ a.name }}</td>
      <td>{{ roomsForArea(a.id).join(', ') || '—' }}</td>
    </tr>
  </tbody>
</table>

## Základní rozměry

<!-- wiki:data floor-dimensions -->
<ul v-if="fp">
  <li><strong>Půdorys (vnitřní):</strong> {{ fp.footprint.length_mm }} × {{ fp.footprint.width_mm }} mm</li>
  <li><strong>Světlá výška stěn:</strong> {{ fp.footprint.wall_height_mm }} mm</li>
  <li><strong>Tloušťka stěny:</strong> {{ fp.footprint.wall_thickness_mm }} mm</li>
  <li><strong>Modul (rozteč sloupků/trámů):</strong> {{ fp.grid?.module_mm ?? '—' }} mm</li>
</ul>

::: warning Rozměry vycházejí z výkresu 1:50
Kótované plochy místností (`area_m2`) odpovídají výkresu dispozice
`260309 ASIST BYT CIIRK`. Souřadnice jsou položené na modulový rastr 625 mm
(18×625 délka × 9×625 šířka), takže polygon může být o jednotky procent jiný než
kóta — směrodatná je `area_m2`. Zdrojem pravdy je
`inventory/sites/ciirc-showroom.yaml` → `floor_plan`.
:::

## Související

- [Lokalita a role](./index.md) — logické oblasti a role.
- [Profily zařízení](../devices/index.md).
- [Architektura](../architecture/index.md).
