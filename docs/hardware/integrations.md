# Nastavení nativních HA integrací

Chytré spotřebiče a wearables (Sonos, Roborock, Siemens/Home Connect, Samsung/SmartThings,
SwitchBot, Withings…) **nespadají do normalizované vrstvy controlleru** (5 komponent) a pojí se
do Home Assistanta **nativní integrací výrobce**. Tato stránka je návod (scaffolding), jak je
zprovoznit — dokončení proběhne v HA UI při [commissioningu](../commissioning/index.md), až
budou zařízení fyzicky připojená.

::: warning Co nejde připravit dopředu
Integrace níže vyžadují **přihlašovací údaje / OAuth** a/nebo **fyzicky zprovozněné zařízení**
v aplikaci výrobce. Nic se proto nepředvyplňuje „naprázdno" — fabrikovat config entry by šlo
proti [bezpečnostní bráně](../security/index.md) projektu. Tento návod říká přesně, **co obstarat
a kam kliknout**.
:::

## Typy integrací

| Integrace                     | Typ                        | Co je potřeba                     | VZ zařízení                    |
| ----------------------------- | -------------------------- | --------------------------------- | ------------------------------ |
| [Sonos](#sonos)               | lokální (auto-discovery)   | jen reproduktor v LAN             | [19 audio](./appliances.md)    |
| [SwitchBot](#switchbot)       | lokální BLE **nebo** cloud | BLE adaptér **nebo** token+secret | [21 čistička](./appliances.md) |
| [Roborock](#roborock)         | cloud                      | účet Roborock (e-mail + kód)      | [20 vysavač](./appliances.md)  |
| [Home Connect](#home-connect) | cloud OAuth                | developer client_id/secret + účet | [17 kávovar](./appliances.md)  |
| [SmartThings](#smartthings)   | cloud OAuth                | Samsung účet (OAuth)              | [23 lednice](./appliances.md)  |
| [Withings](#withings)         | cloud OAuth                | developer client_id/secret + účet | [24 zdravotní](./health.md)    |

**Lokální** (Sonos, SwitchBot BLE) naskočí většinou **samy** po zapojení zařízení do sítě —
HA nabídne „Objeveno". **Cloud/OAuth** vyžadují jednorázové obstarání údajů (viz checklist níže).

## Předpoklady

1. **Zařízení zprovozněné v aplikaci výrobce** (Sonos app, Mi/Roborock, Home Connect, SmartThings,
   SwitchBot, Withings Health Mate) a online. Bez toho cloud nevrátí žádné entity.
2. **HA dostupné na veřejné URL** kvůli OAuth callbacku. Redirect/callback URI je:

   ```
   <PUBLIC_BASE_URL>auth/external/callback
   ```

   Pro lokální default tedy `http://localhost:8080/auth/external/callback`. V produkci nastav
   `PUBLIC_BASE_URL` na skutečný https původ a použij jeho callback.

3. Integrace jsou dostupné automaticky (`default_config:` v [configuration.yaml](../components/mqtt-topics.md));
   nic se do YAML nepřidává — konfigurace je přes **Nastavení → Zařízení a služby → Přidat integraci**.

## Checklist údajů k obstarání

| Kde získat                                                        | Údaj                     | Použití                                                        |
| ----------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------- |
| [developer.home-connect.com](https://developer.home-connect.com/) | client_id, client_secret | Home Connect (kávovar) — přidat jako _Application Credentials_ |
| [developer.withings.com](https://developer.withings.com/)         | client_id, client_secret | Withings (váha, tlakoměr, hodinky, podložka, U-Scan)           |
| Samsung / SmartThings účet                                        | přihlášení (OAuth)       | SmartThings (lednice)                                          |
| Roborock účet                                                     | e-mail + ověřovací kód   | Roborock (vysavač)                                             |
| [SwitchBot app] → Profil → Vývojářské volby                       | token + secret           | SwitchBot Cloud (čistička) — alternativa k BLE                 |

> U OAuth integrací (Home Connect, Withings) se client_id/secret zadávají v HA přes
> **Nastavení → Zařízení a služby → nabídka ⋮ → Přihlašovací údaje aplikace** a jako
> _redirect URI_ v developer portálu se registruje callback z bodu 2.

---

## Sonos

- **Typ:** lokální (SSDP discovery). **VZ 19** — Sonos Beam 2 + Sub Mini, 8× Era 100.
- **Kroky:** zapoj reproduktory do LAN → HA je nabídne jako _Objeveno_ (Nastavení → Zařízení a
  služby). Potvrď. Bez cloudu.
- **Výsledek:** entity `media_player.*` (multiroom, TTS oznámení pro asistivní scénáře).
- **Dokumentace:** <https://www.home-assistant.io/integrations/sonos/>

## SwitchBot

- **Typ:** lokální BLE **nebo** SwitchBot Cloud. **VZ 21** — Air Purifier Table.
- **BLE cesta:** vyžaduje Bluetooth adaptér na hostiteli (Raspberry Pi má vestavěný). HA →
  Přidat integraci → _SwitchBot_.
- **Cloud cesta:** v SwitchBot app zapni vývojářský režim, získej **token + secret**, zadej při
  přidání _SwitchBot Cloud_.
- **Výsledek:** entita čističky (`fan`/`humidifier` dle modelu) + senzor PM2.5.
- **Dokumentace:** <https://www.home-assistant.io/integrations/switchbot/> · <https://www.home-assistant.io/integrations/switchbot_cloud/>

## Roborock

- **Typ:** cloud (účet). **VZ 20** — Roborock Q7.
- **Kroky:** HA → Přidat integraci → _Roborock_ → zadej e-mail účtu Roborock → opiš ověřovací
  kód z e-mailu. (Vysavač musí být zprovozněný v Roborock/Mi app.)
- **Výsledek:** entita `vacuum.*`, mapa, plánování úklidu.
- **Dokumentace:** <https://www.home-assistant.io/integrations/roborock/>

## Home Connect

- **Typ:** cloud OAuth (application credentials). **VZ 17** — Siemens EQ900.
- **Kroky:**
  1. Na [developer.home-connect.com](https://developer.home-connect.com/) vytvoř aplikaci,
     jako _Redirect URI_ zadej callback z Předpokladů (bod 2). Získáš client_id/secret.
  2. V HA → Zařízení a služby → ⋮ → _Přihlašovací údaje aplikace_ → přidej client_id/secret
     pro Home Connect.
  3. Přidat integraci → _Home Connect_ → přihlas se účtem, u kterého je kávovar registrovaný.
- **Výsledek:** kávovar jako Home Connect zařízení (stav, programy, notifikace údržby).
- **Dokumentace:** <https://www.home-assistant.io/integrations/home_connect/>

## SmartThings

- **Typ:** cloud OAuth. **VZ 23** — Samsung RS90F66BEFEO (lednice).
- **Kroky:** HA → Přidat integraci → _SmartThings_ → projdi OAuth přihlášením k Samsung/SmartThings
  účtu, u kterého je lednice registrovaná. (Novější HA nevyžaduje osobní token, jede přes cloud OAuth.)
- **Výsledek:** teploty zón, dveře, režimy, spotřeba.
- **Dokumentace:** <https://www.home-assistant.io/integrations/smartthings/>

## Withings

- **Typ:** cloud OAuth (application credentials). **VZ 24** — váhy (Body Smart), tlakoměr (BPM),
  hodinky (ScanWatch 2), podložka (Sleep Analyzer), U-Scan, BeamO.
- **Kroky:**
  1. Na [developer.withings.com](https://developer.withings.com/) vytvoř aplikaci, _Callback URL_
     = callback z Předpokladů (bod 2). Získáš client_id/secret.
  2. V HA → _Přihlašovací údaje aplikace_ → přidej pro Withings.
  3. Přidat integraci → _Withings_ → OAuth přihlášení k účtu Health Mate s přístroji.
- **Výsledek:** hmotnost/složení těla, krevní tlak, tep/EKG/SpO₂, spánek, přítomnost v lůžku.
- **Dokumentace:** <https://www.home-assistant.io/integrations/withings/>

---

## Bez integrace

- **TOTO Washlet RW** (VZ 22) — bez API; do scénářů jen nepřímo (přítomnost v koupelně,
  měřená zásuvka).
- **Google Nest Mini** (VZ 29_7) — přes [Google Cast](https://www.home-assistant.io/integrations/cast/)
  jako `media_player` (TTS); hlasové ovládání HA přes Google Assistant je omezené.
- **Senzoor Klik SOS** (VZ 29_14) — uzavřený GSM systém, bez HA integrace; pro scénář „přivolání
  pomoci" slouží [radar s detekcí pádu](../devices/radar-presence-fall.md).
- **Oxymetry, glukometry, prsteny, lékovka** — většinou bez oficiální HA integrace; data přes
  app výrobce, případně komunitní integrace / BLE proxy.

## Automatizace registrace (volitelné, budoucí)

Registraci _Application Credentials_ a spuštění config-flow lze zautomatizovat rozšířením služby
`ha-bootstrap` (už dnes vytváří MQTT config entry přes HA API). OAuth krok (souhlas v prohlížeči)
ale zůstává interaktivní. Až budou k dispozici developer client_id/secret, lze je předat přes
prostředí a bootstrap je zaregistruje — do té doby platí manuální postup výše.
