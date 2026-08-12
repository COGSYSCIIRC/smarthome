# Lokální vývoj

Prostředí `development` je určené pro každodenní vývoj bez hardwaru. Všechny role jsou vázané
na driver `simulator`, takže systém běží kompletně bez Zigbee koordinátoru.

## Spuštění vývojové smyčky

```bash
make up      # spustí development stack (simulátor)
make test    # unit testy
make down    # zastaví stack
```

Dokumentaci lze rozvíjet samostatně (hot-reload) přes workspace `docs`:

```bash
npm run docs:dev --workspace docs
```

## Vazby vývojového prostředí

Všechny role jsou v developmentu simulované. Tabulka je generovaná z
`inventory/environments/development.yaml`:

<EnvironmentBindings environment="development" />

## Práce se simulátorem

Simulátor publikuje stav podle profilů zařízení na MQTT topicy simulátoru
(`ciirc/simulator/v1/<role>/{state,set,availability}`). Chování lze ovlivnit spuštěním
[simulačních scénářů](../operations/scenarios.md), např.:

```bash
# přes controller API (POST vyžaduje bearer token)
curl -X POST http://localhost:8080/showroom-api/api/v1/scenarios/showroom-demo/run \
  -H "Authorization: Bearer <token-z-runtime/secrets/bootstrap-credentials.txt>"
```

## Kontrola driftu

Během vývoje kontroluj, že skutečný stav odpovídá inventory. Živý přehled (běží-li controller):

<DriftStatus />

Drift lze také zobrazit přes `GET /showroom-api/api/v1/drift` a dorovnat přes
`POST /showroom-api/api/v1/provision/reconcile`.

## Přidání nového zařízení

Nová role nebo profil se přidává do inventory, ne do kódu dokumentace. Postup viz
[Přidání nového zařízení](../devices/add-device.md).

## Kvalita kódu

```bash
npm run lint          # ESLint
npm run typecheck     # TypeScript (včetně vue-tsc pro docs)
npm run format:check  # Prettier
```

## Kudy dál

- [Vývoj s fyzickým Zigbee zařízením](./zigbee.md).
- [Staging](./staging.md).
- [Inventory](../operations/inventory.md).
