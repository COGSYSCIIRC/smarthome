# Rollback

Rollback vrací platformu na předchozí známou funkční verzi po nezdařeném nasazení nebo regresi.
Na rozdíl od [Obnovy](./restore.md), která řeší data/stav, rollback řeší verzi nasazeného kódu
a konfigurace.

## Kdy volit rollback

- Acceptance testy po deploymentu selžou a příčinu nelze rychle opravit.
- Po nasazení se objeví regrese ovlivňující provoz showroomu.
- Nová verze způsobuje drift, který nelze dorovnat reconcile.

## Postup

1. **Zjisti aktuální a cílovou verzi.** Aktuální release (běží-li controller):

   <ReleaseInfo />

2. **Zálohuj aktuální stav** (pro případ potřeby forenzní analýzy):

   ```bash
   make backup
   ```

3. **Přepni repozitář na předchozí release** (tag / commit ověřené funkční verze):

   ```bash
   git checkout <predchozi-release-tag>
   ```

4. **Znovu nasaď** do příslušného prostředí:

   ```bash
   make deploy-staging      # nebo
   make deploy-production   # projde přes bezpečnostní bránu
   ```

5. **Ověř** stav, drift a acceptance:

   <DriftStatus />

   ```bash
   make acceptance
   ```

## Zásady

- Rollback produkce vždy prochází **stejnou** bezpečnostní bránou jako běžný deployment —
  `commissioned` musí být `true` a žádná povinná role nesmí být na simulátoru/placeholderu.
- Pokud rollback verze vyžaduje i starší stav dat, kombinuj ho s [Obnovou](./restore.md).
- Po rollbacku zaznamenej příčinu selhání do [Release procesu](./release.md), aby se
  neopakovala.

## Související

- [Obnova](./restore.md).
- [Release proces](./release.md).
- [Produkční deployment](../installation/production.md).
