---
title: Profil zařízení
editLink: false
---

# {{ $params.name }}

Profil zařízení <code>{{ $params.profile }}</code> · kategorie <code>{{ $params.category }}</code> ·
podporované modely: <code>{{ $params.models }}</code> · počet rolí využívajících profil:
<code>{{ $params.roleCount }}</code>.

Tato stránka je generovaná z jediného zdroje pravdy — souboru
`inventory/device-profiles/{{ $params.profile }}.yaml`. Parametry ani modely se v dokumentaci
neduplikují ručně.

## Parametry

<DeviceParameters :profileId="$params.profile" />

## Capabilities

Mapování capabilities profilu na komponenty Home Assistantu (`component`), třídy zařízení
(`device_class`) a příznaky (`commandable`, `brightness`, `color`).

<CapabilityTable :profileId="$params.profile" />

## Poznámky k integraci

- **Zdroj hodnot (`source_property`)** je název vlastnosti v payloadu Zigbee2MQTT / simulátoru,
  ze které se hodnota čte.
- **`value_type`** určuje typ hodnoty (`number`, `string`, `boolean`, `enum`).
- **Zapisovatelné (`commandable`) capabilities** přijímají příkazy přes topic `.../set` a
  odpovídající POST endpoint controlleru (`/api/v1/devices/:role/command`).
- Rozsahy `min`/`max` a povolené hodnoty `values` se používají pro validaci vstupu i pro
  generování simulovaných hodnot.

## Související

- [Přehled profilů zařízení](./index.md)
- [Lokalita a role](../sites/index.md) — které role tento profil používají
- [Commissioning](../commissioning/index.md) — párování fyzického zařízení
