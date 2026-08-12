# Simulační scénáře

Scénáře jsou skripty, které mění stav simulovaných zařízení a slouží k předvádění chování
i k testování reakcí systému (alarmy, upozornění, obnovy). Jsou definované v
`inventory/scenarios/*.yaml`.

## Struktura scénáře

| Pole          | Popis                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------- |
| `id`          | Identifikátor scénáře (použije se v URL při spuštění).                                            |
| `name`        | Lidský název.                                                                                     |
| `description` | Krátký popis účelu.                                                                               |
| `steps[]`     | Sekvence kroků: `set` (nastaví hodnoty role), `availability` (online/offline), `wait` (prodleva). |

## Přehled scénářů

Tabulka je generovaná z `inventory/scenarios/*.yaml`:

<ScenarioRunner />

## Spuštění

Scénář spustíš přes controller API (mutační endpoint — vyžaduje bearer token):

```bash
curl -X POST http://localhost:8080/showroom-api/api/v1/scenarios/<id>/run \
  -H "Authorization: Bearer <token-z-runtime/secrets/bootstrap-credentials.txt>"
```

Například ukázkový scénář showroomu:

```bash
curl -X POST http://localhost:8080/showroom-api/api/v1/scenarios/showroom-demo/run \
  -H "Authorization: Bearer <token>"
```

::: warning
Token se čte z `runtime/secrets/bootstrap-credentials.txt` na hostiteli a v dokumentaci se
nikdy nezobrazuje. Scénáře mění stav — spouštěj je vědomě.
:::

## Typické použití

- **`visitor-enters`** — předvedení sekvence příchodu návštěvníka (dveře → přítomnost → dveře).
- **`showroom-demo`** — ukázkové rozsvícení, ambientní světlo, rolety a media.
- **`showroom-closing`** — zhasnutí, vypnutí media a zatažení rolet.
- **`device-offline`** — přepne povinný senzor do offline pro test systémového alarmu.
- **`low-battery`** — sníží baterii pod práh pro test upozornění.
- **`recovery-after-outage`** — návrat online a obnovení bezpečného stavu.

## Související

- [Acceptance testy](./acceptance.md).
- [Lokální vývoj](../development/local.md).
