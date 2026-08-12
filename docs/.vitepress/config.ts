import { defineConfig } from 'vitepress';

// Pinned component/image versions — surfaced across the docs.
export const VERSIONS = {
  homeAssistant: '2026.7.2',
  zigbee2mqtt: '2.12.1',
  mosquitto: '2.1.2-alpine',
  caddy: '2.11.1-alpine',
  node: '24.16.0-alpine',
  vitepress: '1.6.4',
};

export default defineConfig({
  lang: 'cs-CZ',
  title: 'CIIRC Smart Home Showroom',
  description:
    'Dokumentace platformy CIIRC Smart Home Showroom — Home Assistant, Zigbee2MQTT, ' +
    'showroom controller a simulátor zařízení pro chytrou domácnost CIIRC ČVUT.',

  base: '/docs/',
  lastUpdated: true,
  cleanUrls: false,
  ignoreDeadLinks: false,

  markdown: {
    lineNumbers: true,
  },

  themeConfig: {
    logo: undefined,

    search: {
      provider: 'local',
    },

    editLink: {
      pattern: 'https://gitlab.com/ciirc/smarthome-showroom/-/edit/main/docs/:path',
      text: 'Upravit tuto stránku na GitLabu',
    },

    lastUpdatedText: 'Aktualizováno',

    docFooter: {
      prev: 'Předchozí',
      next: 'Další',
    },

    outline: {
      label: 'Na této stránce',
      level: [2, 3],
    },

    darkModeSwitchLabel: 'Vzhled',
    lightModeSwitchTitle: 'Přepnout na světlý režim',
    darkModeSwitchTitle: 'Přepnout na tmavý režim',
    sidebarMenuLabel: 'Menu',
    returnToTopLabel: 'Zpět nahoru',

    nav: [
      { text: 'Úvod', link: '/architecture/' },
      {
        text: 'Instalace',
        items: [
          { text: 'Rychlý start', link: '/installation/quick-start' },
          { text: 'Produkční deployment', link: '/installation/production' },
        ],
      },
      {
        text: 'Vývoj',
        items: [
          { text: 'Lokální vývoj', link: '/development/local' },
          { text: 'Fyzické Zigbee zařízení', link: '/development/zigbee' },
          { text: 'Staging', link: '/development/staging' },
        ],
      },
      { text: 'Zařízení', link: '/devices/' },
      { text: 'Hardware', link: '/hardware/' },
      { text: 'Provoz', link: '/operations/inventory' },
      {
        text: 'Reference',
        items: [
          { text: 'MQTT topicy', link: '/components/mqtt-topics' },
          { text: 'Controller API', link: '/components/controller-api' },
          { text: 'Bezpečnost', link: '/security/' },
          { text: 'Řešení problémů', link: '/troubleshooting/' },
        ],
      },
    ],

    sidebar: [
      {
        text: 'Přehled',
        items: [
          { text: 'Domů', link: '/' },
          { text: 'Úvod a architektura', link: '/architecture/' },
          { text: 'Lokalita a role', link: '/sites/' },
          { text: 'Půdorys a dřevostavba', link: '/sites/floor-plan' },
        ],
      },
      {
        text: 'Instalace',
        collapsed: false,
        items: [
          { text: 'Rychlý start', link: '/installation/quick-start' },
          { text: 'Produkční deployment', link: '/installation/production' },
        ],
      },
      {
        text: 'Vývoj',
        collapsed: false,
        items: [
          { text: 'Lokální vývoj', link: '/development/local' },
          { text: 'Vývoj s fyzickým Zigbee', link: '/development/zigbee' },
          { text: 'Staging', link: '/development/staging' },
        ],
      },
      {
        text: 'Zařízení',
        collapsed: false,
        items: [
          { text: 'Profily zařízení', link: '/devices/' },
          { text: 'Senzor přítomnosti', link: '/devices/presence-sensor' },
          { text: 'Senzor teploty a vlhkosti', link: '/devices/temperature-humidity-sensor' },
          { text: 'Dveřní kontakt', link: '/devices/door-contact' },
          { text: 'Stmívatelné světlo', link: '/devices/dimmable-light' },
          { text: 'Barevné světlo', link: '/devices/color-light' },
          { text: 'Roleta', link: '/devices/cover' },
          { text: 'Chytrá zásuvka', link: '/devices/smart-plug' },
          { text: 'Měřič spotřeby', link: '/devices/power-meter' },
          { text: 'Termostatická hlavice', link: '/devices/radiator-valve' },
          { text: 'Kontaktní senzor s teplotou', link: '/devices/contact-temperature-sensor' },
          { text: 'Senzor osvětlení', link: '/devices/illuminance-sensor' },
          { text: 'Radar přítomnosti', link: '/devices/radar-presence' },
          { text: 'Radar přítomnosti + osvětlení', link: '/devices/radar-presence-illuminance' },
          { text: 'Radar přítomnosti + pád', link: '/devices/radar-presence-fall' },
          { text: 'Senzor CO2', link: '/devices/co2-sensor' },
          { text: 'Senzor kvality vzduchu (VOC)', link: '/devices/air-quality-voc-sensor' },
          { text: 'WiFi barevné světlo', link: '/devices/wifi-color-light' },
          { text: 'WiFi nástěnný vypínač', link: '/devices/wifi-wall-switch' },
          { text: 'WiFi pohon rolety', link: '/devices/wifi-roller-blind' },
          { text: 'Chytrá zásuvka s měřením', link: '/devices/metered-plug' },
          { text: 'Zavlažovací ovladač', link: '/devices/irrigation-valve' },
          { text: 'Video zvonek', link: '/devices/video-doorbell' },
          { text: 'Přidání nového zařízení', link: '/devices/add-device' },
          { text: 'Commissioning', link: '/commissioning/' },
        ],
      },
      {
        text: 'Katalog hardwaru',
        collapsed: false,
        items: [
          { text: 'Přehled katalogu', link: '/hardware/' },
          { text: 'Chytrá domácnost (senzory a aktory)', link: '/hardware/smart-home' },
          { text: 'Chytré spotřebiče', link: '/hardware/appliances' },
          { text: 'Další chytrá zařízení', link: '/hardware/assistive' },
          { text: 'Infrastruktura a rozhraní', link: '/hardware/infrastructure' },
          { text: 'Zdravotní a wearable přístroje', link: '/hardware/health' },
          { text: 'Nábytek pracoviště', link: '/hardware/furniture' },
          { text: 'Nastavení HA integrací', link: '/hardware/integrations' },
        ],
      },
      {
        text: 'Provoz',
        collapsed: false,
        items: [
          { text: 'Inventory', link: '/operations/inventory' },
          { text: 'Simulační scénáře', link: '/operations/scenarios' },
          { text: 'Acceptance testy', link: '/operations/acceptance' },
          { text: 'Zálohování', link: '/operations/backup' },
          { text: 'Obnova', link: '/operations/restore' },
          { text: 'Rollback', link: '/operations/rollback' },
          { text: 'Provozní checklist', link: '/operations/checklist' },
          { text: 'Release proces', link: '/operations/release' },
        ],
      },
      {
        text: 'Komponenty a reference',
        collapsed: false,
        items: [
          { text: 'MQTT topicy', link: '/components/mqtt-topics' },
          { text: 'Controller API', link: '/components/controller-api' },
          { text: 'Bezpečnost', link: '/security/' },
          { text: 'Řešení problémů', link: '/troubleshooting/' },
        ],
      },
    ],

    socialLinks: [{ icon: 'gitlab', link: 'https://gitlab.com/ciirc/smarthome-showroom' }],
  },
});
