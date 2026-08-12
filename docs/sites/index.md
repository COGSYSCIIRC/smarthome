<script setup>
import { data } from '../.vitepress/data/inventory.data'
const site = data.site
const areaName = (id) => site.areas.find((a) => a.id === id)?.name ?? id
</script>

# Lokalita a role

Tato stránka je generovaná z `inventory/sites/ciirc-showroom.yaml` a z vazeb prostředí. Popisuje
jedinou lokalitu platformy, její oblasti a role.

## Lokalita

<!-- wiki:data site-summary -->

- **Název:** {{ site.name }}
- **Instituce:** {{ site.institution }}
- **Adresa:** {{ site.location.address }}
- **Souřadnice:** {{ site.location.latitude }}, {{ site.location.longitude }}
- **Časové pásmo:** `{{ site.location.timezone }}`
- **Měna:** `{{ site.location.currency }}`
- **schema_version:** `{{ site.schema_version }}`

## Oblasti

<!-- wiki:data site-areas -->
<table>
  <thead>
    <tr><th>ID oblasti</th><th>Název</th><th>Počet rolí</th></tr>
  </thead>
  <tbody>
    <tr v-for="a in site.areas" :key="a.id">
      <td><code>{{ a.id }}</code></td>
      <td>{{ a.name }}</td>
      <td>{{ site.roles.filter((r) => r.area === a.id).length }}</td>
    </tr>
  </tbody>
</table>

## Role

Role přiřazuje profil zařízení ke konkrétní oblasti a capability. Povinné role (`required`)
musí být přítomné a bez driftu, jinak produkční brána neprojde.

<!-- wiki:data site-roles -->
<table>
  <thead>
    <tr>
      <th>Role</th><th>Popis</th><th>Oblast</th><th>Profil</th>
      <th>Capability</th><th>Další</th><th>Povinná</th>
    </tr>
  </thead>
  <tbody>
    <tr v-for="r in site.roles" :key="r.id">
      <td><code>{{ r.id }}</code></td>
      <td>{{ r.display_name }}</td>
      <td>{{ areaName(r.area) }}</td>
      <td><a :href="`../devices/${r.profile}.html`"><code>{{ r.profile }}</code></a></td>
      <td><code>{{ r.capability }}</code></td>
      <td>{{ r.extra_capabilities && r.extra_capabilities.length ? r.extra_capabilities.join(', ') : '—' }}</td>
      <td>{{ r.required ? 'ano' : 'ne' }}</td>
    </tr>
  </tbody>
</table>

## Vazby prostředí

Které role jsou v daném prostředí simulované a které vázané na reálný hardware.

### Development

<EnvironmentBindings environment="development" />

### Staging

<EnvironmentBindings environment="staging" />

### Production

<EnvironmentBindings environment="production" />

## Související

- [Půdorys a dřevostavba](./floor-plan.md) — fyzické rozložení místností a 3D model.
- [Profily zařízení](../devices/index.md).
- [Inventory](../operations/inventory.md).
- [Commissioning](../commissioning/index.md).
