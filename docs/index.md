---
layout: home

hero:
  name: CIIRC Smart Home Showroom
  text: Platforma chytré domácnosti
  tagline: Home Assistant, Zigbee2MQTT a showroom controller pro CIIRC ČVUT — inventory jako jediný zdroj pravdy.
  actions:
    - theme: brand
      text: Úvod a architektura
      link: /architecture/
    - theme: alt
      text: Rychlý start
      link: /installation/quick-start
    - theme: alt
      text: Profily zařízení
      link: /devices/

features:
  - title: Inventory jako zdroj pravdy
    details: Lokalita, role, profily zařízení, prostředí a scénáře jsou popsané v YAML souborech v adresáři inventory/. Dokumentace i controller z nich čtou stejná data.
  - title: Simulace i fyzická zařízení
    details: Development a staging běží plně na simulátoru; produkce používá reálná Zigbee zařízení přes Zigbee2MQTT. Přepínání řídí bindings jednotlivých prostředí.
  - title: Bezpečný deployment
    details: Produkční brána odmítne nasazení, dokud není commissioned true a dokud kterákoli povinná role používá simulátor nebo placeholder IEEE adresu.
  - title: Provozní přehled za běhu
    details: Controller vystavuje REST API pro stav, drift, release a acceptance testy. Dokumentace tato data zobrazuje živě, pokud controller běží.
---

## Co je tato platforma

CIIRC Smart Home Showroom je monorepo, které provozuje ukázkovou chytrou domácnost
v prostorách CIIRC ČVUT. Skládá se z:

- **Home Assistant** (`2026.7.2`) — hlavní řídicí a vizualizační vrstva.
- **Zigbee2MQTT** (`2.12.1`) — most mezi Zigbee zařízeními a MQTT.
- **Eclipse Mosquitto** (`2.1.2-alpine`) — MQTT broker.
- **Caddy** (`2.11.1-alpine`) — reverzní proxy a jednotný vstupní bod.
- **Showroom controller** — REST API pro reconcile, drift, scénáře a acceptance (Node.js `24.16.0-alpine`).
- **Device simulator** — simuluje zařízení podle profilů, když není přítomný hardware.
- **Tato dokumentace** — VitePress `1.6.4`, dostupná na `http://localhost:8080/docs/`.

## Vstupní URL

| Služba               | URL                                       |
| -------------------- | ----------------------------------------- |
| Home Assistant       | `http://localhost:8080/`                  |
| Dokumentace          | `http://localhost:8080/docs/`             |
| Controller API       | `http://localhost:8080/showroom-api/`     |
| Swagger / OpenAPI UI | `http://localhost:8080/showroom-api/docs` |

Přihlašovací údaje vygenerované při bootstrapu najdeš v souboru
`runtime/secrets/bootstrap-credentials.txt` na hostiteli. Tajné údaje se v dokumentaci nikdy
nezobrazují.

## Kudy dál

- Nový v projektu? Začni [Úvodem a architekturou](/architecture/).
- Chceš to rozběhnout lokálně? [Rychlý start](/installation/quick-start).
- Zajímají tě zařízení? [Profily zařízení](/devices/).
- Provozuješ instalaci? [Inventory](/operations/inventory) a [Provozní checklist](/operations/checklist).
