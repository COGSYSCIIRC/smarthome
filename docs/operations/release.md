# Release proces

Release proces řídí, jak se změny dostávají z vývoje přes staging do produkce, a zajišťuje
zpětnou dohledatelnost (verze, commit, čas sestavení).

## Verze komponent

Aktuálně provozované verze (pinned):

| Komponenta              | Verze / image    |
| ----------------------- | ---------------- |
| Home Assistant          | `2026.7.2`       |
| Zigbee2MQTT             | `2.12.1`         |
| Eclipse Mosquitto       | `2.1.2-alpine`   |
| Caddy                   | `2.11.1-alpine`  |
| Node.js (kontejnery)    | `24.16.0-alpine` |
| VitePress (dokumentace) | `1.6.4`          |

Aktuální release běžící instalace (běží-li controller) čti přes API:

<ReleaseInfo />

Odpovídá endpointu `GET /showroom-api/api/v1/release`.

## Tok release

```text
development ──► staging ──► production
   (simulátor)   (validace HW)   (bezpečnostní brána)
```

1. **Development.** Změny se ověří lokálně: `make test`, `make up`, `npm run typecheck`,
   `npm run lint`.
2. **Staging.** `make deploy-staging`, hardwarová validace dotčených rolí, `make acceptance`.
3. **Production.** Až po commissioningu a `commissioned: true`: `make deploy-production`
   (projde [bezpečnostní bránou](../installation/production.md)), pak `make acceptance`.

## Checklist release

1. Změny v inventory validované: `npm run inventory:validate`.
2. Unit i acceptance testy zelené ve stagingu.
3. Čerstvá záloha před produkcí: `make backup`.
4. Deployment prošel bezpečnostní bránou.
5. Po nasazení: žádný drift, acceptance zelené, release odpovídá očekávání.
6. Zaznamenaná verze a případné poznámky (změny, rizika).

## Když se něco pokazí

- Regrese → [Rollback](./rollback.md) na předchozí release.
- Ztráta dat → [Obnova](./restore.md) ze zálohy.

## Související

- [Produkční deployment](../installation/production.md).
- [Acceptance testy](./acceptance.md).
- [Provozní checklist](./checklist.md).
