# Acceptance testy

Acceptance testy ověřují, že běžící instalace odpovídá inventory a že klíčové funkce fungují
od infrastruktury přes role až po scénáře. Slouží jako brána kvality po nasazení.

## Spuštění

```bash
make acceptance
```

Nebo přes controller API (mutační endpoint — vyžaduje bearer token):

```bash
curl -X POST http://localhost:8080/showroom-api/api/v1/acceptance/run \
  -H "Authorization: Bearer <token>"
```

Výsledky posledního běhu:

```bash
curl http://localhost:8080/showroom-api/api/v1/acceptance
```

## Co se ověřuje

<AcceptanceChecklist />

## Vazba na drift

Acceptance předpokládá, že žádná povinná role není v driftu. Aktuální drift (běží-li controller):

<DriftStatus />

Pokud jsou zobrazené odchylky, nejdřív je vyřeš přes reconcile
(`POST /api/v1/provision/reconcile`) a teprve pak spouštěj acceptance.

## Kdy spouštět

- Po každém `make deploy-staging` a `make deploy-production`.
- Po commissioningu nové role.
- V rámci [Release procesu](./release.md) jako závěrečná brána.

## Související

- [Provozní checklist](./checklist.md).
- [Simulační scénáře](./scenarios.md).
