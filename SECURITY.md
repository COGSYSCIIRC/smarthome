# Bezpečnost — CIIRC Smart Home Showroom Platform

Tento dokument popisuje bezpečnostní model platformy: threat model, autentizaci a
autorizaci MQTT, ochranu API, správu secrets, zabezpečení reverzní proxy,
produkční bránu a postup pro odpovědné nahlášení zranitelnosti.

## Odpovědné nahlášení (responsible disclosure)

Našli jste zranitelnost? Kontaktujte prosím **security@ciirc.cvut.cz**
(placeholder — nahraďte reálnou adresou týmu). Nezveřejňujte detaily, dokud
nedojde k nápravě. Prosíme o rozumnou lhůtu na opravu před zveřejněním.

## 1. Threat model

Chráněné hodnoty: integrita showroomu (nikdo nezvenčí neovládá zařízení),
důvěrnost secrets (MQTT hesla, bearer tokeny), dostupnost demonstrace.

Uvažovaní aktéři a hranice:

- **Návštěvník sítě / veřejný internet.** Přístup pouze přes Caddy na portu
  8080/tcp. Broker, Zigbee2MQTT admin a interní API nejsou vystaveny.
- **Škodlivé/špatně nakonfigurované MQTT zařízení.** Broker nemá anonymní
  přístup; každý klient má vlastní účet a ACL omezuje topiky.
- **Kompromitovaný vývojářský stroj / únik secrets.** Secrets nejsou v gitu,
  jsou v runtime adresáři s právy 0600 a `.env` je gitignored.
- **Chybné nasazení na produkci.** Produkční brána blokuje deploy bez
  commissioned hardwaru (viz §7).

Mimo rozsah: fyzická bezpečnost Zigbee koordinátoru a útoky na Zigbee rádiovou
vrstvu (mitigace: časově omezený permit-join, viz §8).

## 2. MQTT autentizace a ACL

- **Žádný anonymní přístup.** Mosquitto (2.1.2-alpine) je nakonfigurován bez
  `allow_anonymous`; přihlášení je povinné.
- **Oddělené účty** pro každou službu: `homeassistant`, `zigbee2mqtt`,
  `showroom-controller`, `device-simulator`. Sdílení účtů je zakázáno.
- **ACL na úrovni topiců.** Každý účet smí jen to, co potřebuje — např. simulator
  publikuje pouze do `ciirc/simulator/v1/#`, controller vlastní publikaci
  discovery `homeassistant/#` a kanonické `ciirc/showroom/v1/#`. Home Assistant
  discovery topiky pouze čte.
- **Soubory `mosquitto/config/passwd` a `mosquitto/config/acl` jsou gitignored** a
  generují se při bootstrapu; do repozitáře se nikdy necommitují.

## 3. Autorizace mutujících API

- Mutující operace controller API (příkazy měnící stav, `/set`, administrativní
  akce) vyžadují **bearer token** v hlavičce `Authorization: Bearer <token>`.
- Čtecí/status endpointy (`/healthz`, status) mohou být bez tokenu pro účely
  health-checku, ale nesmí umožnit žádnou mutaci.
- Tokeny jsou secrets — viz §4. Nikdy nejsou logovány (redakce citlivých polí je
  součást `packages/contracts`).

## 4. Správa secrets

- **Nikdy necommitovat secrets.** `.env`, `*.env.local`, `secrets.yaml`,
  `*.secret`, `mosquitto/config/passwd`, `mosquitto/config/acl` a `runtime/*` jsou
  v `.gitignore`.
- **Runtime secrets** žijí v `/var/lib/ciirc-smarthome-showroom/secrets` s právy
  adresáře `0700` a souborů `0600`, vlastník `ciirc`.
- **CI/CD proměnné** (`DEPLOY_SSH_KEY`, `STAGING_HOST`, `PRODUCTION_HOST`) jsou v
  GitLabu uloženy jako _protected_ a _masked_ proměnné, nikdy v `.gitlab-ci.yml`.
- Placeholder kontakty/adresy v repozitáři (např. TEST-NET IP 203.0.113.x) jsou
  zjevně příkladové a musí být před ostrým provozem nahrazeny.

## 5. Reverzní proxy a bezpečnostní hlavičky

Caddy (2.11.1-alpine) je jediný veřejný vstupní bod. Doporučené/očekávané
zabezpečení:

- Nastavené bezpečnostní hlavičky: `Strict-Transport-Security` (pokud TLS),
  `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` (resp.
  `Content-Security-Policy` s `frame-ancestors`), `Referrer-Policy`.
- Interní služby (HA, controller API) jsou dostupné jen skrze proxy, ne přímo.
- Admin a debug endpointy nejsou proxovány do veřejné cesty.

## 6. Žádné veřejné vystavení interních služeb

- **Mosquitto (1883)**, **Zigbee2MQTT admin UI (8081)** a **interní API** nejsou
  publikovány na veřejné rozhraní — pouze uvnitř compose sítě.
- Firewall na serveru otevírá **jen 8080/tcp** (Ansible `firewall` role);
  existující firewall se nevypíná.

## 7. Produkční bezpečnostní brána

Produkční nasazení je blokováno, dokud není inventář commissioned:

- `inventory/environments/production.yaml` má `commissioned: false` a všechny
  `ieee_address` jsou placeholder `0x0000000000000000`.
- Brána (`scripts/validate.sh` + production gate v `packages/contracts`) **odmítne
  deploy**, pokud `commissioned != true` nebo pokud kterákoli povinná fyzická role
  používá placeholder / simulator binding.
- `deploy-production` v CI navíc běží **jen z tagů** `v\d+\.\d+\.\d+`, ručně, po
  úspěšném staging a s předchozím backupem.

## 8. Zigbee — časově omezený permit-join

Párování nových Zigbee zařízení (`permit_join`) je vždy **časově omezené** a
zapíná se jen během commissioning fáze. Trvale otevřený permit-join je zakázán —
snižuje riziko nechtěného/škodlivého připojení zařízení.

## 9. Skenování závislostí a dodavatelský řetězec

- Všechny komponenty jsou **pinned** na konkrétní verzi (`versions.env`) — žádné
  `latest`. Aktualizace jsou vědomé a review-ované.
- Doporučené skenování závislostí v CI (`npm audit` / SCA nástroj) a sledování
  bezpečnostních advisories pro pinned komponenty.
- Kontejnerové image se staví z pinned bází a tagují commit SHA (viz
  `.gitlab-ci.yml`), takže je nasazení reprodukovatelné a auditovatelné.

## 10. Provozní zásady

- Backup před každým produkčním nasazením (`scripts/backup.sh`), možnost obnovy
  (`scripts/restore.sh`).
- Po nasazení běží akceptační testy (`scripts/acceptance.sh`); jejich selhání
  shodí deploy job.
- Přístup na servery je přes SSH klíč z _protected_ CI proměnné; klíče se nikdy
  necommitují.
