# Infrastruktura a rozhraní

Výpočetní, síťová a ovládací zařízení, na kterých platforma běží nebo přes která se ovládá.
Nejsou to senzory/aktory, proto nemají roli v inventory — jsou evidována jako vybavení.

---

### Mini počítač — Raspberry Pi 4 (8 GB)

- **VZ / KT:** 29_11 — Mini počítač; 10 ks
- **Produkt:** **Raspberry Pi 4 Model B, 8 GB RAM** (BCM2711, USB 3.0, Gbit Ethernet)
- **Stav v HA:** 📄 Evidováno — **hostitel** stacku (Home Assistant Container, Zigbee2MQTT, Mosquitto, showroom controller). Viz [Produkční deployment](../installation/production.md).

### Zigbee koordinátor — Sonoff ZBDongle-P

- **VZ / KT:** 29_12 — HomeAssistant Zigbee komunikátor (IOT sniffer); 5 ks
- **Produkt:** Sonoff **ZBDongle-P** (Zigbee 3.0, TI CC2652P + CP2102N, externí anténa, Z-Stack koordinátor)
- **Konektivita:** USB; Zigbee 3.0
- **Stav v HA:** 📄 Evidováno — **koordinátor** Zigbee sítě pro [Zigbee2MQTT](../development/zigbee.md). Není to entita, ale brána, přes kterou všechna Zigbee zařízení komunikují.

### Dotykový display — Verbatim PMT-15

- **VZ / KT:** 29_10 — Dotykový display; 3 ks
- **Produkt:** **Verbatim PMT-15** 15,6" (Full HD 1920×1080, IPS, dotykový, HDMI + USB-C PD)
- **Konektivita:** HDMI / USB-C
- **Stav v HA:** 📄 Evidováno — nástěnný **panel dashboardu** (kiosk režim Lovelace).

### Tablet — Samsung Galaxy Tab S6 Lite

- **VZ / KT:** 29_18 — Tablet (přenosné dotykové zařízení); 4 ks
- **Produkt:** Samsung **Galaxy Tab S6 Lite** (2022), 10,4", 64 GB, WiFi
- **Konektivita:** WiFi, Bluetooth
- **Stav v HA:** 📄 Evidováno — mobilní **ovládání** (HA Companion app / dashboard).

### Chytré zrcadlo — Artforma L49 + SmartScreen

- **VZ / KT:** 29_27 — Chytré zrcadlo (Android, dotykové, WiFi); 2 ks
- **Produkt:** Artforma **L49** zrcadlo (130×80 cm, LED podsvícení) s doplňkem **SmartScreen** (Android dotykový panel)
- **Konektivita:** WiFi, Android
- **Stav v HA:** 📄 Evidováno — informační panel (počasí, kalendář, HA dashboard přes prohlížeč/app na Android panelu).

### Přístupová NFC/RFID karta — TK4100

- **VZ / KT:** 29_13 — Přístupová NFC karta; 1250 ks
- **Produkt:** **RFID karta TK4100** 125 kHz (kompatibilní s EM4100), PVC 85,5×54 mm
- **Konektivita:** RFID 125 kHz (pasivní)
- **Stav v HA:** 📄 Evidováno — přístup/identifikace přes čtečku; v HA přes `tag`/událost čtečky.
- **Pozn.:** TK4100 je 125 kHz RFID (pro čtení), nikoli 13,56 MHz NFC.

### Mobilní telefon

- **VZ / KT:** 18 — Chytrý mobilní telefon; 5 ks
- **Produkt:** standardní chytrý telefon dle Seznamu obvyklých cen (KT ani nabídka se nepřikládaly)
- **Stav v HA:** 📄 Evidováno — mobilní **ovládání a notifikace** (HA Companion app, presence tracking).
