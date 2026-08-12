# Bezpečnost

Tato stránka shrnuje bezpečnostní model platformy, zacházení s tajnými údaji a základní
threat model. Platí napříč všemi prostředími.

## Zásady pro tajné údaje

- **Nikdy neverzuj tajné údaje.** Hesla, tokeny a Zigbee síťové klíče patří do
  `runtime/secrets/` (mimo git), typicky `runtime/secrets/bootstrap-credentials.txt`.
- **Nikdy tajné údaje nekopíruj do dokumentace** ani do ukázek příkazů — v příkladech používej
  placeholder `<token>`.
- **Zálohy jsou citlivé.** Archiv z `make backup` obsahuje tajné údaje i Zigbee síťová data;
  ukládej ho šifrovaně.

## Autentizace API

Controller rozlišuje čtecí a mutační endpointy:

- **Čtecí** (`GET`) — stav, drift, release, seznam zařízení, acceptance výsledky.
- **Mutační** (`POST`) — reconcile, permit-join, spuštění scénáře, spuštění acceptance,
  příkaz zařízení. Vyžadují **bearer token**.

```bash
curl -X POST http://localhost:8080/showroom-api/api/v1/provision/reconcile \
  -H "Authorization: Bearer <token>"
```

Token se čte z `runtime/secrets/bootstrap-credentials.txt`.

## Síťový model

- **Caddy** (`2.11.1-alpine`) je jediný veřejný vstupní bod (port `8080`). Ostatní služby
  jsou dostupné jen na interní síti.
- Dokumentace je servírovaná na stejném originu jako Home Assistant (`/docs/`), takže běží
  v iframe v HA bez cross-origin problémů.
- MQTT broker (Mosquitto) není vystaven ven přes Caddy.

## Threat model (přehled)

| Hrozba                                     | Dopad                                                    | Opatření                                                             |
| ------------------------------------------ | -------------------------------------------------------- | -------------------------------------------------------------------- |
| Únik tajných údajů (git, dokumentace, log) | Kompromitace HA a API                                    | Secrets jen v `runtime/secrets/`, mimo git; placeholdery v ukázkách. |
| Neautorizovaná mutace přes API             | Nechtěná změna stavu zařízení                            | Bearer token na všech mutačních endpointech.                         |
| Nasazení nedokončené produkce              | Povinná role na simulátoru/placeholderu v ostrém provozu | Produkční bezpečnostní brána (`commissioned` + kontrola bindingů).   |
| Podvržená / chybná IEEE adresa             | Reconcile na cizí zařízení                               | IEEE adresy jsou externí vstup, validované fail-fast; nevymýšlet.    |
| Kompromitace Zigbee sítě                   | Odposlech/ovládání zařízení                              | Síťové klíče jako tajné údaje; zálohy šifrované.                     |
| Únik zálohy                                | Kompletní kompromitace                                   | Šifrované úložiště, přístup podle potřeby.                           |

## Produkční bezpečnostní brána

Produkce se nenasadí, dokud `commissioned != true` nebo kterákoli povinná role používá
simulátor či placeholder IEEE adresu `0x0000000000000000`. Detaily viz
[Produkční deployment](../installation/production.md).

## Doporučení pro provoz

- Rotuj tokeny podle provozní politiky a po každém podezření na únik.
- Omez fyzický přístup k Zigbee koordinátoru a hostiteli.
- Pravidelně kontroluj, že žádné tajné údaje neprosákly do gitu ani logů.

## Související

- [Produkční deployment](../installation/production.md).
- [Zálohování](../operations/backup.md).
- [Controller API](../components/controller-api.md).
