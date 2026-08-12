# Controller API

Showroom controller (Node.js `24.16.0-alpine`) vystavuje REST API pro provoz platformy —
stav, drift, reconcile, scénáře, acceptance a release. API je dostupné přes Caddy na
`http://localhost:8080/showroom-api/`.

- **Base URL:** `http://localhost:8080/showroom-api/`
- **OpenAPI dokument:** `GET /api/v1/openapi.json`
- **Swagger UI:** `http://localhost:8080/showroom-api/docs`

## Autentizace

- **Čtecí endpointy (`GET`)** jsou bez tokenu.
- **Mutační endpointy (`POST`)** vyžadují **bearer token**:

  ```bash
  -H "Authorization: Bearer <token-z-runtime/secrets/bootstrap-credentials.txt>"
  ```

Token se v dokumentaci nikdy nezobrazuje. Viz [Bezpečnost](../security/index.md).

## Health a readiness

| Metoda | Endpoint   | Popis                                                      |
| ------ | ---------- | ---------------------------------------------------------- |
| GET    | `/healthz` | Liveness — proces běží.                                    |
| GET    | `/readyz`  | Readiness — controller je připravený obsluhovat požadavky. |

## Čtecí endpointy

| Metoda | Endpoint                | Popis                                     |
| ------ | ----------------------- | ----------------------------------------- |
| GET    | `/api/v1/status`        | Souhrn: prostředí, lokalita, role, drift. |
| GET    | `/api/v1/release`       | Verze, commit, čas sestavení.             |
| GET    | `/api/v1/devices`       | Seznam rolí/zařízení.                     |
| GET    | `/api/v1/devices/:role` | Detail jedné role.                        |
| GET    | `/api/v1/drift`         | Odchylky skutečného stavu od inventory.   |
| GET    | `/api/v1/acceptance`    | Výsledky posledního běhu acceptance.      |
| GET    | `/api/v1/openapi.json`  | OpenAPI specifikace.                      |
| GET    | `/api/v1/docs`          | Swagger UI.                               |

## Mutační endpointy (bearer token)

| Metoda | Endpoint                          | Popis                                  |
| ------ | --------------------------------- | -------------------------------------- |
| POST   | `/api/v1/scenarios/:scenario/run` | Spustí simulační scénář.               |
| POST   | `/api/v1/provision/reconcile`     | Dorovná skutečný stav podle inventory. |
| POST   | `/api/v1/provision/permit-join`   | Otevře párovací okno (Zigbee).         |
| POST   | `/api/v1/acceptance/run`          | Spustí acceptance testy.               |
| POST   | `/api/v1/devices/:role/command`   | Pošle příkaz zapisovatelné roli.       |

## Příklady

Stav a drift (bez tokenu):

```bash
curl http://localhost:8080/showroom-api/api/v1/status
curl http://localhost:8080/showroom-api/api/v1/drift
```

Reconcile (s tokenem):

```bash
curl -X POST http://localhost:8080/showroom-api/api/v1/provision/reconcile \
  -H "Authorization: Bearer <token>"
```

Příkaz zapisovatelné roli (např. rozsvícení hlavního světla):

```bash
curl -X POST http://localhost:8080/showroom-api/api/v1/devices/living_main_light/command \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"state":"ON","brightness":200}'
```

## Živé komponenty

Následující sekce čtou data přímo z API (zobrazí se, jen když controller běží):

### Stav

<SystemStatus />

### Drift

<DriftStatus />

### Release

<ReleaseInfo />

## Související

- [MQTT topicy](./mqtt-topics.md).
- [Inventory](../operations/inventory.md).
- [Simulační scénáře](../operations/scenarios.md).
- [Bezpečnost](../security/index.md).
