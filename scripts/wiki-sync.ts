/**
 * Generate the GitHub wiki mirror from the VitePress docs sources.
 *
 *   npm run docs:wiki                    # -> .wiki-build/
 *   npm run docs:wiki -- --out ../smarthome.wiki
 *
 * `docs/` stays the single source of truth. The wiki is a generated, downgraded
 * mirror: GitHub's wiki renderer has no Vue, no `:::` containers and no dynamic
 * routes, so this script rewrites those into plain markdown that degrades
 * gracefully instead of leaking VitePress syntax into the rendered page.
 *
 * Page names are flattened (`operations/inventory.md` -> `Operations-Inventory.md`)
 * because wiki links resolve against a flat namespace; `_Sidebar.md` restores the
 * Czech navigation titles from the VitePress sidebar so the flattening stays
 * invisible to readers.
 *
 * The script NEVER pushes — it only writes files. Publishing is a manual
 * `git -C <out> commit && git push` in the wiki clone.
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

import vitepressConfig from '../docs/.vitepress/config';
import { readEnvironments, readProfiles, readSite } from '../docs/.vitepress/data/read-inventory';
import type { Capability, DeviceProfile, Site } from '../docs/.vitepress/data/read-inventory';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = join(ROOT, 'docs');
const REPO_URL = 'https://github.com/COGSYSCIIRC/smarthome';

/** Base URL of the deployed VitePress docs, used for "open the live block" links. */
const DOCS_BASE_URL = (process.env.DOCS_BASE_URL ?? '').replace(/\/+$/, '');

const outArgIndex = process.argv.indexOf('--out');
const OUT = resolve(outArgIndex === -1 ? join(ROOT, '.wiki-build') : process.argv[outArgIndex + 1]);

const warnings: string[] = [];
const warn = (msg: string) => warnings.push(msg);

// ---------------------------------------------------------------------------
// Page naming
// ---------------------------------------------------------------------------

const titleCase = (segment: string) =>
  segment
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('-');

/** `operations/inventory.md` -> `Operations-Inventory`, `architecture/index.md` -> `Architecture`. */
function pageName(relPath: string): string {
  const withoutExt = relPath.replace(/\.md$/, '');
  if (withoutExt === 'index') return 'Home';
  const segments = withoutExt.split('/');
  if (segments[segments.length - 1] === 'index') segments.pop();
  return segments.map(titleCase).join('-');
}

/** Deployed URL of a source page (`cleanUrls: false`, so `.html`). */
function liveUrl(relPath: string): string | null {
  if (!DOCS_BASE_URL) return null;
  const base = (vitepressConfig.base ?? '/').replace(/\/+$/, '');
  return `${DOCS_BASE_URL}${base}/${relPath.replace(/\.md$/, '.html')}`;
}

// ---------------------------------------------------------------------------
// Source discovery
// ---------------------------------------------------------------------------

function collectMarkdown(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry.startsWith('.')) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) collectMarkdown(full, acc);
    // `[profile].md` is a dynamic route — regenerated from inventory further down.
    else if (entry.endsWith('.md') && !entry.startsWith('[')) acc.push(relative(DOCS, full));
  }
  return acc;
}

const sources = collectMarkdown(DOCS).sort();

/** Source path -> wiki page name. Device profile pages are added after generation. */
const pages = new Map<string, string>(sources.map((p) => [p, pageName(p)]));

/** Reverse lookup, so already-rewritten links are not resolved a second time. */
const wikiPageNames = new Set<string>();

/** Files under `docs/public/`, copied into the wiki repo alongside the pages. */
const PUBLIC = join(DOCS, 'public');
const publicAssets = new Set<string>(
  existsSync(PUBLIC) ? readdirSync(PUBLIC).filter((f) => statSync(join(PUBLIC, f)).isFile()) : [],
);

// ---------------------------------------------------------------------------
// Transforms
// ---------------------------------------------------------------------------

const CONTAINER_LABELS: Record<string, string> = {
  tip: '💡 Tip',
  info: 'ℹ️ Poznámka',
  warning: '⚠️ Upozornění',
  danger: '🛑 Pozor',
};

/** Vue components that render live data — the wiki gets a pointer instead. */
const COMPONENT_LABELS: Record<string, string> = {
  AcceptanceChecklist: 'Přehled acceptance testů',
  CapabilityTable: 'Tabulka capabilities profilu',
  DeviceParameters: 'Parametry profilu zařízení',
  DriftStatus: 'Aktuální drift rolí',
  EnvironmentBindings: 'Bindings prostředí',
  FloorPlan3D: '3D model dřevostavby',
  FloorPlanSVG: 'Interaktivní půdorys',
  PairingChecklist: 'Checklist párování zařízení',
  ReleaseInfo: 'Informace o běžícím release',
  ScenarioRunner: 'Spouštěč simulačních scénářů',
  SystemStatus: 'Živý stav systému',
};

/**
 * Renderers for the `<!-- wiki:data NAME -->` markers in the docs sources.
 *
 * `sites/index.md` and `sites/floor-plan.md` build their tables with Vue
 * (`<script setup>` + `v-for` over the inventory data loader), which the wiki
 * cannot execute. Each marker tells this script to swap the Vue block that
 * follows it for the same data rendered as a static markdown table — read from
 * the same YAML, so it cannot drift. VitePress ignores HTML comments, so the
 * markers are invisible in the live docs.
 */
const DATA_RENDERERS: Record<string, (site: Site) => string[]> = {
  'site-summary': (site) => [
    `- **Název:** ${site.name}`,
    `- **Instituce:** ${site.institution}`,
    `- **Adresa:** ${site.location.address}`,
    `- **Souřadnice:** ${site.location.latitude}, ${site.location.longitude}`,
    `- **Časové pásmo:** \`${site.location.timezone}\``,
    `- **Měna:** \`${site.location.currency}\``,
    `- **schema_version:** \`${site.schema_version}\``,
  ],

  'site-areas': (site) => [
    '| ID oblasti | Název | Počet rolí |',
    '| --- | --- | --- |',
    ...site.areas.map((a) => {
      const count = site.roles.filter((r) => r.area === a.id).length;
      return `| \`${a.id}\` | ${a.name} | ${count} |`;
    }),
  ],

  'site-roles': (site) => {
    const areaName = (id: string) => site.areas.find((a) => a.id === id)?.name ?? id;
    return [
      '| Role | Popis | Oblast | Profil | Capability | Další capabilities | Povinná |',
      '| --- | --- | --- | --- | --- | --- | --- |',
      ...site.roles.map((r) => {
        const profile = pages.get(`devices/${r.profile}.md`);
        const link = profile ? `[\`${r.profile}\`](${profile})` : `\`${r.profile}\``;
        const extra = r.extra_capabilities?.length ? r.extra_capabilities.join(', ') : '—';
        return `| \`${r.id}\` | ${r.display_name} | ${areaName(r.area)} | ${link} | \`${r.capability}\` | ${extra} | ${r.required ? 'ano' : 'ne'} |`;
      }),
    ];
  },

  'floor-layers': (site) => [
    '| Pořadí | Vrstva | Prvek | Profil | Rozteč | Poznámka |',
    '| --- | --- | --- | --- | --- | --- |',
    ...(site.floor_plan?.construction ?? []).map(
      (l) =>
        `| ${l.order} | **${l.name}** | ${l.element} | \`${l.profile}\` | ${l.spacing_mm ? `${l.spacing_mm} mm` : '—'} | ${l.note ?? '—'} |`,
    ),
  ],

  'floor-rooms': (site) => [
    '| Místnost | ID | Plocha | Oblasti |',
    '| --- | --- | --- | --- |',
    ...(site.floor_plan?.rooms ?? []).map(
      (r) =>
        `| ${r.name}${r.outdoor ? ' · venkovní' : ''} | \`${r.id}\` | ${r.area_m2 ? `${r.area_m2} m²` : '—'} | ${r.areas.map((a) => `\`${a}\``).join(' ') || '—'} |`,
    ),
  ],

  'floor-area-rooms': (site) => {
    const rooms = site.floor_plan?.rooms ?? [];
    return [
      '| Oblast | Název | Místnosti |',
      '| --- | --- | --- |',
      ...site.areas.map((a) => {
        const inArea = rooms.filter((r) => r.areas.includes(a.id)).map((r) => r.name);
        return `| \`${a.id}\` | ${a.name} | ${inArea.join(', ') || '—'} |`;
      }),
    ];
  },

  'floor-dimensions': (site) => {
    const fp = site.floor_plan;
    if (!fp) return ['_Půdorys není v inventory definovaný._'];
    return [
      `- **Půdorys (vnitřní):** ${fp.footprint.length_mm} × ${fp.footprint.width_mm} mm`,
      `- **Světlá výška stěn:** ${fp.footprint.wall_height_mm} mm`,
      `- **Tloušťka stěny:** ${fp.footprint.wall_thickness_mm} mm`,
      `- **Modul (rozteč sloupků/trámů):** ${fp.grid?.module_mm ?? '—'} mm`,
    ];
  },
};

/** Drop the `<script setup>` block that feeds the Vue-rendered pages. */
function stripScriptSetup(text: string): string {
  return text.replace(/^<script setup>[\s\S]*?^<\/script>\n?/gm, '');
}

/**
 * Replace each `<!-- wiki:data NAME -->` marker and the Vue block right after it
 * with statically rendered inventory data.
 */
function applyDataMarkers(text: string, site: Site, file: string): string {
  const lines = text.split('\n');
  const out: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const marker = lines[i].match(/^<!-- wiki:data ([a-z-]+) -->$/);
    if (!marker) {
      out.push(lines[i]);
      continue;
    }

    const render = DATA_RENDERERS[marker[1]];
    if (!render) {
      warn(`${file}: neznámý marker "wiki:data ${marker[1]}" — blok ponechán beze změny`);
      continue;
    }

    // Consume the Vue block: an HTML element up to its closing tag, otherwise
    // the paragraph up to the next blank line.
    let j = i + 1;
    while (j < lines.length && lines[j].trim() === '') j++;
    const opening = lines[j]?.match(/^<([a-z]+)[\s>]/);
    if (opening) {
      const close = `</${opening[1]}>`;
      while (j < lines.length && lines[j].trim() !== close) j++;
    } else {
      while (j < lines.length && lines[j].trim() !== '') j++;
      j--;
    }

    out.push(...render(site));
    i = j;
  }

  return out.join('\n');
}

function stripFrontmatter(text: string): { body: string; frontmatter: string | null } {
  if (!text.startsWith('---\n')) return { body: text, frontmatter: null };
  const end = text.indexOf('\n---\n', 3);
  if (end === -1) return { body: text, frontmatter: null };
  return { body: text.slice(end + 5), frontmatter: text.slice(4, end) };
}

/** `::: tip Title` … `:::` -> a blockquote GitHub renders natively. */
function convertContainers(text: string, file: string): string {
  const lines = text.split('\n');
  const out: string[] = [];
  let open: string | null = null;

  for (const line of lines) {
    const start = line.match(/^::: ?([a-z]+)(?: +(.*))?$/);
    if (start && !open) {
      const [, type, title] = start;
      const label = CONTAINER_LABELS[type];
      if (!label) {
        warn(`${file}: neznámý kontejner "::: ${type}" — ponechán beze změny`);
        out.push(line);
        continue;
      }
      open = type;
      out.push(`> **${label}${title ? ` — ${title}` : ''}**`, '>');
      continue;
    }
    if (line.trim() === ':::' && open) {
      open = null;
      continue;
    }
    out.push(open ? (line.trim() === '' ? '>' : `> ${line}`) : line);
  }

  if (open) warn(`${file}: neuzavřený kontejner "::: ${open}"`);
  return out.join('\n');
}

/** `<EnvironmentBindings environment="staging" />` renders straight from inventory. */
function renderEnvironmentBindings(env: string, file: string): string[] | null {
  const environment = readEnvironments().find((e) => e.environment === env);
  if (!environment) {
    warn(`${file}: prostředí "${env}" není v inventory — blok degradován na poznámku`);
    return null;
  }

  return [
    `Commissioned: **${environment.commissioned ? 'ano' : 'ne'}** · lokalita \`${environment.site}\``,
    '',
    '| Role | Driver | IEEE adresa | Friendly name | Očekávaný model |',
    '| --- | --- | --- | --- | --- |',
    ...environment.bindings.map(
      (b) =>
        `| \`${b.role}\` | \`${b.driver}\` | ${b.ieee_address ? `\`${b.ieee_address}\`` : '—'} | ${b.friendly_name ?? '—'} | ${b.expected_model ?? '—'} |`,
    ),
  ];
}

/** `<SystemStatus />` -> a note pointing at the deployed docs. */
function convertComponents(text: string, relPath: string, file: string): string {
  return text.replace(
    /^([ \t]*)<([A-Z][A-Za-z0-9]*)([^>]*)\/>[ \t]*$/gm,
    (match, indent: string, name: string, props: string) => {
      if (name === 'EnvironmentBindings') {
        const env = props.match(/environment="([^"]+)"/)?.[1];
        const rendered = env ? renderEnvironmentBindings(env, file) : null;
        if (rendered) return rendered.map((l) => `${indent}${l}`).join('\n');
      }

      const label = COMPONENT_LABELS[name];
      if (!label) {
        warn(`${file}: neznámá komponenta <${name} /> — ponechána beze změny`);
        return match;
      }
      const url = liveUrl(relPath);
      const tail = url
        ? `Otevři v dokumentaci: ${url}`
        : 'Zobrazí se jen v nasazené dokumentaci (`/docs/`).';
      return [
        `${indent}> **🔗 ${label}**`,
        `${indent}>`,
        `${indent}> Blok se načítá živě z běžící instalace, proto ho wiki nevykreslí. ${tail}`,
      ].join('\n');
    },
  );
}

/** Resolve a docs-relative link target to a source path in `pages`. */
function resolveTarget(target: string, fromRelPath: string): string | null {
  const clean = target.split(/[?#]/)[0];
  if (!clean) return null;

  const base = clean.startsWith('/')
    ? clean.slice(1)
    : join(dirname(fromRelPath), clean).replace(/\\/g, '/');
  const normalized = base.replace(/^\.\//, '');
  if (normalized === '') return pages.has('index.md') ? 'index.md' : null;

  const candidates = normalized.endsWith('.md')
    ? [normalized]
    : normalized.endsWith('/')
      ? [`${normalized}index.md`]
      : [`${normalized}.md`, `${normalized}/index.md`];

  return candidates.find((c) => pages.has(c)) ?? null;
}

function convertLinks(text: string, relPath: string, file: string): string {
  return text.replace(/\[([^\]]*)\]\(([^)\s]+)\)/g, (match, label: string, target: string) => {
    if (/^(https?:|mailto:|#)/.test(target)) return match;

    const anchor = target.includes('#') ? `#${target.split('#')[1]}` : '';
    // Data renderers emit finished wiki links — leave those alone.
    if (wikiPageNames.has(target.split('#')[0])) return match;
    const source = resolveTarget(target, relPath);
    if (source) return `[${label}](${pages.get(source)}${anchor})`;

    // Public assets are copied into the wiki repo and referenced by bare
    // filename — a `blob/` URL is an HTML page (images never render) and a raw
    // URL breaks as soon as the repo is private.
    const asset = target.replace(/^\//, '');
    if (publicAssets.has(asset)) return `[${label}](${asset})`;

    warn(`${file}: nerozpoznaný odkaz "${target}" — ponechán beze změny`);
    return match;
  });
}

function footer(relPath: string): string {
  const url = liveUrl(relPath);
  const source = `${REPO_URL}/blob/main/docs/${relPath}`;
  return [
    '',
    '---',
    '',
    `_Generováno z [\`docs/${relPath}\`](${source}). Needituj tady — změny ve wiki přepíše` +
      ` příští synchronizace._` +
      (url ? `\n\n_Plná verze s interaktivními bloky: ${url}_` : ''),
    '',
  ].join('\n');
}

function transform(relPath: string, site: Site): string {
  const raw = readFileSync(join(DOCS, relPath), 'utf8');
  const { body } = stripFrontmatter(raw);
  let text = stripScriptSetup(body);
  text = applyDataMarkers(text, site, relPath);
  text = convertContainers(text, relPath);
  text = convertComponents(text, relPath, relPath);
  text = convertLinks(text, relPath, relPath);
  return `${text.trim()}\n${footer(relPath)}`;
}

// ---------------------------------------------------------------------------
// Generated pages: Home, device profiles, sidebar
// ---------------------------------------------------------------------------

interface HeroFrontmatter {
  hero?: { name?: string; text?: string; tagline?: string };
  features?: { title: string; details: string }[];
}

/** `index.md` is a VitePress `layout: home` hero — rebuild it as prose. */
function buildHome(): string {
  const raw = readFileSync(join(DOCS, 'index.md'), 'utf8');
  const { frontmatter } = stripFrontmatter(raw);
  const data: HeroFrontmatter = frontmatter ? (parse(frontmatter) ?? {}) : {};

  const lines = [`# ${data.hero?.name ?? 'CIIRC Smart Home Showroom'}`, ''];
  if (data.hero?.text) lines.push(`**${data.hero.text}**`, '');
  if (data.hero?.tagline) lines.push(data.hero.tagline, '');

  for (const feature of data.features ?? []) {
    lines.push(`## ${feature.title}`, '', feature.details, '');
  }

  lines.push(
    '## Obsah',
    '',
    'Kompletní navigace je v postranním panelu.',
    '',
    footer('index.md').trimStart(),
  );
  return lines.join('\n');
}

function capabilityRow(cap: Capability): string {
  const range =
    cap.min !== undefined || cap.max !== undefined
      ? `${cap.min ?? '−∞'} … ${cap.max ?? '∞'}`
      : (cap.values?.join(', ') ?? '—');
  const flags = [
    cap.commandable ? 'zapisovatelné' : null,
    cap.brightness ? 'brightness' : null,
    cap.color ? 'color' : null,
  ].filter(Boolean);
  return `| \`${cap.key}\` | \`${cap.component}\` | ${cap.device_class ?? '—'} | ${cap.unit ?? '—'} | \`${cap.source_property}\` | ${cap.value_type} | ${range} | ${flags.join(', ') || '—'} |`;
}

/** The `[profile].md` dynamic route has no static source — render it from inventory. */
function buildProfilePage(profile: DeviceProfile, roleCount: number): string {
  return [
    `# ${profile.name}`,
    '',
    `Profil zařízení \`${profile.id}\` · kategorie \`${profile.category}\` · podporované modely:`,
    `\`${profile.expected_models.join(', ')}\` · počet rolí využívajících profil: \`${roleCount}\`.`,
    '',
    'Tato stránka je generovaná z jediného zdroje pravdy — souboru',
    `[\`inventory/device-profiles/${profile.id}.yaml\`](${REPO_URL}/blob/main/inventory/device-profiles/${profile.id}.yaml).`,
    '',
    '## Capabilities',
    '',
    '| Klíč | Komponenta | Device class | Jednotka | Zdroj hodnoty | Typ | Rozsah / hodnoty | Příznaky |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
    ...profile.capabilities.map(capabilityRow),
    '',
    '## Související',
    '',
    `- [Přehled profilů zařízení](${pages.get('devices/index.md')})`,
    `- [Lokalita a role](${pages.get('sites/index.md')}) — které role tento profil používají`,
    `- [Commissioning](${pages.get('commissioning/index.md')}) — párování fyzického zařízení`,
    '',
    '---',
    '',
    '_Generováno z `inventory/device-profiles/`. Needituj tady — změny ve wiki přepíše' +
      ' příští synchronizace._',
    '',
  ].join('\n');
}

interface SidebarItem {
  text?: string;
  link?: string;
  items?: SidebarItem[];
  collapsed?: boolean;
}

/** Rebuild the VitePress sidebar as `_Sidebar.md`, restoring the Czech titles. */
function buildSidebar(): string {
  const sidebar = vitepressConfig.themeConfig?.sidebar as SidebarItem[] | undefined;
  if (!Array.isArray(sidebar)) {
    warn('config.ts: sidebar není pole — _Sidebar.md bude prázdný');
    return '### Navigace\n';
  }

  const lines = ['### Navigace', ''];
  for (const group of sidebar) {
    lines.push(`**${group.text ?? ''}**`, '');
    for (const item of group.items ?? []) {
      const source = item.link ? resolveTarget(item.link, 'index.md') : null;
      if (item.link && !source) {
        warn(`config.ts: odkaz "${item.link}" v sidebaru nemá cílovou stránku`);
        continue;
      }
      lines.push(`- [${item.text ?? ''}](${source ? pages.get(source) : 'Home'})`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

const profiles = readProfiles();
const site = readSite();

// Register generated profile pages before any link rewriting happens.
for (const profile of profiles) {
  pages.set(`devices/${profile.id}.md`, `Devices-${titleCase(profile.id)}`);
}
for (const name of pages.values()) wikiPageNames.add(name);

// `--out` usually points at a wiki clone, so only the generated pages get
// cleared — never the directory itself, which would take `.git` with it.
mkdirSync(OUT, { recursive: true });
for (const entry of readdirSync(OUT)) {
  if (entry.endsWith('.md') && statSync(join(OUT, entry)).isFile()) rmSync(join(OUT, entry));
}

const written: string[] = [];
const write = (name: string, content: string) => {
  writeFileSync(join(OUT, `${name}.md`), content);
  written.push(name);
};

for (const relPath of sources) {
  if (relPath === 'index.md') continue;
  write(pages.get(relPath)!, transform(relPath, site));
}

write('Home', buildHome());

for (const profile of profiles) {
  const roleCount = site.roles.filter((r) => r.profile === profile.id).length;
  write(pages.get(`devices/${profile.id}.md`)!, buildProfilePage(profile, roleCount));
}

write('_Sidebar', buildSidebar());

for (const asset of publicAssets) {
  copyFileSync(join(PUBLIC, asset), join(OUT, asset));
}

console.log(`Wiki mirror: ${written.length} stránek + ${publicAssets.size} assetů -> ${OUT}`);
console.log(`  ${sources.length - 1} zdrojových + ${profiles.length} profilů + Home + _Sidebar`);
if (!DOCS_BASE_URL) {
  console.log('  DOCS_BASE_URL není nastavená — odkazy na živé bloky vynechány.');
}
if (warnings.length) {
  console.log(`\n${warnings.length} varování:`);
  for (const w of warnings) console.log(`  ${w}`);
}
