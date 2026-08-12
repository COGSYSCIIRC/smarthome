# Provozní checklist

Rychlý přehled kroků pro běžné provozní situace. Detaily jednotlivých operací najdeš v
odkazovaných stránkách.

## Denní / rutinní kontrola

<AcceptanceChecklist />

## Před nasazením do produkce

1. Napárované všechny povinné role, skutečné IEEE adresy v `production.yaml`
   ([Commissioning](../commissioning/index.md)).
2. `commissioned: true` v `inventory/environments/production.yaml`.
3. `npm run inventory:validate` proběhne bez chyb.
4. `make backup` — čerstvá záloha.
5. `make deploy-production` — projde bezpečnostní bránou.
6. `make acceptance` — všechny kontroly zelené.

Aktuální stav prostředí (běží-li controller):

<SystemStatus />

<DriftStatus />

## Po nasazení

- Žádná povinná role není v driftu.
- Release odpovídá očekávané verzi:

  <ReleaseInfo />

- Acceptance testy zelené.

## Při incidentu

| Situace              | Krok                                       | Stránka                                        |
| -------------------- | ------------------------------------------ | ---------------------------------------------- |
| Zařízení offline     | Zkontroluj MQTT availability a Zigbee2MQTT | [Řešení problémů](../troubleshooting/index.md) |
| Drift po změně       | `POST /api/v1/provision/reconcile`         | [Inventory](./inventory.md)                    |
| Regrese po deploy    | Rollback na předchozí release              | [Rollback](./rollback.md)                      |
| Ztráta dat / havárie | Obnova ze zálohy                           | [Obnova](./restore.md)                         |

## Pravidelná údržba

- Ověřuj funkčnost záloh testovací obnovou ([Zálohování](./backup.md)).
- Sleduj verze komponent a plánuj aktualizace přes [Release proces](./release.md).
- Kontroluj, že tajné údaje zůstávají mimo git a dokumentaci ([Bezpečnost](../security/index.md)).
