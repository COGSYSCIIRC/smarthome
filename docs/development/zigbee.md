# Vývoj s fyzickým Zigbee zařízením

Někdy je potřeba ověřit chování s reálným Zigbee zařízením ještě před produkcí — například
při validaci nového modelu. K tomu slouží hardware režim a přepnutí konkrétní role na driver
`zigbee2mqtt` ve stagingu.

## Předpoklady

- Zigbee koordinátor připojený k hostiteli (USB), dostupný pro kontejner Zigbee2MQTT.
- Fyzické zařízení, jehož model je uvedený v `expected_models` příslušného profilu.
- Prostředí `staging` (development necháváme plně simulované).

## Spuštění s hardwarem

```bash
make up-hardware
```

Tento target navíc zpřístupní Zigbee koordinátor kontejneru Zigbee2MQTT (`2.12.1`).

## Přepnutí role na reálné zařízení (staging)

Ve `staging` je výchozí driver každé role `simulator`. Konkrétní roli přepneš na reálné
zařízení úpravou vazby v `inventory/environments/staging.yaml`:

```yaml
bindings:
  living_temperature:
    driver: zigbee2mqtt
    ieee_address: '0x...' # skutečná IEEE adresa z párování
    friendly_name: ciirc_living_temperature
    expected_model: TS0201
```

::: warning
IEEE adresu nikdy nevymýšlej — vezmi ji z výstupu párování (`make commission ROLE=<role>`).
Ostatní role mohou zůstat na simulátoru.
:::

## Párování

Postup párování je stejný jako u produkce a je popsaný v sekci
[Commissioning](../commissioning/index.md), včetně checklistu:

```bash
make commission ROLE=living_temperature
```

Otevře se párovací okno (permit-join) na omezenou dobu; uveď zařízení do párovacího režimu.

## Ověření

Po napárování a reconcile ověř, že role není v driftu a hlásí očekávané hodnoty:

<DriftStatus />

Podporované modely podle profilů:

| Profil                      | Modely          |
| --------------------------- | --------------- |
| presence-sensor             | TS0202, SNZB-03 |
| temperature-humidity-sensor | TS0201, SNZB-02 |
| door-contact                | TS0203, SNZB-04 |
| dimmable-light              | TS0501B         |
| color-light                 | TS0505B         |
| cover                       | TS130F          |
| smart-plug                  | TS011F          |
| power-meter                 | TS0121          |

Kompletní parametry viz [Profily zařízení](../devices/index.md).

## Kudy dál

- [Staging](./staging.md).
- [Produkční deployment](../installation/production.md).
