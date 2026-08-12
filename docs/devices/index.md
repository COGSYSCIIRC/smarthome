# Profily zařízení

Profil zařízení popisuje kategorii, podporované modely a capabilities jednoho druhu zařízení.
Profily jsou definované v `inventory/device-profiles/*.yaml` a jsou jediným zdrojem pravdy —
níže uvedené stránky jsou z nich generované.

## Přehled profilů

| Profil                                                          | Název                         | Kategorie     | Podporované modely |
| --------------------------------------------------------------- | ----------------------------- | ------------- | ------------------ |
| [presence-sensor](./presence-sensor.md)                         | Senzor přítomnosti            | binary_sensor | TS0202, SNZB-03    |
| [temperature-humidity-sensor](./temperature-humidity-sensor.md) | Senzor teploty a vlhkosti     | sensor        | TS0201, SNZB-02    |
| [door-contact](./door-contact.md)                               | Dveřní kontakt                | binary_sensor | TS0203, SNZB-04    |
| [dimmable-light](./dimmable-light.md)                           | Stmívatelné světlo            | light         | TS0501B            |
| [color-light](./color-light.md)                                 | Barevné světlo                | light         | TS0505B            |
| [cover](./cover.md)                                             | Roleta                        | cover         | TS130F             |
| [smart-plug](./smart-plug.md)                                   | Chytrá zásuvka                | switch        | TS011F             |
| [power-meter](./power-meter.md)                                 | Měřič spotřeby                | meter         | TS0121             |
| [radiator-valve](./radiator-valve.md)                           | Termostatická hlavice         | sensor        | TV500              |
| [contact-temperature-sensor](./contact-temperature-sensor.md)   | Kontaktní senzor s teplotou   | binary_sensor | GP-AEOMPSEU        |
| [illuminance-sensor](./illuminance-sensor.md)                   | Senzor osvětlení              | sensor        | GZCGQ01LM          |
| [radar-presence](./radar-presence.md)                           | Radar přítomnosti             | binary_sensor | RTCZCGQ11LM (FP1)  |
| [radar-presence-illuminance](./radar-presence-illuminance.md)   | Radar přítomnosti + osvětlení | binary_sensor | ES1, TS0225        |
| [radar-presence-fall](./radar-presence-fall.md)                 | Radar přítomnosti + pád       | binary_sensor | TS0601             |
| [co2-sensor](./co2-sensor.md)                                   | Senzor CO2                    | sensor        | TPZRCO2HT-Z3       |
| [air-quality-voc-sensor](./air-quality-voc-sensor.md)           | Senzor kvality vzduchu (VOC)  | sensor        | AQSZB-110          |
| [wifi-color-light](./wifi-color-light.md)                       | WiFi barevné světlo           | light         | R5085-DIAMOND      |
| [wifi-wall-switch](./wifi-wall-switch.md)                       | WiFi nástěnný vypínač         | switch        | MSS510             |
| [wifi-roller-blind](./wifi-roller-blind.md)                     | WiFi pohon rolety             | cover         | D1209050           |
| [metered-plug](./metered-plug.md)                               | Chytrá zásuvka s měřením      | switch        | HmIP-PSM-PE        |
| [irrigation-valve](./irrigation-valve.md)                       | Zavlažovací ovladač           | switch        | AUTO-WATER-12      |
| [video-doorbell](./video-doorbell.md)                           | Video zvonek                  | binary_sensor | SR2                |

## Struktura profilu

Každý profil obsahuje:

- `id` — identifikátor profilu (např. `presence-sensor`).
- `name` — lidský název (česky).
- `category` — kategorie zařízení.
- `expected_models[]` — modely Zigbee zařízení, které profil pokrývá.
- `capabilities{}` — mapa capabilities; každá má `component`, volitelně `device_class`, `unit`,
  `source_property`, `value_type` a příznaky (`commandable`, `brightness`, `color`, `min`,
  `max`, `values`).

Detailní tabulky parametrů a capabilities najdeš na stránce každého profilu.

## Vztah k rolím

Profil je šablona; **role** ho přiřazuje ke konkrétní oblasti a capability v dané lokalitě.
Které role používají který profil, ukazuje stránka [Lokalita a role](../sites/index.md).

## Související

- [Přidání nového zařízení](./add-device.md).
- [Katalog pořízeného hardwaru](../hardware/index.md) — konkrétní zakoupené produkty pro každou roli.
- [Commissioning](../commissioning/index.md).
- [MQTT topicy](../components/mqtt-topics.md).
