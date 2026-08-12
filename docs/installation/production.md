# Produkční deployment

Produkční prostředí (`production`) provozuje reálnou instalaci v showroomu. Všechny role jsou
vázané na driver `zigbee2mqtt` a napojené na fyzická Zigbee zařízení.

## Bezpečnostní brána (production safety gate)

Deployment do produkce je chráněný bránou, kterou vynucuje `scripts/validate.sh` a
`productionSafetyGate` v controlleru. Brána **odmítne** nasazení, dokud platí kterákoli z podmínek:

- `commissioned` v `inventory/environments/production.yaml` není `true`, **nebo**
- kterákoli povinná fyzická role stále používá placeholder IEEE adresu
  `0x0000000000000000`, **nebo**
- kterákoli povinná role používá binding `simulator`.

::: danger IEEE adresy nevymýšlej
Pole `ieee_address` je externí vstup z reálného párování. Při commissioningu ho nahraď
hodnotou, kterou nahlásí `make commission ROLE=<role>`. Nikdy nevymýšlej ani nekopíruj cizí
IEEE adresy — validace je fail-fast a nesprávná adresa deployment zastaví.
:::

## Postup nasazení

1. **Commissioning všech povinných rolí.** Pro každou roli spusť párování a zapiš skutečnou
   IEEE adresu do `production.yaml`. Viz [Commissioning](../commissioning/index.md).
2. **Nastav `commissioned: true`** v `inventory/environments/production.yaml` až po zapojení
   všech povinných rolí.
3. **Validace inventory.**

   ```bash
   npm run inventory:validate
   ```

4. **Deployment.**

   ```bash
   make deploy-production
   ```

   Target nejprve spustí bezpečnostní bránu; při jejím selhání se nic nenasadí.

5. **Acceptance testy.**

   ```bash
   make acceptance
   ```

## Kontrola po nasazení

Aktuální release, stav a drift (pokud controller běží):

<ReleaseInfo />

<SystemStatus />

<DriftStatus />

Po úspěšném nasazení nesmí být žádná povinná role v driftu a všechny musí hlásit `availability`
online.

## Vazby produkčního prostředí

Následující tabulka je generovaná z `inventory/environments/production.yaml`. Placeholder
IEEE adresy signalizují, že role ještě nebyla commissioned.

<EnvironmentBindings environment="production" />

## Rollback

Pokud nasazení selže nebo se projeví regrese, použij [Rollback](../operations/rollback.md)
a případně [Obnovu ze zálohy](../operations/restore.md).
