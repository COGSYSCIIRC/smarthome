# Další chytrá zařízení

Zařízení chytré domácnosti, která se do Home Assistanta pojí mimo normalizovanou vrstvu
controlleru (uzavřený ekosystém, GSM, nebo omezené/žádné API).

---

### Hlasový asistent — Google Nest Mini 2

- **VZ / KT:** 29_7 — Audio zařízení pro hlasové asistenty; 20 ks
- **Produkt:** Google **Nest Mini** 2. generace, Charcoal (prod. č. GA00781-EU)
- **Konektivita:** WiFi 2,4/5 GHz, Bluetooth; Google Assistant
- **Stav v HA:** 📄 Evidováno
- **HA integrace:** [Google Cast](https://www.home-assistant.io/integrations/cast/) — `media_player` (přehrávání, TTS oznámení). Hlasové ovládání HA je přes Google Assistant omezené; pro plně lokální hlas lze zvážit HA Assist.

### SOS tlačítko — Senzoor Klik SOS

- **VZ / KT:** 29_14 — Chytré SOS tlačítko; 10 ks
- **Produkt:** Senzoor **Klik SOS** (nositelné, vývoj/výroba v ČR, měsíční tarif)
- **Konektivita:** GSM / mobilní síť
- **Stav v HA:** 📄 Evidováno
- **HA integrace:** žádná přímá — uzavřený GSM systém posílá SOS do vlastní aplikace/kontaktům. Pro HA scénář „přivolání pomoci" slouží spíše detekce pádu radarem [`radar-presence-fall`](../devices/radar-presence-fall.md) (role `demo_fall_radar`).

### Chytrá miska pro psy — Petkit Fresh

- **VZ / KT:** 29_17 — Fontána s vodou pro psy; 3 ks (reálně pořízena **miska s váhou**)
- **Produkt:** Petkit **Fresh** 0,45 l (prod. č. P7479), integrovaná váha porcí
- **Konektivita:** Bluetooth/WiFi + aplikace
- **Stav v HA:** 📄 Evidováno
- **HA integrace:** bez oficiální integrace (případně komunitní Petkit integrace).
- **Pozn.:** KT požadovala vodní fontánu; pořízena chytrá miska s vážením.
