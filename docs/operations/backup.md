# Zálohování

Záloha uchovává stav a konfiguraci potřebné k obnově platformy — konfiguraci Home Assistantu,
Zigbee2MQTT (včetně síťových dat), stav controlleru a relevantní části `runtime/`.

## Spuštění zálohy

```bash
make backup
```

Záloha vznikne jako archiv v adresáři záloh na hostiteli (mimo repozitář). Archiv obsahuje
i tajné údaje — zacházej s ním jako s citlivým.

::: danger Citlivá data
Zálohy obsahují tajné údaje (`runtime/secrets/bootstrap-credentials.txt`) a Zigbee síťová data.
Ukládej je bezpečně, šifrovaně a nikdy neverzuj do gitu ani nesdílej v dokumentaci.
:::

## Co záloha obsahuje

| Oblast          | Obsah                                                                |
| --------------- | -------------------------------------------------------------------- |
| Home Assistant  | Konfigurace, databáze stavu, automatizace.                           |
| Zigbee2MQTT     | `configuration.yaml`, síťová data (párování, IEEE adresy).           |
| Controller      | Perzistentní stav, poslední release/acceptance výsledky.             |
| Runtime secrets | `runtime/secrets/` (citlivé).                                        |
| Inventory       | Verzované v gitu; zálohuje se přes repozitář, ne přes `make backup`. |

## Doporučená kadence

- Před každým `make deploy-production`.
- Před commissioningem, který mění Zigbee síť.
- Pravidelně (dle provozní politiky) pro produkci.

## Ověření zálohy

Zálohu pravidelně testuj obnovou do izolovaného prostředí — nezálohovaná obnova, kterou nikdo
neověřil, není záloha. Postup viz [Obnova](./restore.md).

## Související

- [Obnova](./restore.md).
- [Rollback](./rollback.md).
- [Provozní checklist](./checklist.md).
