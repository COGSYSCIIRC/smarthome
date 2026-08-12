# CIIRC Smart Home Showroom Platform

Monorepo pro chytrý showroom **CIIRC ČVUT** (Jugoslávských partyzánů 1580/3, Praha 6).
Platforma provozuje Home Assistant nad normalizační vrstvou (Showroom Controller),
která překládá simulovaná i fyzická Zigbee/MQTT zařízení na **stabilní logické entity**.

## Rychlý start

```bash
git clone <repo-url>
cd smarthome
make bootstrap
```

Po dokončení:

```text
Home Assistant:   http://localhost:8080/
Dokumentace:      http://localhost:8080/docs/
Controller API:   http://localhost:8080/showroom-api/
Swagger UI:       http://localhost:8080/showroom-api/api/v1/docs
Credentials:      runtime/secrets/bootstrap-credentials.txt
```

`make bootstrap` je idempotentní: ověří prostředí, vygeneruje bezpečné secrets
(`.env`, Mosquitto heslo/ACL, Zigbee klíče), nainstaluje závislosti, sestaví
image, spustí simulační stack, automaticky onboardne Home Assistant, nakonfiguruje
MQTT integraci a spustí acceptance test. Hesla nikdy nevypisuje do terminálu —
najdete je pouze v `runtime/secrets/bootstrap-credentials.txt` (0600).

## Požadavky

Docker Engine + Compose v2, Node.js 24 (lokálně stačí 20+ pro vývoj; kontejnery
používají `node:24.16.0-alpine`), GNU Make, OpenSSL, Git. Ověření: `make doctor`.

## Architektura (přehled)

```text
Device Simulator ─┐
                  ├─▶ Showroom Controller ─▶ Mosquitto ─▶ Home Assistant
Zigbee2MQTT ──────┘   (canonical MQTT API,               (dashboardy,
                       discovery, provisioning,           automatizace)
                       reconciliation, drift)
```

- Automatizace se vážou na **stabilní logické entity** (např.
  `binary_sensor.ciirc_entrance_presence`, `light.ciirc_living_main`), nikdy na
  interní `device_id`.
- Fyzický zdroj entity se mění podle prostředí (`simulator` → `zigbee2mqtt` →
  `mqtt`), identita entity zůstává stejná.
- **Home Assistant MQTT discovery vlastní výhradně Controller** (Zigbee2MQTT
  discovery je vypnuté), takže normalizační vrstva zůstává zachovaná.

Podrobně viz [ARCHITECTURE.md](ARCHITECTURE.md) a `http://localhost:8080/docs/`.

## Pinned verze

| Komponenta        | Verze          |
| ----------------- | -------------- |
| Home Assistant    | 2026.7.2       |
| Zigbee2MQTT       | 2.12.1         |
| Eclipse Mosquitto | 2.1.2-alpine   |
| Caddy             | 2.11.1-alpine  |
| Node.js           | 24.16.0-alpine |
| VitePress         | 1.6.4          |

Zdroj pravdy: [`versions.env`](versions.env) a [`release-manifest.json`](release-manifest.json).

## Struktura

```text
apps/            showroom-controller, device-simulator, ha-bootstrap (TypeScript)
packages/        contracts (Zod schémata, MQTT/entity/discovery helpery)
inventory/       device-profiles, sites, environments, scenarios (zdroj pravdy)
homeassistant/   configuration, packages (automatizace), dashboardy, témata
mosquitto/       konfigurace brokeru
caddy/           reverse proxy + build dokumentace
zigbee2mqtt/     šablona konfigurace
docs/            VitePress dokumentace (generovaná i z inventory)
scripts/         bootstrap, doctor, validate, acceptance, backup, restore, ...
deployment/      Ansible + systemd
tests/           integration (reálný broker) a e2e (běžící stack)
```

## Běžné příkazy

```bash
make help          # seznam cílů
make up            # start simulačního stacku
make down          # zastavení
make validate      # lint + typecheck + testy + inventory + compose + HA config + docs
make test          # unit testy
make test-integration   # integrační testy (reálný MQTT broker)
make test-e2e      # end-to-end proti běžícímu stacku
make acceptance    # acceptance proti běžícímu stacku
make scenario SCENARIO=visitor-enters
make backup        # šifrovaná záloha
make restore BACKUP=<path> CONFIRM=YES
```

## Lokální vývoj s fyzickým Zigbee zařízením

```bash
export ZIGBEE_ADAPTER_PATH=/dev/serial/by-id/usb-ITEAD_SONOFF_Zigbee_...-if00
make up-hardware
```

Ostatní role zůstanou simulované; roli přepnete na reálné zařízení změnou
bindingu ze `simulator` na `zigbee2mqtt` v `inventory/environments/development.yaml`.
Postup přidání nového senzoru je popsán v dokumentaci (Přidání nového zařízení).

## Staging

Nasazení na server probíhá přes Ansible (`deployment/ansible/`) a GitLab CI
(`deploy-staging`). Staging běží defaultně na simulovaných bindingech; jednotlivé
role lze přepnout na reálné zařízení pro validaci.

## Produkční bezpečnostní brána

Produkční inventory (`inventory/environments/production.yaml`) je dodáván s
`commissioned: false` a placeholder IEEE adresami. Produkční nasazení je
**odmítnuto**, dokud:

- `commissioned: true`,
- každá povinná role má reálný `zigbee2mqtt` binding (bez placeholderů),
- `npm run inventory:validate -- --production-gate` projde.

Jde o záměrnou bariéru proti nasazení smyšleného hardwarového stavu — externí
vstup (skutečné IEEE adresy) chráněný validací, nikoli nedodělek.

## Commissioning fyzického zařízení

```bash
make up-hardware
make commission ROLE=entrance_presence
```

Otevře časově omezený permit-join, počká na konkrétní zařízení, ověří model,
provede reconciliation a acceptance a vypíše `PASS`/`FAIL`.

## Testování

- **Unit** (`make test`): schémata, entity/topic/discovery generátory, drivery,
  controller, simulator, provisioning, bootstrap, production gate.
- **Integration** (`make test-integration`): reálný MQTT broker + Simulator +
  Controller — discovery, normalizace, command routing, availability, HA birth.
- **E2E** (`make test-e2e`): celý běžící stack přes Caddy — scénář → simulátor →
  MQTT → controller → HA → command → controller → simulátor.

## Zálohování a obnova

`make backup` vytvoří konzistentní **šifrovanou** zálohu (HA `.storage`/DB,
Mosquitto, Zigbee, secrets, release manifest, git SHA, inventory) do
`runtime/backups/`. `make restore BACKUP=<path> CONFIRM=YES` ověří integritu a
metadata před obnovou.

## Release

```bash
make release VERSION=1.0.0
```

Aktualizuje `release-manifest.json`, sestaví a vytvoří artefakt v
`runtime/artifacts/`. Produkční deploy jde jen z tagu `vX.Y.Z` (viz `.gitlab-ci.yml`).

## Bezpečnost

Žádné secrets v Gitu, Mosquitto bez anonymního přístupu s oddělenými účty a ACL,
bearer token pro mutační API, redakce tajných údajů v logu, Caddy security headers,
production deploy gate. Viz [SECURITY.md](SECURITY.md).

## Externí vstupy nasazení

Skutečné IEEE adresy zařízení a serverové přístupy (hostname, SSH klíče v CI)
**nelze technicky vymyslet** — jsou to externí deployment inputs chráněné
validační bránou a CI proměnnými, nikoli chybějící implementace.
