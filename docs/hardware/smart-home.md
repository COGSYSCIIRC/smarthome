# Chytrá domácnost — senzory a aktory

Integrovaná zařízení komponenty VZ29. Každá karta uvádí záměr z karty technologie (KT),
skutečně pořízený produkt, konektivitu a napojení do platformy (profil + role + binding).
Zigbee zařízení se v produkci pojí přes `zigbee2mqtt`, WiFi/Homematic přes MQTT most (`mqtt`);
ve vývoji a stagingu běží [simulátor](../development/local.md).

---

## Osvětlení

### Chytrá žárovka — WOOX 5085-Diamond

- **VZ / KT:** 29_15 — Chytrá žárovka (intenzita, barva, teplota); 40 ks
- **Produkt:** WOOX 5085-Diamond Smart WiFi E27 LED (prod. č. **R5085-DIAMOND**), RGB + laditelná bílá, patice E27
- **Konektivita:** WiFi 2,4 GHz (Tuya); Google Assistant, Alexa
- **Stav v HA:** ✅ profil [`wifi-color-light`](../devices/wifi-color-light.md), role `living_bulb_light` (oblast _living_)
- **Integrace:** WiFi/Tuya → MQTT most (`mqtt`), příp. LocalTuya. Dev/staging = simulátor.

### Chytré stropní světlo — Yeelight Arwen 450 S

- **VZ / KT:** 29_26 — Chytré stropní světlo (barva, teplota); 3 ks
- **Produkt:** Yeelight Arwen Ceiling Light 450 S, RA95, 50 W, laditelná bílá + barevné podsvícení
- **Konektivita:** WiFi (Yeelight/Mi Home)
- **Stav v HA:** ✅ profil [`wifi-color-light`](../devices/wifi-color-light.md), role `living_ceiling_light` (oblast _living_)
- **Integrace:** nativní [Yeelight](https://www.home-assistant.io/integrations/yeelight/) integrace (LAN) → MQTT most. Dev/staging = simulátor.

### Nástěnný vypínač — Meross MSS510

- **VZ / KT:** 29_16 — Chytrý vypínač/zapínač světla; 60 ks
- **Produkt:** Meross Smart Wi-Fi Wall Switch **MSS510** (1-way, dotykový)
- **Konektivita:** WiFi 2,4 GHz; HomeKit, Google, Alexa
- **Stav v HA:** ✅ profil [`wifi-wall-switch`](../devices/wifi-wall-switch.md), role `living_wall_switch` (oblast _living_)
- **Integrace:** nativní [Meross](https://www.home-assistant.io/integrations/) (LAN) → MQTT most. Dev/staging = simulátor.

---

## Ovládání prostředí

### WiFi pohon rolety — Tuya/LYAiLOT

- **VZ / KT:** 29_1 — Chytré ovládání rolety a závěsů; 10 ks
- **Produkt:** Tuya/LYAiLOT WiFi motorový pohon žaluzií/závěsů (obj. **D1209050**)
- **Konektivita:** WiFi (Tuya/Smart Life); Alexa, Google, IFTTT
- **Stav v HA:** ✅ profil [`wifi-roller-blind`](../devices/wifi-roller-blind.md), role `living_wifi_blinds` (oblast _living_)
- **Integrace:** Tuya cloud / LocalTuya → MQTT most (`mqtt`, position 0–100). Dev/staging = simulátor.

### Termostatická hlavice — Tesla Smart TV500

- **VZ / KT:** 29_2 — Chytrá termostatická hlavice na topná tělesa; 15 ks
- **Produkt:** Tesla Smart Thermostatic Valve **TV500** (kód TSL23_012), ventily RA/RAV/RAVL/M30/M28, baterie
- **Konektivita:** Zigbee; Google, Alexa, Tuya
- **Stav v HA:** ✅ profil [`radiator-valve`](../devices/radiator-valve.md), role `living_radiator_valve` (oblast _living_)
- **Integrace:** Zigbee2MQTT. Normalizovaná vrstva vystavuje `local_temperature` a `battery`; nastavení požadované teploty (setpoint) probíhá nativní `climate` entitou ze Z2M.

### Zavlažovací ovladač — WiFi (AliExpress)

- **VZ / KT:** 29_3 — Automatické zařízení na zavlažování květin; 5 ks
- **Produkt:** WiFi automatický zavlažovač (12 kapkových hlavic, dobíjecí Li baterie, libovolná nádoba)
- **Konektivita:** WiFi (Tuya/Smart Life)
- **Stav v HA:** ✅ profil [`irrigation-valve`](../devices/irrigation-valve.md), role `living_irrigation` (oblast _living_)
- **Integrace:** Tuya cloud / LocalTuya → MQTT most (spínání čerpadla). Dev/staging = simulátor.

### Měřená zásuvka — Homematic IP HmIP-PSM-PE

- **VZ / KT:** 29_6 — Chytrá zásuvka; 40 ks
- **Produkt:** Homematic IP Spínaná zásuvka s měřením spotřeby **HmIP-PSM-PE** (funguje i jako repeater)
- **Konektivita:** Homematic IP (bezdrátový vlastní systém)
- **Stav v HA:** ✅ profil [`metered-plug`](../devices/metered-plug.md), role `energy_metered_plug` (oblast _energy_)
- **Integrace:** Homematic IP (homematicip_cloud / RaspberryMatic) → MQTT most; vystavuje spínání + `power` + `energy`. Dev/staging = simulátor.

---

## Přítomnost a bezpečnost

### Radar přítomnosti 5.8 GHz — MERRITEK

- **VZ / KT:** 29_19 — Mikrovlnný radar, pohybový senzor 5.8 GHz Zigbee; 10 ks
- **Produkt:** MERRITEK mikrovlnný radar (Tuya Zigbee), zápustná montáž do stropu, detekce dýchání, měření osvětlení
- **Konektivita:** Zigbee (Tuya)
- **Stav v HA:** ✅ profil [`radar-presence-illuminance`](../devices/radar-presence-illuminance.md), role `living_presence_radar` (oblast _living_)
- **Integrace:** Zigbee2MQTT. Vystavuje `occupancy` + `illuminance`.

### Radar přítomnosti 24 GHz — Linptech ES1

- **VZ / KT:** 29_21 — mmWave radar 24 GHz + osvětlení Zigbee; 10 ks
- **Produkt:** Linptech Presence Sensor **ES1** (24 GHz mmWave), napájení USB, vyžaduje Tuya Zigbee hub
- **Konektivita:** Zigbee (Tuya)
- **Stav v HA:** ✅ profil [`radar-presence-illuminance`](../devices/radar-presence-illuminance.md), role `entrance_presence_radar` (oblast _entrance_)
- **Integrace:** Zigbee2MQTT. Vystavuje `occupancy` + `illuminance`.

### Radar přítomnosti a pádu 24 GHz — SMARSECUR

- **VZ / KT:** 29_20 — mmWave Doppler radar 24 GHz s detekcí pádu Zigbee; 10 ks
- **Produkt:** SMARSECUR mmWave 24 GHz radar (Tuya Zigbee), detekce přítomnosti + **pádu**, montáž do stropu
- **Konektivita:** Zigbee (Tuya)
- **Stav v HA:** ✅ profil [`radar-presence-fall`](../devices/radar-presence-fall.md), role `demo_fall_radar` (oblast _demo/ložnice_)
- **Integrace:** Zigbee2MQTT. Vystavuje `occupancy`, `fall` (bezpečnostní alarm) a `illuminance`. Klíčové pro asistivní scénáře.

### mmWave radar přítomnosti 60 GHz — Aqara FP1

- **VZ / KT:** 29_22 — mmWave Doppler radar 60 GHz Zigbee; 10 ks
- **Produkt:** Aqara Human Presence Sensor **FP1** (RTCZCGQ11LM), Zigbee 3.0, detekce i nepatrných pohybů
- **Konektivita:** Zigbee 3.0
- **Stav v HA:** ✅ profil [`radar-presence`](../devices/radar-presence.md), role `living_presence_mmwave` (oblast _living_)
- **Integrace:** Zigbee2MQTT. Vystavuje `occupancy`.

### Video zvonek — SMT SR2

- **VZ / KT:** 29_8 — Chytrý domácí zvonek; 4 ks
- **Produkt:** SMT Chytrý zvonek s kamerou **SR2** (Tuya), Full HD, záběr 166°, obousměrná komunikace
- **Konektivita:** WiFi (Tuya/Smart Life)
- **Stav v HA:** ✅ profil [`video-doorbell`](../devices/video-doorbell.md), role `entrance_doorbell` (oblast _entrance_)
- **Integrace:** Tuya → MQTT most pro binární události `ding` a `motion`; video stream nativní Tuya/kamerovou integrací. Dev/staging = simulátor.

### Kontaktní senzor s teplotou — Aeotec Multipurpose

- **VZ / KT:** 29_4 — Sada domácích senzorů I (pohyb, kontakt, přítomnost PIR); 150 ks
- **Produkt:** Aeotec Multipurpose Sensor (**GP-AEOMPSEU**), Zigbee — magnetický kontakt dveří/oken + teplota
- **Konektivita:** Zigbee
- **Stav v HA:** ✅ profil [`contact-temperature-sensor`](../devices/contact-temperature-sensor.md), role `entrance_contact_temp` (oblast _entrance_)
- **Integrace:** Zigbee2MQTT. Vystavuje `contact`, `temperature`, `battery`.
- **Pozn.:** KT požadovala PIR sadu; reálně pořízen kombinovaný kontaktní senzor s teploměrem (ne PIR). PIR/pohyb pokrývají radary 29_19–29_22.

---

## Kvalita prostředí

### Senzor teploty a vlhkosti — Tesla Smart Display

- **VZ / KT:** 29_5 — Sada domácích senzorů II (teplota, vlhkost); 10 ks
- **Produkt:** Tesla Smart Sensor Temperature & Humidity Display (**TSL-SEN-TAHLCD**), Zigbee, LCD
- **Konektivita:** Zigbee
- **Stav v HA:** ✅ profil [`temperature-humidity-sensor`](../devices/temperature-humidity-sensor.md), role `demo_temp_humidity` (oblast _demo/ložnice_)
- **Integrace:** Zigbee2MQTT. Vystavuje `temperature`, `humidity`, `battery`.

### Senzor osvětlení — Xiaomi Mi Light Detection

- **VZ / KT:** 29_9 — Sada domácích senzorů III (osvětlenost); 5 ks
- **Produkt:** Xiaomi Mi Light Detection Sensor (**GZCGQ01LM**), Zigbee 3.0, rozsah 0–83 000 lx
- **Konektivita:** Zigbee 3.0
- **Stav v HA:** ✅ profil [`illuminance-sensor`](../devices/illuminance-sensor.md), role `demo_illuminance` (oblast _demo/ložnice_)
- **Integrace:** Zigbee2MQTT. Vystavuje `illuminance` + `battery`.

### Senzor CO2 NDIR — Tuya

- **VZ / KT:** 29_23 — Senzor CO2 NDIR + teplota, vlhkost Zigbee; 10 ks
- **Produkt:** Tuya CO2 senzor (NDIR, vysoká přesnost), alarm při překročení limitu
- **Konektivita:** Zigbee (Tuya)
- **Stav v HA:** ✅ profil [`co2-sensor`](../devices/co2-sensor.md), role `living_co2` (oblast _living_)
- **Integrace:** Zigbee2MQTT. Vystavuje `carbon_dioxide`, `temperature`, `humidity`.

### Senzor CO2 ABC — Titan Products TPZRCO2HT-Z3

- **VZ / KT:** 29_24 — Senzor CO2 s autokalibrací ABC + teplota, vlhkost Zigbee; 5 ks
- **Produkt:** Titan Products **TPZRCO2HT-Z3** (Zigbee 3.0), ABC autokalibrace, místnostní provedení
- **Konektivita:** Zigbee 3.0
- **Stav v HA:** ✅ profil [`co2-sensor`](../devices/co2-sensor.md), role `demo_co2` (oblast _demo/ložnice_)
- **Integrace:** Zigbee2MQTT. Vystavuje `carbon_dioxide`, `temperature`, `humidity`.

### Senzor kvality vzduchu VOC — frient AQSZB-110

- **VZ / KT:** 29_25 — Senzor kvality vzduchu VOC + teplota, vlhkost Zigbee; 10 ks
- **Produkt:** frient Air Quality Sensor **AQSZB-110** (Zigbee 3.0), měření VOC + teplota + vlhkost + baterie
- **Konektivita:** Zigbee 3.0
- **Stav v HA:** ✅ profil [`air-quality-voc-sensor`](../devices/air-quality-voc-sensor.md), role `living_air_quality` (oblast _living_)
- **Integrace:** Zigbee2MQTT. Vystavuje `voc`, `temperature`, `humidity`, `battery`.
