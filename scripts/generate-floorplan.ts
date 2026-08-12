/**
 * Generate the Home Assistant floor-plan dashboard from the site inventory.
 *
 * The dashboard background (`homeassistant/www/floorplan.svg`) IS the original
 * architectural drawing (dispozice 1:50, `260309 ASIST BYT CIIRK`), cropped to the
 * plan from its vector PDF — so it is exact. This script only computes WHERE each
 * site role/sensor sits on that drawing and writes the picture-elements view
 * `homeassistant/dashboards/floorplan.yaml`.
 *
 *   npm run floorplan:generate
 *
 * Room centroids come from `inventory/sites/ciirc-showroom.yaml` → floor_plan (mm).
 * The mm → drawing mapping below was calibrated from the drawing's own grid
 * (axes 1–19 / rows A–J). If the drawing SVG is re-cropped, update CAL + VIEWBOX.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// Cache-busting version derived from the drawing itself. HA serves /local with a
// 31-day Cache-Control, so the ?v=<hash> forces browsers to refetch when it changes.
function svgVersion(): string {
  const p = join(ROOT, 'homeassistant/www/floorplan.svg');
  return existsSync(p) ? createHash('md5').update(readFileSync(p)).digest('hex').slice(0, 8) : '1';
}

// mm (plan coords) → drawing SVG user units (calibrated from the grid axes).
const CAL = { sx: 1 / 17.658, ox: 257.8, sy: -1 / 17.639, oy: 566.3 };
// viewBox of homeassistant/www/floorplan.svg (drawing with grid + background removed).
const VIEWBOX = { x: 188, y: 199, w: 774, h: 426 };
const toPct = (mmx: number, mmy: number) => {
  const cx = mmx * CAL.sx + CAL.ox;
  const cy = mmy * CAL.sy + CAL.oy;
  return { left: ((cx - VIEWBOX.x) / VIEWBOX.w) * 100, top: ((cy - VIEWBOX.y) / VIEWBOX.h) * 100 };
};

type P2 = [number, number];
interface Role {
  id: string;
  display_name: string;
  area: string;
  capability: string;
  entity_slug?: string;
}
interface Room {
  id: string;
  areas: string[];
  polygon: P2[];
}
interface Site {
  roles: Role[];
  floor_plan: { rooms: Room[] };
}

const COMPONENT: Record<string, string> = {
  occupancy: 'binary_sensor',
  contact: 'binary_sensor',
  illuminance: 'sensor',
  temperature: 'sensor',
  humidity: 'sensor',
  power: 'sensor',
  energy: 'sensor',
  light: 'light',
  position: 'cover',
  power_state: 'switch',
};
const entityId = (r: Role) =>
  `${COMPONENT[r.capability] ?? 'sensor'}.ciirc_${r.entity_slug ?? r.id}`;

// icon + whether to show the value badge (numeric sensors)
const ROLE_UI: Record<string, { icon: string; badge?: boolean }> = {
  entrance_presence: { icon: 'mdi:motion-sensor' },
  entrance_illuminance: { icon: 'mdi:brightness-5', badge: true },
  entrance_door: { icon: 'mdi:door' },
  living_temperature: { icon: 'mdi:thermometer', badge: true },
  living_humidity: { icon: 'mdi:water-percent', badge: true },
  living_main_light: { icon: 'mdi:ceiling-light' },
  living_ambient_light: { icon: 'mdi:led-strip-variant' },
  demo_blinds: { icon: 'mdi:blinds' },
  media_power: { icon: 'mdi:television' },
  energy_power: { icon: 'mdi:flash', badge: true },
  energy_consumption: { icon: 'mdi:counter', badge: true },
};

function centroid(poly: P2[]): P2 {
  let x = 0;
  let y = 0;
  for (const [px, py] of poly) {
    x += px;
    y += py;
  }
  return [x / poly.length, y / poly.length];
}

function main() {
  const site = parse(
    readFileSync(join(ROOT, 'inventory/sites/ciirc-showroom.yaml'), 'utf8'),
  ) as Site;
  const rooms = site.floor_plan.rooms;
  const roomForArea = (a: string) => rooms.find((r) => r.areas.includes(a));

  // group roles by room
  const byRoom = new Map<string, Role[]>();
  for (const role of site.roles) {
    const room = roomForArea(role.area);
    if (!room) continue;
    const list = byRoom.get(room.id) ?? [];
    list.push(role);
    byRoom.set(room.id, list);
  }

  interface Placed {
    role: Role;
    left: number;
    top: number;
  }
  const placed: Placed[] = [];
  for (const [roomId, roles] of byRoom) {
    const room = rooms.find((r) => r.id === roomId)!;
    const [cx, cy] = centroid(room.polygon);
    const cols = Math.ceil(Math.sqrt(roles.length));
    const rows = Math.ceil(roles.length / cols);
    const gap = 820; // mm between clustered sensors
    roles.forEach((role, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const wx = cx + (col - (cols - 1) / 2) * gap;
      const wy = cy - (row - (rows - 1) / 2) * gap;
      const { left, top } = toPct(wx, wy);
      placed.push({ role, left, top });
    });
  }

  const elements = placed
    .map(({ role, left, top }) => {
      const ui = ROLE_UI[role.id] ?? { icon: 'mdi:help-circle' };
      const eid = entityId(role);
      const pos = `top: ${top.toFixed(1)}%\n              left: ${left.toFixed(1)}%`;
      if (ui.badge) {
        return (
          `          - type: state-badge\n` +
          `            entity: ${eid}\n` +
          `            title: ${role.display_name}\n` +
          `            style:\n              ${pos}`
        );
      }
      return (
        `          - type: state-icon\n` +
        `            entity: ${eid}\n` +
        `            icon: ${ui.icon}\n` +
        `            title: ${role.display_name}\n` +
        `            tap_action:\n              action: more-info\n` +
        `            style:\n              ${pos}\n` +
        `              '--paper-item-icon-color': '#1f6feb'\n` +
        `              color: '#1f6feb'\n` +
        `              background: rgba(255, 255, 255, 0.85)\n` +
        `              border-radius: 50%\n` +
        `              padding: 4px`
      );
    })
    .join('\n');

  const yaml =
    `# GENEROVÁNO skriptem scripts/generate-floorplan.ts — needit ručně.\n` +
    `# Podklad homeassistant/www/floorplan.svg je VÝŘEZ původního výkresu 1:50\n` +
    `# (260309 ASIST BYT CIIRK). Senzory jsou umístěné přes kalibraci na rastr výkresu.\n` +
    `# Regeneruj po změně rozmístění: npm run floorplan:generate\n` +
    `title: Půdorys\n` +
    `views:\n` +
    `  - title: Půdorys\n` +
    `    path: pudorys\n` +
    `    icon: mdi:floor-plan\n` +
    `    type: panel\n` +
    `    cards:\n` +
    `      - type: picture-elements\n` +
    `        image: /local/floorplan.svg?v=${svgVersion()}\n` +
    `        elements:\n` +
    elements +
    `\n`;
  writeFileSync(join(ROOT, 'homeassistant/dashboards/floorplan.yaml'), yaml);
  console.log(`floorplan.yaml: ${placed.length} entity elements across ${byRoom.size} rooms`);
}

main();
