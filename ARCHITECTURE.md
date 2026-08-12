# Architektura — CIIRC Smart Home Showroom Platform

Tento dokument popisuje architekturu platformy showroomu chytré domácnosti CIIRC
ČVUT: jednotlivé komponenty, normalizační vrstvu, model ovladačů (drivers),
prostředí (dev/staging/prod) a tok dat. Provozně orientovaný text je česky,
technické části a identifikátory jsou anglicky, aby odpovídaly kódu.

## 1. Cíl a principy

Showroom demonstruje chytrou domácnost s **stabilními logickými entitami**, které
zůstávají neměnné bez ohledu na to, zda za nimi stojí reálný Zigbee hardware nebo
simulátor. Klíčové principy:

- **Stabilní logické role.** Home Assistant vidí vždy pevně dané role (např.
  `entrance_presence`, `living_main_light`), nikoli konkrétní fyzická zařízení.
  Výměna senzoru nebo přechod ze simulace na hardware nemění entity ani
  automatizace.
- **Jeden vlastník MQTT discovery.** MQTT discovery zpráv do Home Assistant
  publikuje **výhradně `showroom-controller`**. Discovery v Zigbee2MQTT je
  **vypnuté** (`homeassistant: false`), aby nevznikaly duplicitní/nestabilní
  entity generované přímo z fyzických zařízení.
- **Pinned versions.** Všechny komponenty jsou verzované na konkrétní tag (viz
  `versions.env`), nikde `latest`/`stable`.
- **Fail-fast a bezpečnost do produkce.** Produkční nasazení je blokováno, dokud
  není inventář „commissioned" s reálnými vazbami na hardware (viz §6).

## 2. Komponenty

| Komponenta                 | Image / balík                           | Verze          | Role                                           |
| -------------------------- | --------------------------------------- | -------------- | ---------------------------------------------- |
| Home Assistant             | `ghcr.io/home-assistant/home-assistant` | 2026.7.2       | UI, automatizace, dashboard showroomu          |
| Zigbee2MQTT                | `koenkk/zigbee2mqtt`                    | 2.12.1         | Most Zigbee ↔ MQTT (pouze na hardware stacku) |
| Eclipse Mosquitto          | `eclipse-mosquitto`                     | 2.1.2-alpine   | MQTT broker (bez anonymního přístupu)          |
| Caddy                      | `caddy`                                 | 2.11.1-alpine  | Reverzní proxy, jediný veřejný vstupní bod     |
| showroom-controller        | vlastní (Node)                          | 1.0.0          | Normalizační vrstva, MQTT discovery, API       |
| device-simulator           | vlastní (Node)                          | 1.0.0          | Simulace zařízení podle profilů/scénářů        |
| ha-bootstrap               | vlastní (Node)                          | 1.0.0          | Idempotentní inicializace konfigurace HA       |
| Node.js (runtime aplikací) | `node`                                  | 24.16.0-alpine | Runtime pro vlastní služby                     |
| VitePress (docs)           | npm                                     | 1.6.4          | Dokumentace                                    |

Vlastní služby (`apps/*`) sdílejí typy a schémata z workspace balíku
`packages/contracts` (Zod schémata, MQTT topic helpery, entity-id generátor,
production safety gate).

## 3. Normalizační vrstva (proč a jak)

`showroom-controller` je srdcem platformy. Sedí mezi zdroji dat (drivery) a
Home Assistantem a zajišťuje, že HA vidí jen kanonický, stabilní obraz světa.

Odpovědnosti controlleru:

1. **Normalizace topiců.** Každý driver publikuje do svého namespace; controller
   je překládá na kanonický namespace `ciirc/showroom/v1/<site>/<role>/...`.
2. **Vlastnictví discovery.** Controller sestavuje a publikuje HA discovery
   konfigurace pod prefixem `homeassistant/...`. Nikdo jiný discovery nepublikuje.
3. **Stabilní entity-id.** Primární capability role dává entitu
   `<component>.ciirc_<entity_slug>` (např. `binary_sensor.ciirc_entrance_presence`);
   doplňkové capability dávají odvozené entity
   (např. `sensor.ciirc_entrance_presence_battery`).
4. **Validace stavů** proti device profilu a **availability** (online/offline).
5. **Systémové topiky** pro provoz: `ciirc/showroom/v1/<site>/system/{status,release,drift,acceptance}`.

### Kanonický MQTT namespace

```
ciirc/showroom/v1/<site>/<role>/state          # normalizovaný stav zařízení
ciirc/showroom/v1/<site>/<role>/set            # příkaz (mutace)
ciirc/showroom/v1/<site>/<role>/availability   # online | offline
ciirc/showroom/v1/<site>/<role>/metadata       # popis role/capabilities
ciirc/showroom/v1/<site>/system/{status,release,drift,acceptance}
homeassistant/<component>/<object_id>/config   # discovery (publikuje jen controller)
```

Příklad konkrétních topiců pro `site = ciirc-showroom`, `role = entrance_presence`:

```
ciirc/showroom/v1/ciirc-showroom/entrance_presence/state
ciirc/showroom/v1/ciirc-showroom/entrance_presence/availability
homeassistant/binary_sensor/ciirc_entrance_presence/config
```

Simulátor publikuje do vlastního namespace `ciirc/simulator/v1/<role>/...`, který
controller přemostí na kanonický namespace — HA tedy nikdy nezávisí na tom, který
driver stav vyprodukoval.

## 4. Model ovladačů (drivers)

Každá role je v daném prostředí vázána (`binding`) na jeden driver:

- **`simulator`** — device-simulator generuje stavy podle device profilu a
  scénářů (`inventory/scenarios/*`). Používá se v dev a demo režimu.
- **`zigbee2mqtt`** — reálné Zigbee zařízení identifikované `ieee_address` a
  `expected_model`. Používá se na hardware/produkčním stacku.
- **`mqtt`** — obecné externí MQTT zařízení publikující kompatibilní payloady.

Vazby jsou deklarovány v `inventory/environments/<env>.yaml`. Přechod ze simulace
na hardware = změna driveru z `simulator` na `zigbee2mqtt` a doplnění reálné
`ieee_address`. Logická role, entita ani automatizace se nemění.

## 5. Prostředí (dev / staging / prod)

| Prostředí   | Compose soubor                        | Drivery           | Účel                                       |
| ----------- | ------------------------------------- | ----------------- | ------------------------------------------ |
| development | `compose.yaml`                        | simulator         | Lokální vývoj, plně simulovaný stack       |
| staging     | `compose.yaml` (+ hardware volitelně) | simulator / mixed | Ověření nasazení a akceptace před produkcí |
| production  | `compose.production.yaml`             | zigbee2mqtt       | Reálný showroom s hardwarem                |

- **`compose.yaml`** — simulační stack: mosquitto, homeassistant,
  showroom-controller, device-simulator, ha-bootstrap, caddy.
- **`compose.hardware.yaml`** — přidává `zigbee2mqtt` a mapování USB Zigbee
  koordinátoru (overlay nad `compose.yaml`).
- **`compose.production.yaml`** — produkční topologie.

Inventáře prostředí: `inventory/environments/{development,staging,production}.yaml`.

## 6. Produkční bezpečnostní brána (safety gate)

`inventory/environments/production.yaml` má `commissioned: false` a všechny
`ieee_address` jsou placeholder `0x0000000000000000`. Brána (implementovaná v
`packages/contracts` — production gate — a spouštěná přes `scripts/validate.sh`)
**odmítne produkční nasazení**, dokud:

- `commissioned` není `true`, nebo
- kterákoli povinná fyzická role stále používá placeholder / simulator binding.

IEEE adresy jsou externí vstup z reálné commissioning fáze — nikdy se nevymýšlejí.

## 7. Tok dat

```
                        ┌─────────────────────────────────────────────┐
                        │                  Návštěvník / operátor        │
                        └───────────────┬──────────────────────────────┘
                                        │ HTTP :8080
                                ┌───────▼────────┐
                                │     Caddy      │  reverzní proxy
                                │  (jediný vstup)│  security headers
                                └───────┬────────┘
                     ┌──────────────────┼───────────────────┐
                     │ /                │ /showroom-api      │
             ┌───────▼───────┐  ┌───────▼────────┐
             │ Home Assistant│  │ showroom-      │
             │  (UI, autom.) │  │ controller API │
             └───────┬───────┘  └───────┬────────┘
                     │ MQTT             │ MQTT (discovery + kanonické topiky)
                     │                  │
                 ┌───▼──────────────────▼───┐
                 │      Mosquitto broker     │  bez anonymního přístupu,
                 │  ciirc/showroom/v1/...    │  účty + ACL
                 │  homeassistant/...        │
                 └───┬───────────────┬───────┘
                     │               │
       ┌─────────────▼───┐   ┌───────▼─────────────┐
       │ device-simulator│   │     zigbee2mqtt      │  (jen hardware stack)
       │  ciirc/simulator│   │  Zigbee ↔ MQTT most  │
       │      /v1/...     │   │  discovery VYPNUTÉ   │
       └─────────────────┘   └───────┬─────────────┘
                                     │ Zigbee
                              ┌──────▼───────┐
                              │  fyzická     │
                              │  zařízení    │
                              └──────────────┘

Controller je jediný vlastník `homeassistant/.../config`. Simulator i
zigbee2mqtt produkují surová data; controller je normalizuje na
`ciirc/showroom/v1/<site>/<role>/...`, ze kterých čte Home Assistant.
```

`ha-bootstrap` běží jednorázově při startu stacku a idempotentně zavede
konfiguraci Home Assistant (MQTT integrace, základní nastavení).

## 8. Rozložení adresářů (repozitář)

```
.
├── apps/
│   ├── showroom-controller/   # normalizační vrstva + API
│   ├── device-simulator/      # simulace zařízení
│   └── ha-bootstrap/          # bootstrap konfigurace HA
├── packages/
│   └── contracts/             # sdílená Zod schémata, MQTT/entity-id helpery, gate
├── docs/                      # VitePress dokumentace
├── inventory/
│   ├── sites/                 # definice site (role, oblasti, floor_plan dřevostavby)
│   ├── device-profiles/       # profily zařízení (capabilities)
│   ├── scenarios/             # simulační scénáře
│   └── environments/          # vazby role→driver pro dev/staging/production
├── homeassistant/             # konfigurace Home Assistant
├── mosquitto/                 # konfigurace brokeru (config/passwd, config/acl — gitignored)
├── zigbee2mqtt/               # konfigurace Zigbee2MQTT
├── caddy/                     # Caddyfile / build reverzní proxy
├── deployment/
│   ├── ansible/               # provisioning + nasazení serverů
│   └── systemd/               # unit pro produkční stack
├── scripts/                   # bootstrap, doctor, validate, backup, restore, deploy…
├── runtime/                   # běhová data a secrets (gitignored)
├── compose.yaml               # simulační stack
├── compose.hardware.yaml      # overlay: zigbee2mqtt + USB
├── compose.production.yaml    # produkční stack
└── versions.env               # pinned verze komponent
```

**Runtime na serveru** je oddělen od checkoutu repozitáře:

- `/opt/ciirc-smarthome-showroom` — release / checkout aplikace,
- `/var/lib/ciirc-smarthome-showroom` — běhová data a secrets (broker, zigbee,
  stav, `secrets/` s mode 0600/0700).

## 9. Provozní rozhraní

- Veřejně je přes Caddy dostupný **pouze port 8080/tcp**. Health/status endpoint
  controlleru (`/healthz`, resp. `/showroom-api/api/v1/status`) používá deploy a
  Ansible readiness gate.
- Broker, Zigbee2MQTT admin a interní API **nejsou** veřejně vystaveny — jsou
  dostupné jen uvnitř compose sítě.

Podrobnosti k bezpečnosti viz [SECURITY.md](./SECURITY.md), k vývoji
[CONTRIBUTING.md](./CONTRIBUTING.md).
