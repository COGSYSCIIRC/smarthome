# Chytré spotřebiče

Chytré domácí spotřebiče pořízené pro showroom. Jde o „chytrá" zařízení, jejichž funkce
(přehrávač, vysavač, klimatizace/čistička, velký spotřebič) **nespadají do 5 normalizovaných
komponent** controlleru. Do Home Assistanta se proto pojí **nativní integrací** daného
výrobce — níže je u každého uvedena. V [inventory](../operations/inventory.md) tato zařízení
zatím nemají roli; lze ji doplnit, pokud bude potřeba je řídit přes normalizovanou vrstvu.

::: info Zdroj = skutečný nákup
Produkt a odkaz „**Nákup**" odpovídají reálně pořízenému kusu a **mají přednost před záměrem
z karty technologie (KT)**, který byl obecnější (např. „zvlhčovač" → pořízena čistička).
:::

> **Zprovoznění v Home Assistantovi:** postup pro každou nativní integraci (Sonos, Roborock,
> Home Connect, SmartThings, SwitchBot) je v [Nastavení HA integrací](./integrations.md).

---

### Kávovar — Siemens EQ900

- **VZ / KT:** 17 — Chytrý kávovar; 2 ks
- **Produkt:** Siemens **TQ903R09 EQ900** (plnoautomatický, Home Connect)
- **Konektivita:** WiFi (Home Connect)
- **Nákup:** [planeo.cz — Siemens TQ903R09 EQ900](https://www.planeo.cz/siemens-tq903r09-eq900)
- **Stav v HA:** 📄 Evidováno
- **HA integrace:** [Home Connect](https://www.home-assistant.io/integrations/home_connect/) (cloud OAuth) — stav, programy, notifikace údržby.

### Domácí audio systém — Sonos

- **VZ / KT:** 19 — Chytrý domácí audio systém; 16 ks
- **Produkt:** Sonos **Set Beam 2 + Sub Mini** (1×) a Sonos **Era 100** Black (8×)
- **Konektivita:** WiFi (Sonos), mDNS/UPnP
- **Nákup:** [voix.cz — Sonos Set Beam 2 + Sub Mini](https://www.voix.cz/sonos-sety-all/sonos-set-beam-2-sub-mini/?variantId=20961) · [alza.cz — Sonos Era 100 Black](https://www.alza.cz/sonos-era-100-black-d7683882.htm)
- **Stav v HA:** 📄 Evidováno
- **HA integrace:** [Sonos](https://www.home-assistant.io/integrations/sonos/) (lokální) — `media_player`, multiroom, hlasové oznámení (TTS) pro asistivní scénáře.

### Robotický vysavač — Roborock Q7

- **VZ / KT:** 20 — Chytrý robotický vysavač; 3 ks
- **Produkt:** Roborock **Q7** (BF Black), vysávání + vytírání
- **Konektivita:** WiFi (Roborock/Xiaomi)
- **Nákup:** [alza.cz — Roborock Q7 BF Black](https://www.alza.cz/roborock-q7-bf-black-d12979144.htm)
- **Stav v HA:** 📄 Evidováno
- **HA integrace:** [Roborock](https://www.home-assistant.io/integrations/roborock/) (cloud) — entita `vacuum`, mapa, plánování úklidu.

### Čistička vzduchu — SwitchBot Air Purifier

- **VZ / KT:** 21 — Automatický zvlhčovač vzduchu; 5 ks (reálně pořízena **čistička** vzduchu)
- **Produkt:** SwitchBot **Air Purifier Table**
- **Konektivita:** WiFi / Bluetooth (SwitchBot)
- **Nákup:** [kryteo.cz — SwitchBot Air Purifier Table](https://www.kryteo.cz/cisticky-vzduchu/cisticka-vzduchu-switchbot-air-purifier-table/)
- **Stav v HA:** 📄 Evidováno
- **HA integrace:** [SwitchBot](https://www.home-assistant.io/integrations/switchbot/) (BLE) nebo [SwitchBot Cloud](https://www.home-assistant.io/integrations/switchbot_cloud/) — `fan`/čistička + senzor PM2.5.
- **Pozn.:** KT požadovala zvlhčovač; pořízena čistička vzduchu SwitchBot.

### Chytré WC — TOTO Washlet RW

- **VZ / KT:** 22 — Chytré WC; 1 ks
- **Produkt:** **TOTO Washlet RW** (sprchovací bidetové sedátko, dálkový ovladač)
- **Konektivita:** dálkový ovladač (bez otevřeného API)
- **Nákup:** [dusch-wc24.eu — TOTO Washlet RW](https://dusch-wc24.eu/products/toto-washlet-rw)
- **Stav v HA:** 📄 Evidováno
- **HA integrace:** bez oficiální integrace. Případné zapojení do scénářů jen nepřímo (např. senzor přítomnosti v koupelně, chytrá zásuvka pro měření spotřeby).

### Lednice s mrazákem — Samsung RS90F66BEFEO

- **VZ / KT:** 23 — Chytrá lednice s mrazákem; 1 ks
- **Produkt:** Samsung **RS90F66BEFEO** (side-by-side, SmartThings)
- **Konektivita:** WiFi (SmartThings)
- **Nákup:** [alza.cz — Samsung RS90F66BEFEO](https://www.alza.cz/samsung-rs90f66befeo-d12903576.htm)
- **Stav v HA:** 📄 Evidováno
- **HA integrace:** [SmartThings](https://www.home-assistant.io/integrations/smartthings/) (cloud OAuth) — teploty zón, dveře, režimy, spotřeba.
