# Katalog pořízeného hardwaru

Přehled fyzických zařízení pořízených pro CIIRC Smart Home Showroom. Vychází z **karet
technologií (KT)** jednotlivých veřejných zakázek (VZ) a z **konkrétních nabídek** vybraných
dodavatelů — u každé položky je uveden **skutečně zakoupený produkt** (nabídka č. 1, případně
upřesněný pozdějším nákupem).

::: tip Vztah k inventory
Zařízení, která zapadají do normalizovaného modelu controlleru (5 komponent Home Assistanta:
`binary_sensor`, `sensor`, `light`, `cover`, `switch`), jsou **integrována** — mají profil,
roli a binding v [inventory](../operations/inventory.md) a generovanou [kartu profilu](../devices/index.md).
Ostatní zařízení jsou zde **evidována** (víme, že je máme k dispozici) a mají popsanou cestu
nativní integrace do Home Assistanta, kterou normalizovaná vrstva controlleru nepokrývá
(media_player, vacuum, climate, cloud API…).
:::

## Legenda stavu

| Značka         | Význam                                                                              |
| -------------- | ----------------------------------------------------------------------------------- |
| ✅ Integrováno | Má profil + roli + binding v inventory; entita vzniká přes MQTT discovery.          |
| 📄 Evidováno   | Fyzicky pořízeno a zdokumentováno; do HA se pojí nativní integrací mimo controller. |

## Kategorie

- [Chytrá domácnost — senzory a aktory](./smart-home.md) — integrovaná zařízení VZ29 (světla, spínače, zásuvky, rolety, radary, senzory kvality vzduchu, zvonek…).
- [Chytré spotřebiče](./appliances.md) — kávovar, audio systém, vysavač, čistička vzduchu, chytré WC, lednice.
- [Další chytrá zařízení](./assistive.md) — hlasový asistent, SOS tlačítko, chytrá miska.
- [Infrastruktura a rozhraní](./infrastructure.md) — mini počítač, Zigbee koordinátor, dotykový display, tablet, zrcadlo, NFC karty, telefon.
- [Zdravotní a wearable přístroje](./health.md) — sada přístrojů pro snímání fyziologických hodnot (VZ24).
- [Nábytek demonstračního pracoviště](./furniture.md) — vybavení bytu (VZ25).
- [Nastavení HA integrací](./integrations.md) — návod, jak zprovoznit nativní integrace (Sonos, Roborock, Home Connect, SmartThings, SwitchBot, Withings).

## Souhrnná tabulka

| VZ     | Zařízení (záměr KT)               | Pořízený produkt                           | Konektivita          | Stav |
| ------ | --------------------------------- | ------------------------------------------ | -------------------- | ---- |
| 29_1   | Ovládání rolety a závěsů          | Tuya/LYAiLOT WiFi pohon (D1209050)         | WiFi/Tuya            | ✅   |
| 29_2   | Termostatická hlavice             | Tesla Smart TV500                          | Zigbee               | ✅   |
| 29_3   | Zavlažování květin                | WiFi zavlažovač (12 hlavic)                | WiFi                 | ✅   |
| 29_4   | Sada senzorů I (PIR)              | Aeotec Multipurpose Sensor (GP-AEOMPSEU)   | Zigbee               | ✅   |
| 29_5   | Sada senzorů II (teplota/vlhkost) | Tesla Smart Temp&Humidity (TSL-SEN-TAHLCD) | Zigbee               | ✅   |
| 29_6   | Chytrá zásuvka                    | Homematic IP HmIP-PSM-PE                   | Homematic IP         | ✅   |
| 29_8   | Domácí zvonek                     | SMT Chytrý zvonek SR2                      | WiFi/Tuya            | ✅   |
| 29_9   | Sada senzorů III (osvětlenost)    | Xiaomi Mi Light Detection (GZCGQ01LM)      | Zigbee               | ✅   |
| 29_15  | Chytrá žárovka                    | WOOX 5085-Diamond (R5085-DIAMOND)          | WiFi/Tuya            | ✅   |
| 29_16  | Vypínač světla                    | Meross MSS510                              | WiFi                 | ✅   |
| 29_19  | Mikrovlnný radar 5.8 GHz          | MERRITEK Tuya Zigbee                       | Zigbee               | ✅   |
| 29_20  | mmWave radar 24 GHz + pád         | SMARSECUR Tuya Zigbee                      | Zigbee               | ✅   |
| 29_21  | mmWave radar 24 GHz + osvětlení   | Linptech ES1                               | Zigbee               | ✅   |
| 29_22  | mmWave radar 60 GHz               | Aqara FP1 (RTCZCGQ11LM)                    | Zigbee               | ✅   |
| 29_23  | Senzor CO2 NDIR                   | Tuya CO2 NDIR                              | Zigbee               | ✅   |
| 29_24  | Senzor CO2 ABC                    | Titan Products TPZRCO2HT-Z3                | Zigbee               | ✅   |
| 29_25  | Senzor kvality vzduchu VOC        | frient AQSZB-110                           | Zigbee               | ✅   |
| 29_26  | Chytré stropní světlo             | Yeelight Arwen Ceiling 450 S               | WiFi                 | ✅   |
| 17     | Chytrý kávovar                    | Siemens EQ900 TQ903R09                     | WiFi (Home Connect)  | 📄   |
| 19     | Domácí audio systém               | Sonos Beam 2 + Sub Mini; 8× Era 100        | WiFi (Sonos)         | 📄   |
| 20     | Robotický vysavač                 | Roborock Q7                                | WiFi (Roborock)      | 📄   |
| 21     | Zvlhčovač → čistička vzduchu      | SwitchBot Air Purifier Table               | WiFi/BLE (SwitchBot) | 📄   |
| 22     | Chytré WC                         | TOTO Washlet RW                            | dálkový ovladač      | 📄   |
| 23     | Chytrá lednice                    | Samsung RS90F66BEFEO                       | WiFi (SmartThings)   | 📄   |
| 29_7   | Hlasový asistent                  | Google Nest Mini 2 (GA00781-EU)            | WiFi                 | 📄   |
| 29_14  | SOS tlačítko                      | Senzoor Klik SOS                           | GSM                  | 📄   |
| 29_17  | Fontána/miska pro psy             | Petkit Fresh (P7479)                       | BLE/WiFi             | 📄   |
| 29_10  | Dotykový display                  | Verbatim PMT-15                            | HDMI/USB-C           | 📄   |
| 29_11  | Mini počítač                      | Raspberry Pi 4 8GB                         | —                    | 📄   |
| 29_12  | Zigbee koordinátor                | Sonoff ZBDongle-P                          | USB/Zigbee 3.0       | 📄   |
| 29_13  | Přístupová NFC karta              | RFID TK4100 125 kHz                        | RFID                 | 📄   |
| 29_18  | Tablet                            | Samsung Galaxy Tab S6 Lite                 | WiFi                 | 📄   |
| 29_27  | Chytré zrcadlo                    | Artforma L49 + SmartScreen                 | WiFi/Android         | 📄   |
| 18     | Mobilní telefon                   | (standard dle seznamu obvyklých cen)       | —                    | 📄   |
| 24\_\* | Sada fyziologických přístrojů     | viz [Zdravotní přístroje](./health.md)     | BT/WiFi/cloud        | 📄   |
| 25     | Nábytek pracoviště                | viz [Nábytek](./furniture.md)              | —                    | 📄   |

> Ceny, počty kusů a odkazy na dodavatele jsou v jednotlivých kartách. Zdrojem záměru jsou
> karty technologií (KT) ze zadávací dokumentace; zdrojem produktu vybrané nabídky a pozdější nákup.
