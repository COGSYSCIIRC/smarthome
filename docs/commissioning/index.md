# Commissioning Zigbee zařízení

Commissioning je proces napárování fyzického Zigbee zařízení k roli a zápisu jeho skutečné
IEEE adresy do inventory. Týká se prostředí `production` (a volitelně `staging` při hardwarové
validaci).

## Princip

Každá povinná role má v `production.yaml` vazbu na driver `zigbee2mqtt` s placeholder IEEE
adresou `0x0000000000000000`. Dokud placeholder zůstává, produkční bezpečnostní brána deployment
odmítne. Commissioning placeholder nahradí skutečnou adresou z reálného párování.

## Příkaz

```bash
make commission ROLE=<role>
```

Příkaz otevře párovací okno (permit-join) na omezenou dobu a asistuje s párováním konkrétní role.
Seznam rolí a jejich očekávaných modelů viz [Lokalita a role](../sites/index.md) nebo produkční
vazby v [Produkčním deploymentu](../installation/production.md).

## Checklist párování

<PairingChecklist />

## Ověření po napárování

Po zápisu IEEE adresy a reconcile ověř, že role není v driftu a hlásí online availability:

<DriftStatus />

<SystemStatus />

## Dokončení commissioningu

Až jsou napárované všechny **povinné** role a jejich skutečné IEEE adresy zapsané v
`production.yaml`, nastav:

```yaml
commissioned: true
```

Teprve pak projde produkční bezpečnostní brána a lze provést `make deploy-production`.

::: danger
IEEE adresy jsou externí vstup z reálného párování. Nikdy je nevymýšlej ani nekopíruj —
validace je fail-fast.
:::

## Související

- [Produkční deployment](../installation/production.md).
- [Vývoj s fyzickým Zigbee zařízením](../development/zigbee.md).
- [Řešení problémů](../troubleshooting/index.md).
