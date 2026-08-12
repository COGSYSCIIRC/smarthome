# Obnova

Obnova vrátí platformu do stavu zachyceného zálohou. Používá se po havárii, po nezdařeném
deploymentu nebo při migraci na nový hostitel.

## Postup

1. **Zastav běžící stack**, aby obnova nezasahovala do živých dat:

   ```bash
   make down
   ```

2. **Obnov ze zálohy:**

   ```bash
   make restore
   ```

   Vyber archiv, ze kterého se má obnovit (dle konvence a výpisu dostupných záloh).

3. **Spusť stack:**

   ```bash
   make up            # development / staging
   # nebo
   make up-hardware   # pokud je připojený Zigbee koordinátor
   ```

4. **Ověř stav a drift:**

   <SystemStatus />

   <DriftStatus />

5. **Spusť acceptance testy:**

   ```bash
   make acceptance
   ```

## Na co dát pozor

- **Zigbee síť.** Obnova Zigbee2MQTT síťových dat musí odpovídat reálné síti (stejný
  koordinátor, IEEE adresy). Nesoulad se projeví jako drift nebo nedostupná zařízení.
- **Tajné údaje.** Pokud se obnovují i `runtime/secrets/`, zkontroluj, že tokeny odpovídají
  aktuálně nasazené konfiguraci.
- **Verze.** Obnovuj do stejných verzí komponent, z jakých záloha vznikla (viz
  [Release proces](./release.md)).

## Vztah k rollbacku

Obnova řeší návrat dat/stavu. Návrat verze aplikace řeší [Rollback](./rollback.md) — obě
operace se často kombinují.

## Související

- [Zálohování](./backup.md).
- [Rollback](./rollback.md).
- [Acceptance testy](./acceptance.md).
