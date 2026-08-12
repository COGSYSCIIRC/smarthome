# Rychlý start

Tento návod rozběhne celou platformu lokálně v prostředí `development`, kde jsou všechny role
simulované — nepotřebuješ žádný Zigbee hardware.

## Předpoklady

- Docker a Docker Compose.
- `make`, `git`.
- Node.js `24.16.0` (pro spouštění nástrojů mimo kontejnery; v kontejnerech běží image
  `24.16.0-alpine`).
- Volný port `8080` na hostiteli.

## 1. Klonování

```bash
git clone https://gitlab.com/ciirc/smarthome-showroom.git
cd smarthome-showroom
```

## 2. Bootstrap

Bootstrap připraví konfiguraci, vygeneruje tajné údaje a inicializuje Home Assistant.

```bash
make bootstrap
```

Vygenerované přihlašovací údaje (heslo do HA, tokeny) se zapíšou do:

```text
runtime/secrets/bootstrap-credentials.txt
```

::: warning Tajné údaje
Soubor `runtime/secrets/bootstrap-credentials.txt` obsahuje hesla a tokeny. Nikdy ho
neverzuj do gitu ani nekopíruj do dokumentace. Tato dokumentace žádné tajné údaje neobsahuje.
:::

## 3. Spuštění

```bash
make up
```

Příkaz spustí všechny kontejnery (Home Assistant, Zigbee2MQTT, Mosquitto, Caddy, controller,
simulátor) v prostředí `development`.

## 4. Ověření

Otevři v prohlížeči:

| Služba            | URL                                       |
| ----------------- | ----------------------------------------- |
| Home Assistant    | `http://localhost:8080/`                  |
| Dokumentace       | `http://localhost:8080/docs/`             |
| Controller API    | `http://localhost:8080/showroom-api/`     |
| Swagger / OpenAPI | `http://localhost:8080/showroom-api/docs` |

Živý stav systému (pokud controller běží):

<SystemStatus />

## 5. Zastavení

```bash
make down
```

## Nejčastější make targety

| Target                        | Popis                                              |
| ----------------------------- | -------------------------------------------------- |
| `make bootstrap`              | První inicializace (konfigurace, tajné údaje).     |
| `make up`                     | Spuštění v development (simulátor).                |
| `make up-hardware`            | Spuštění s podporou fyzického Zigbee koordinátoru. |
| `make down`                   | Zastavení všech kontejnerů.                        |
| `make test`                   | Unit testy.                                        |
| `make acceptance`             | Acceptance testy proti běžící instalaci.           |
| `make commission ROLE=<role>` | Párování fyzického zařízení pro danou roli.        |
| `make backup`                 | Záloha stavu a konfigurace.                        |
| `make restore`                | Obnova ze zálohy.                                  |
| `make deploy-staging`         | Deployment do staging.                             |
| `make deploy-production`      | Deployment do produkce (s bezpečnostní bránou).    |

## Kudy dál

- [Lokální vývoj](../development/local.md) — každodenní vývojová smyčka.
- [Vývoj s fyzickým Zigbee zařízením](../development/zigbee.md).
- [Profily zařízení](../devices/index.md).
