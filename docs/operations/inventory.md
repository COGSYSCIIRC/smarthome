# Inventory

Inventory je jediný zdroj pravdy pro celou platformu. Popisuje, co má v systému existovat —
lokalitu, oblasti, role, profily zařízení, vazby prostředí a simulační scénáře. Controller,
simulátor i tato dokumentace z něj čtou stejná data.

## Struktura adresáře

```text
inventory/
├── device-profiles/     # šablony typů zařízení (8 profilů)
│   ├── presence-sensor.yaml
│   ├── temperature-humidity-sensor.yaml
│   ├── door-contact.yaml
│   ├── dimmable-light.yaml
│   ├── color-light.yaml
│   ├── cover.yaml
│   ├── smart-plug.yaml
│   └── power-meter.yaml
├── sites/
│   └── ciirc-showroom.yaml   # lokalita, oblasti, role
├── environments/
│   ├── development.yaml      # vše simulator
│   ├── staging.yaml          # výchozí simulator, volitelně zigbee2mqtt
│   └── production.yaml       # zigbee2mqtt + bezpečnostní brána
└── scenarios/                # simulační scénáře
    ├── visitor-enters.yaml
    ├── showroom-demo.yaml
    ├── showroom-closing.yaml
    ├── device-offline.yaml
    ├── low-battery.yaml
    └── recovery-after-outage.yaml
```

## Datový model

| Soubor                      | Klíčová pole                                                                      |
| --------------------------- | --------------------------------------------------------------------------------- |
| `device-profiles/*.yaml`    | `id`, `name`, `category`, `expected_models[]`, `capabilities{}`                   |
| `sites/ciirc-showroom.yaml` | `schema_version`, `id`, `name`, `institution`, `location{}`, `areas[]`, `roles[]` |
| `environments/*.yaml`       | `environment`, `site`, `commissioned`, `bindings{}`                               |
| `scenarios/*.yaml`          | `id`, `name`, `description`, `steps[]`                                            |

Vztahy:

- **Role** (v lokalitě) odkazuje na **profil** a jednu jeho **capability**.
- **Binding** (v prostředí) odkazuje na **roli** a přiřazuje jí **driver** (`simulator`,
  `zigbee2mqtt`, `mqtt`).
- **Profil** je nezávislý na lokalitě a prostředí — je to čistá šablona.

## Validace

```bash
npm run inventory:validate
```

Validace kontroluje mimo jiné, že každá role odkazuje na existující oblast, profil a capability;
že každé prostředí má binding pro každou roli; a že produkce splňuje bezpečnostní bránu.

## Práce s inventory za běhu

Controller vystavuje aktuální stav odvozený z inventory:

- `GET /api/v1/status` — souhrn prostředí, rolí a driftu.
- `GET /api/v1/devices` — seznam rolí/zařízení.
- `GET /api/v1/devices/:role` — detail jedné role.
- `GET /api/v1/drift` — odchylky skutečného stavu od inventory.

Živý stav (běží-li controller):

<SystemStatus />

## Kompletní přehled lokality

Aktuální oblasti, role a vazby prostředí najdeš vygenerované na stránce
[Lokalita a role](../sites/index.md). Profily a jejich parametry na stránce
[Profily zařízení](../devices/index.md).
