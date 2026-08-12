# Zdravotní a wearable přístroje (VZ24)

Sada přístrojů pro snímání fyziologických hodnot pro pracoviště asistivních technologií
(CIIRC B-248). Slouží výzkumu neinstitucionální péče o osoby se sníženými kognitivními
schopnostmi. Jde o zdravotní/wearable přístroje mimo normalizovanou vrstvu controlleru —
do Home Assistanta se pojí přes cloud výrobce nebo Bluetooth, kde integrace existuje.

::: info Zdroj = skutečný nákup
Odkazy „**Nákup**" vedou na reálně pořízené kusy a **mají přednost před obecným záměrem KT**.
U několika položek bylo pořízeno **více variant** pro srovnávací testování.
:::

> **Zprovoznění v Home Assistantovi:** Withings zařízení (váha Body Smart, tlakoměr BPM,
> ScanWatch 2, Sleep Analyzer, U-Scan, BeamO) přes [Nastavení HA integrací](./integrations.md).

---

### Chytrá osobní váha s tělesnou analýzou

- **VZ / KT:** 24_1; 4 ks
- **Konektivita:** WiFi / Bluetooth (BIA analýza složení těla)
- **Nákup:**
  - [Xiaomi Mi Body Composition Scale](https://www.nejmobily.cz/Xiaomi-Mi-Body-Composition-Scale)
  - [Huawei Scale 3](https://www.alza.cz/huawei-scale-3-d12693266.htm)
  - [Withings Body Smart (černá)](https://www.k24.cz/product/860935/Withings_Body_Smart_cerny.html)
  - [Garmin Index S2 Black](https://www.tonerpartner.cz/garmin-index-s2-black-chytra-vaha-cerna-barva-202796cz/)
- **HA integrace:** [Withings](https://www.home-assistant.io/integrations/withings/) (cloud) pro Body Smart; ostatní přes cloud výrobce (Mi Fitness, Huawei Health, Garmin Connect).

### Oxymetr

- **VZ / KT:** 24_2; 5 ks
- **Konektivita:** převážně Bluetooth (SpO₂, tep)
- **Nákup:**
  - [iHealth Air PO3](https://www.elektrocr.cz/ihealth-air-po3-chytry-pulzni-oxymetr)
  - [Beurer PO 60 BT](https://www.svetpristroju.cz/Beurer-PO-60-BT-Oxymetr-d774.htm)
  - [Nonin 9590 Onyx Vantage](https://www.vyza.cz/pulzni-oxymetr-nonin-9590-onyx-vantage-akce-pouzdro-zdarma/)
  - [Wellue O2Ring (dobíjecí, s alarmem)](https://allegro.cz/produkt/pulzni-oxymetr-wellue-o2ring-cerny-dobijeci-s-alarmem-0df714cf-c807-4a54-b9f4-e9529dbfc6f0)
  - [Contec CMS50D](https://www.alza.cz/contec-cms50d-d6240240.htm)
- **HA integrace:** bez přímé oficiální integrace; data přes app výrobce, případně BLE proxy.

### Chytrý tlakoměr

- **VZ / KT:** 24_3; 5 ks
- **Konektivita:** Bluetooth / WiFi
- **Nákup:**
  - [Withings BPM (WPM05)](https://www.alza.cz/withings-wpm05-all-inter-d5694260.htm)
  - [iHealth Track KN-550BT (2×)](https://www.alza.cz/ihealth-track-kn-550bt-meric-krevniho-tlaku-d5652685.htm)
  - [Omron Evolv](https://www.alza.cz/omron-evolv-d5316437.htm)
  - [Beurer BM 54](https://www.alza.cz/beurer-bm-54-d6541032.htm)
- **HA integrace:** [Withings](https://www.home-assistant.io/integrations/withings/) pro BPM; ostatní přes cloud výrobce (iHealth, OMRON connect, Beurer).

### Glukometr

- **VZ / KT:** 24_4; 5 ks
- **Konektivita:** Bluetooth
- **Nákup:**
  - [iHealth Gluco BG5S Lite (2×)](https://www.express-servis.cz/p/ihealth-gluco-bg5s-lite-chytry-glukometr)
  - [Accu-Chek SmartGuide (CGM senzor)](https://www.euclekarna.cz/zdravotnicke-potreby/pristroje-a-prislusenstvi/glukometry-a-prislusenstvi/65287/senzor-accu-chek-smartguide)
  - [OneTouch (53070)](https://allegro.cz/produkt/onetouch-meric-hladiny-cukru-v-krvi-53070-4004779c-adcc-4114-8822-1f1565822756)
  - [Beurer GL 50](https://www.prvninakup.cz/beurer-gl-50-glukometr-2/)
- **HA integrace:** bez oficiální integrace; data přes app výrobce (mySugr/Accu-Chek, OneTouch Reveal, beurer HealthManager).

### Teploměr

- **VZ / KT:** 24_5; 20 ks
- **Konektivita:** Bluetooth
- **Nákup:**
  - [TrueLife Care Q10 BT](https://www.alza.cz/truelife-care-q10-bt-d6999363.htm)
  - [Tucky chytrý teploměr a monitor polohy 2v1 (18×)](https://tygotec.cz/tucky-chytry-teplomer-a-monitor-polohy-2v1/)
  - [Withings BeamO](https://www.k24.cz/product/971534/Withings_BeamO.html)
- **HA integrace:** [Withings](https://www.home-assistant.io/integrations/withings/) pro BeamO (multiscope: teplota/EKG/oxymetr/stetoskop); Tucky/TrueLife přes app výrobce.

### Přístroj pro imunoanalýzu (CRP tester)

- **VZ / KT:** 24_6; 1 ks
- **Konektivita:** WiFi/USB (profesionální přístroj)
- **Nákup:** [medimedi.cz — Boditech iChroma II](https://www.medimedi.cz/ichroma-2/)
- **HA integrace:** bez integrace (laboratorní přístroj, data lokálně/na tiskárnu).

### Chytrý tester moči

- **VZ / KT:** 24_7; 2 ks
- **Konektivita:** WiFi (U-Scan) / foto přes app (Vivoo)
- **Nákup:**
  - [Withings U-Scan Nutrio](https://www.withings.com/eu/en/u-scan-nutrio/shop)
  - [Vivoo testovací proužky (4 ks)](https://www.alza.cz/vivoo-testovaci-prouzek-4ks-d12432624.htm)
- **HA integrace:** Withings cloud pro U-Scan; Vivoo samostatná app.

### Inteligentní podložka (pod matraci)

- **VZ / KT:** 24_8; 3 ks (pořízeno 4×)
- **Konektivita:** WiFi
- **Nákup:** [alza.cz — Withings Sleep Analyzer (2020)](https://www.alza.cz/withings-sleep-analyzer-2020-d5835786.htm)
- **HA integrace:** [Withings](https://www.home-assistant.io/integrations/withings/) (cloud) — spánek, přítomnost v lůžku. Vhodné pro pracoviště analýzy spánku.

### Chytrý prsten

- **VZ / KT:** 24_9; 3 ks
- **Konektivita:** Bluetooth
- **Nákup:**
  - [Oura Ring 4 (vel. 10)](https://www.alza.cz/oura-ring-4-black-vel-10-d12882913.htm)
  - [Ultrahuman Ring Air](https://www.alza.cz/ultrahuman-ring-air?dq=7983155)
  - [RingConn Gen 2 Air (vel. 10, zlatý)](https://goodio.cz/produkt/302186-chytry-prsten-ringconn-gen-2-air-velikost-10-zlaty)
  - [Samsung Galaxy Ring (vel. 10, Titanium Black)](https://www.bohemiapc.cz/samsung-q500-galaxy-ring-size-10-titanium-black-eu/)
- **HA integrace:** bez oficiální integrace; data přes app výrobce (Oura, Ultrahuman, RingConn, Samsung Health). Komunitní integrace existují (např. Oura).

### Chytré hodinky

- **VZ / KT:** 24_10; 5 ks (pořízeno 2×)
- **Konektivita:** Bluetooth / cloud
- **Nákup:** [alza.cz — Withings ScanWatch 2 42 mm Black](https://www.alza.cz/withings-scanwatch-2-42mm-black-d7974940.htm)
- **HA integrace:** [Withings](https://www.home-assistant.io/integrations/withings/) (cloud) — tep, EKG, SpO₂, teplota, spánek.

### Chytrá lékovka / dávkovač léků

- **VZ / KT:** 24_11; 4 ks (pořízeno 1×)
- **Konektivita:** Bluetooth/WiFi + app
- **Nákup:** [ebay.com — chytrý dávkovač léků (pol. 22049220948)](https://www.ebay.com/p/22049220948)
- **HA integrace:** dle konkrétního modelu; typicky app výrobce.

### Pouzdro / kufr na přístroje

- **VZ / KT:** 24_12; 6 ks (pořízeno 12×)
- **Nákup:** [manutan.cz — hliníkový kufr s kolečky 485×340×210 mm](https://www.manutan.cz/cs/mcz/hlinikovy-kufr-s-kolecky-manutan-485-x-340-x-210-mm)
- **HA integrace:** — (přepravní/ochranné pouzdro medicínského setu, není zařízení).
