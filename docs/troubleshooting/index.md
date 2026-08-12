# Řešení problémů

Přehled nejčastějších problémů a postupů, jak je diagnostikovat. Začni vždy kontrolou stavu
a driftu.

## Rychlá diagnostika

<SystemStatus />

<DriftStatus />

<ReleaseInfo />

Pokud jsou komponenty zobrazené jako „nedostupné", controller neběží — spusť stack
(`make up`) a zkontroluj kontejnery.

## Dokumentace / stack neběží

| Příznak                             | Kontrola                                            |
| ----------------------------------- | --------------------------------------------------- |
| `http://localhost:8080/` neodpovídá | Běží Caddy? Je volný port `8080`?                   |
| `/docs/` vrací 404                  | Byl build dokumentace nasazen? Je `base: '/docs/'`? |
| `/showroom-api/` neodpovídá         | Běží controller? `GET /showroom-api/healthz`        |
| Kontejner se restartuje             | Prohlédni logy daného kontejneru.                   |

Ověření zdraví controlleru:

```bash
curl http://localhost:8080/showroom-api/healthz
curl http://localhost:8080/showroom-api/readyz
```

## Role je v driftu

1. Zjisti detail: `GET /showroom-api/api/v1/drift`.
2. Ověř, že driver role v daném prostředí odpovídá očekávání
   ([Lokalita a role](../sites/index.md)).
3. Spusť reconcile:

   ```bash
   curl -X POST http://localhost:8080/showroom-api/api/v1/provision/reconcile \
     -H "Authorization: Bearer <token>"
   ```

4. Pokud drift přetrvává, zkontroluj MQTT topicy role
   ([MQTT topicy](../components/mqtt-topics.md)).

## Zařízení hlásí offline

- Zkontroluj `availability` topic role (`.../availability`).
- V simulaci ověř, že simulátor běží a nebyl spuštěn scénář `device-offline`.
- U fyzického zařízení zkontroluj Zigbee2MQTT, dosah a baterii.
- Obnovu bezpečného stavu lze vyvolat scénářem `recovery-after-outage`.

## Fyzické zařízení se nenapáruje

| Kontrola                     | Detail                                      |
| ---------------------------- | ------------------------------------------- |
| Permit-join otevřený?        | Spusť `make commission ROLE=<role>` znovu.  |
| Zařízení v párovacím režimu? | Podrž tlačítko dle výrobce (5–10 s).        |
| Správný model?               | Model musí být v `expected_models` profilu. |
| Koordinátor dostupný?        | Spuštěno přes `make up-hardware`?           |

Kompletní postup viz [Commissioning](../commissioning/index.md).

## Produkční deployment se zastaví na bráně

Bezpečnostní brána odmítá nasazení, když:

- `commissioned` není `true`, nebo
- povinná role má placeholder IEEE `0x0000000000000000`, nebo
- povinná role používá `simulator`.

Řešení: dokonči [Commissioning](../commissioning/index.md) a nastav `commissioned: true`.

## Mutační API vrací 401 / 403

Mutační endpointy vyžadují bearer token z `runtime/secrets/bootstrap-credentials.txt`.
Ověř hlavičku `Authorization: Bearer <token>`. Viz [Bezpečnost](../security/index.md).

## Kam dál

- [Provozní checklist](../operations/checklist.md).
- [Controller API](../components/controller-api.md).
- [MQTT topicy](../components/mqtt-topics.md).
