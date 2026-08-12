# Přidání nového zařízení

Zařízení se přidávají výhradně úpravou inventory — nikdy hardcodováním do kódu nebo
dokumentace. Podle situace přidáváš buď novou **roli** (nová instance existujícího typu),
nebo nový **profil** (dosud nepodporovaný typ zařízení).

## Rozhodnutí: role, nebo profil?

- **Nová role** — přidáváš další kus zařízení typu, který už profil pokrývá (např. další
  senzor teploty). Uprav jen `inventory/sites/ciirc-showroom.yaml` a vazby prostředí.
- **Nový profil** — přidáváš dosud nepodporovaný typ zařízení (jiná kategorie/capability).
  Nejprve vytvoř profil, pak teprve roli.

## A. Přidání nové role

1. Do `inventory/sites/ciirc-showroom.yaml` přidej do `roles[]` nový záznam:

   ```yaml
   - id: living_second_temperature
     display_name: Teplota u okna
     area: living
     profile: temperature-humidity-sensor
     capability: temperature
     extra_capabilities:
       - battery
     required: true
   ```

   Pole `area` musí odkazovat na existující oblast v `areas[]`, `profile` na existující profil
   a `capability` na capability daného profilu.

2. Do každého prostředí (`development.yaml`, `staging.yaml`, `production.yaml`) přidej vazbu:

   ```yaml
   # development.yaml / staging.yaml
   bindings:
     living_second_temperature:
       driver: simulator
   ```

   ```yaml
   # production.yaml — IEEE adresu doplníš až při commissioningu
   bindings:
     living_second_temperature:
       driver: zigbee2mqtt
       ieee_address: '0x0000000000000000'
       friendly_name: ciirc_living_second_temperature
       expected_model: TS0201
   ```

3. Validuj inventory:

   ```bash
   npm run inventory:validate
   ```

4. Spusť reconcile, aby vznikla entita v Home Assistantu:

   ```bash
   curl -X POST http://localhost:8080/showroom-api/api/v1/provision/reconcile \
     -H "Authorization: Bearer <token>"
   ```

## B. Přidání nového profilu

1. Vytvoř `inventory/device-profiles/<novy-profil>.yaml` podle vzoru existujících profilů:

   ```yaml
   id: my-new-profile
   name: Nový typ zařízení
   category: sensor
   expected_models:
     - MODEL123
   capabilities:
     my_metric:
       component: sensor
       device_class: temperature
       unit: '°C'
       source_property: value
       value_type: number
       min: -40
       max: 80
   ```

2. Přidej roli, která profil používá (viz sekce A).
3. Validuj a spusť reconcile.

Nová stránka profilu se vygeneruje automaticky z dynamické routy `devices/[profile]` — parametry
se neduplikují ručně. Doplň jen odkaz do postranního menu (`docs/.vitepress/config.ts`), pokud
má být profil v navigaci.

## Commissioning fyzického kusu

Po přidání role do produkce následuje párování a zápis skutečné IEEE adresy — viz
[Commissioning](../commissioning/index.md).

## Kontrola

Po přidání ověř, že nová role není v driftu:

<DriftStatus />
