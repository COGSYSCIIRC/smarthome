# MQTT topicy

Veškerá komunikace se zařízeními probíhá přes MQTT broker (Eclipse Mosquitto `2.1.2-alpine`).
Tato stránka popisuje kanonický namespace topiců, systémové topicy, topicy simulátoru a
discovery prefix pro Home Assistant.

## Kanonický namespace

Produkční (a obecně „canonical") topicy mají tvar:

```text
ciirc/showroom/v1/<site>/<role>/{state,set,availability,metadata}
```

- **`<site>`** — identifikátor lokality, zde `ciirc-showroom`.
- **`<role>`** — identifikátor role z inventory (např. `living_temperature`).

| Sufix          | Směr              | Význam                                                |
| -------------- | ----------------- | ----------------------------------------------------- |
| `state`        | zařízení → systém | Aktuální stav / naměřené hodnoty (retained).          |
| `set`          | systém → zařízení | Příkaz ke změně (jen pro `commandable` capabilities). |
| `availability` | zařízení → systém | Dostupnost (`online` / `offline`).                    |
| `metadata`     | zařízení → systém | Metadata role/zařízení (model, profil apod.).         |

### Příklady

```text
ciirc/showroom/v1/ciirc-showroom/living_temperature/state
ciirc/showroom/v1/ciirc-showroom/living_main_light/set
ciirc/showroom/v1/ciirc-showroom/entrance_presence/availability
ciirc/showroom/v1/ciirc-showroom/demo_blinds/metadata
```

## Systémové topicy

Systémové (nezávislé na jedné roli) topicy slouží pro celkový stav platformy a řídicí signály.
Sdílejí prefix namespace `ciirc/showroom/v1/<site>/system/...` a používá je controller pro
publikaci souhrnného stavu a příjem řídicích událostí.

## Topicy simulátoru

V prostředích `development` a `staging` publikují role simulátor. Simulátor používá vlastní
namespace (bez `<site>`):

```text
ciirc/simulator/v1/<role>/{state,set,availability}
```

| Sufix          | Význam                                                      |
| -------------- | ----------------------------------------------------------- |
| `state`        | Simulovaný stav role.                                       |
| `set`          | Příkaz simulované roli (mění simulovaný stav).              |
| `availability` | Dostupnost simulované role (např. scénář `device-offline`). |

Příklad:

```text
ciirc/simulator/v1/living_main_light/set
ciirc/simulator/v1/entrance_presence/availability
```

## Home Assistant discovery

Entity v Home Assistantu vznikají přes MQTT discovery. Discovery prefix je:

```text
homeassistant
```

Home Assistant naslouchá na `homeassistant/<component>/.../config` a z konfiguračních zpráv
vytvoří odpovídající entity (`sensor`, `binary_sensor`, `light`, `switch`, `cover`, …).
Komponenta odpovídá poli `component` v capability profilu — viz
[Profily zařízení](../devices/index.md).

## Mapování capability → topic

Hodnota se čte z payloadu `state` podle `source_property` capability. Například u profilu
`temperature-humidity-sensor` se `temperature` čte z vlastnosti `temperature` v payloadu
topicu `.../state`. Zapisovatelné capability (`commandable: true`) přijímají příkaz na
`.../set`.

## Živý stav

Souhrn stavu (odvozený mimo jiné z MQTT) zobrazuje controller:

<SystemStatus />

## Související

- [Controller API](./controller-api.md).
- [Profily zařízení](../devices/index.md).
- [Řešení problémů](../troubleshooting/index.md).
