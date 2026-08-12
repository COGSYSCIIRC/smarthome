# Úvod a architektura

CIIRC Smart Home Showroom je monorepo, které provozuje ukázkovou instalaci chytré domácnosti.
Cílem je předvést reálné scénáře smart-home v prostředí, které lze provozovat plně simulovaně
(bez hardwaru) i s fyzickými Zigbee zařízeními.

## Principy

- **Inventory jako jediný zdroj pravdy.** Lokalita, role, profily zařízení, vazby prostředí
  a simulační scénáře jsou popsané v YAML souborech v adresáři `inventory/`. Controller,
  simulátor i tato dokumentace čtou stejná data — nic se needuplikuje ručně.
- **Deklarativní reconcile.** Controller porovnává požadovaný stav (inventory) se skutečností
  (Home Assistant + Zigbee2MQTT) a dopočítává rozdíl (drift). Reconcile vytvoří chybějící entity.
- **Prostředí místo větví.** `development`, `staging` a `production` se liší jen vazbami rolí
  na drivery (`simulator`, `zigbee2mqtt`, `mqtt`), ne kódem.
- **Bezpečný deployment.** Produkční brána odmítne nasazení, dokud není `commissioned: true`
  a dokud kterákoli povinná role používá simulátor nebo placeholder IEEE adresu.

## Komponenty

| Komponenta          | Verze / image            | Role                                                              |
| ------------------- | ------------------------ | ----------------------------------------------------------------- |
| Home Assistant      | `2026.7.2`               | Řídicí a vizualizační vrstva, entity, automatizace.               |
| Zigbee2MQTT         | `2.12.1`                 | Most Zigbee ↔ MQTT, párování, permit-join.                       |
| Eclipse Mosquitto   | `2.1.2-alpine`           | MQTT broker pro state/set/availability topicy.                    |
| Caddy               | `2.11.1-alpine`          | Reverzní proxy, jednotný vstupní bod na portu 8080.               |
| Showroom controller | Node.js `24.16.0-alpine` | REST API: status, drift, reconcile, scénáře, acceptance, release. |
| Device simulator    | Node.js `24.16.0-alpine` | Simuluje zařízení podle profilů (development/staging).            |
| Dokumentace         | VitePress `1.6.4`        | Tato stránka; embedovaná v HA přes iframe na `/docs/`.            |

## Architektura (přehled)

Caddy je jediným veřejným vstupním bodem. Interní služby spolu komunikují po interní síti,
zařízení a simulátor komunikují přes MQTT broker.

```text
                         ┌──────────────────────────────────────────────┐
                         │                 Prohlížeč                     │
                         │  http://localhost:8080/ (+ /docs, /showroom-api)│
                         └───────────────────────┬──────────────────────┘
                                                 │
                                        ┌────────▼────────┐
                                        │   Caddy 2.11    │  reverzní proxy
                                        │  (port 8080)    │
                                        └───┬─────┬────┬──┘
                        /                   │     │    │            /docs/
             ┌──────────────────┐  /showroom-api  │    └──────────────────────┐
             │  Home Assistant  │           │     │                           │
             │     2026.7.2     │◄──────┐   │     │                    ┌───────▼───────┐
             │  (iframe: docs)  │       │   │     │                    │  VitePress    │
             └────────┬─────────┘       │   │     │                    │  dokumentace  │
                      │ MQTT            │   │     │                    └───────────────┘
                      │            ┌────▼───▼─────▼────┐
              ┌───────▼────────┐   │ Showroom          │  reconcile / drift
              │   Mosquitto    │◄──┤ controller (API)  │  status / scénáře
              │  MQTT broker   │   └───────────────────┘  acceptance / release
              │   2.1.2        │        ▲
              └───┬────────┬───┘        │ řídí simulaci
                  │        │            │
        ┌─────────▼──┐  ┌──▼───────────┴────┐
        │ Zigbee2MQTT│  │  Device simulator │
        │   2.12.1   │  │  (dle profilů)    │
        └─────┬──────┘  └───────────────────┘
              │ Zigbee
      ┌───────▼─────────┐
      │ Fyzická zařízení│  (jen production / hardware režim)
      └─────────────────┘
```

## Datový tok

1. **Inventory** definuje role a jejich profily/capabilities.
2. **Driver** (simulátor nebo Zigbee2MQTT) publikuje stav zařízení na MQTT topic `.../state`
   a dostupnost na `.../availability`.
3. **Home Assistant** entity vzniknou přes MQTT discovery (prefix `homeassistant`).
4. **Controller** čte skutečný stav, porovnává s inventory a hlásí drift; reconcile dorovná rozdíl.
5. **Příkazy** tečou opačně: HA / API → topic `.../set` → driver → zařízení.

Detaily topiců viz [MQTT topicy](../components/mqtt-topics.md); detaily API viz
[Controller API](../components/controller-api.md).

## Prostředí

| Prostředí     | Vazby rolí                                   | Commissioned           | Účel                              |
| ------------- | -------------------------------------------- | ---------------------- | --------------------------------- |
| `development` | vše `simulator`                              | ne                     | Lokální vývoj bez hardwaru.       |
| `staging`     | výchozí `simulator`, volitelně `zigbee2mqtt` | ne                     | Ověřování hardwaru před produkcí. |
| `production`  | vše `zigbee2mqtt`                            | řízeno commissioningem | Reálná instalace v showroomu.     |

Konkrétní vazby viz [Lokalita a role](../sites/index.md).
