# Staging

Prostředí `staging` slouží k ověření platformy před produkcí. Ve výchozím stavu je plně
simulované, ale jednotlivé role lze přepnout na reálné zařízení (`zigbee2mqtt`) a validovat
tak hardware kus po kuse.

## Účel

- Ověřit integraci nového modelu zařízení bez zásahu do produkce.
- Otestovat reconcile, drift a acceptance na konfiguraci blízké produkci.
- Připravit a ověřit release proces.

## Deployment do staging

```bash
make deploy-staging
```

## Vazby stagingu

Tabulka je generovaná z `inventory/environments/staging.yaml`. Výchozí driver je `simulator`;
role určené k hardwarové validaci se ručně přepnou na `zigbee2mqtt`.

<EnvironmentBindings environment="staging" />

## Postup hardwarové validace

1. Přepni cílovou roli v `staging.yaml` na driver `zigbee2mqtt` (viz
   [Vývoj s fyzickým Zigbee zařízením](./zigbee.md)).
2. Napáruj zařízení: `make commission ROLE=<role>` a zapiš skutečnou IEEE adresu.
3. Spusť reconcile a ověř, že role není v driftu.
4. Spusť acceptance testy: `make acceptance`.

## Kontrola stavu

<SystemStatus />

<DriftStatus />

::: tip
`commissioned` zůstává ve stagingu `false` — staging není chráněný produkční bránou stejně
přísně jako produkce, ale doporučuje se validovat každou roli samostatně.
:::

## Kudy dál

- [Produkční deployment](../installation/production.md).
- [Release proces](../operations/release.md).
- [Acceptance testy](../operations/acceptance.md).
