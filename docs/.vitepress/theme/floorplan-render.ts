/**
 * Dependency-free isometric renderer for the timber-frame floor plan.
 *
 * The model is a set of axis-aligned boxes (walls, studs, plates, joists, the lab
 * column) plus flat room-floor polygons, all in plan-view millimetres (z up). It is
 * projected with a yaw/pitch orthographic camera, back-face culled and painter-sorted,
 * then drawn to a 2D canvas with simple directional shading.
 *
 * The `phase` option reveals the construction cumulatively — one phase per build
 * sketch (0 = bare laboratory, 6 = ceiling joists) — mirroring the source drawings.
 *
 * This module has no imports so it can be copied verbatim into a self-contained
 * artifact; the VitePress component and the artifact share the same maths.
 */

export type RGB = [number, number, number];
export type P3 = [number, number, number];

export interface RenderPlan {
  footprint: {
    length_mm: number;
    width_mm: number;
    wall_height_mm: number;
    wall_thickness_mm: number;
  };
  grid?: { module_mm: number };
  rooms: {
    id: string;
    name: string;
    areas: string[];
    polygon: [number, number][];
    height_mm?: number;
    area_m2?: number;
    outdoor?: boolean;
  }[];
  obstacles?: { id: string; name: string; polygon: [number, number][]; height_mm?: number }[];
  openings?: {
    id: string;
    kind: 'door' | 'window' | 'pass';
    from: [number, number];
    to: [number, number];
    sill_mm?: number;
    height_mm: number;
  }[];
}

export interface RenderOpts {
  yaw: number; // radians, orbit around vertical axis
  pitch: number; // radians, camera tilt (0 = side on, ~1.4 = top down)
  phase: number; // 0..6 cumulative construction phase
  labels?: boolean;
  dark?: boolean;
}

interface Face {
  pts: P3[];
  normal: P3;
  color: RGB;
  flat?: boolean; // floor polygon — never culled, no directional shading edges
}

// Wood / material palette (r,g,b).
const COL = {
  slab: [200, 158, 96] as RGB,
  floorTint: [216, 190, 120] as RGB,
  plate: [206, 170, 104] as RGB,
  stud: [214, 182, 120] as RGB,
  rail: [188, 150, 92] as RGB,
  panel: [231, 216, 182] as RGB,
  ring: [198, 160, 96] as RGB,
  joist: [176, 132, 78] as RGB,
  column: [206, 206, 210] as RGB,
  deck: [168, 158, 140] as RGB,
};

const AREA_TINT: Record<string, RGB> = {
  entrance: [214, 224, 208],
  living: [222, 214, 188],
  demo: [214, 210, 226],
  media: [210, 222, 224],
  energy: [230, 214, 196],
};

function tintForRoom(areas: string[]): RGB {
  const t = areas.map((a) => AREA_TINT[a]).find(Boolean);
  return t ?? (COL.floorTint as RGB);
}

function box(
  faces: Face[],
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  color: RGB,
) {
  const c = color;
  // 6 faces with outward normals
  faces.push({
    pts: [
      [x0, y0, z1],
      [x1, y0, z1],
      [x1, y1, z1],
      [x0, y1, z1],
    ],
    normal: [0, 0, 1],
    color: c,
  }); // top
  faces.push({
    pts: [
      [x0, y0, z0],
      [x0, y1, z0],
      [x1, y1, z0],
      [x1, y0, z0],
    ],
    normal: [0, 0, -1],
    color: c,
  }); // bottom
  faces.push({
    pts: [
      [x0, y0, z0],
      [x1, y0, z0],
      [x1, y0, z1],
      [x0, y0, z1],
    ],
    normal: [0, -1, 0],
    color: c,
  }); // -y
  faces.push({
    pts: [
      [x1, y1, z0],
      [x0, y1, z0],
      [x0, y1, z1],
      [x1, y1, z1],
    ],
    normal: [0, 1, 0],
    color: c,
  }); // +y
  faces.push({
    pts: [
      [x0, y1, z0],
      [x0, y0, z0],
      [x0, y0, z1],
      [x0, y1, z1],
    ],
    normal: [-1, 0, 0],
    color: c,
  }); // -x
  faces.push({
    pts: [
      [x1, y0, z0],
      [x1, y1, z0],
      [x1, y1, z1],
      [x1, y0, z1],
    ],
    normal: [1, 0, 0],
    color: c,
  }); // +x
}

interface Seg {
  a: [number, number];
  b: [number, number];
  horiz: boolean;
  fixed: number; // constant coordinate (y for horiz, x for vert)
  lo: number;
  hi: number;
}

function uniqueWallSegments(plan: RenderPlan): Seg[] {
  const seen = new Set<string>();
  const segs: Seg[] = [];
  for (const room of plan.rooms) {
    if (room.outdoor) continue; // terraces are open — no walls of their own
    const p = room.polygon;
    for (let i = 0; i < p.length; i++) {
      const a = p[i];
      const b = p[(i + 1) % p.length];
      const key =
        a[0] <= b[0] && a[1] <= b[1]
          ? `${a[0]},${a[1]},${b[0]},${b[1]}`
          : `${b[0]},${b[1]},${a[0]},${a[1]}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const horiz = a[1] === b[1];
      segs.push({
        a,
        b,
        horiz,
        fixed: horiz ? a[1] : a[0],
        lo: horiz ? Math.min(a[0], b[0]) : Math.min(a[1], b[1]),
        hi: horiz ? Math.max(a[0], b[0]) : Math.max(a[1], b[1]),
      });
    }
  }
  return segs;
}

// Openings that lie on a given wall segment, as [lo,hi] intervals along it.
function openingsOn(plan: RenderPlan, seg: Seg) {
  const out: { lo: number; hi: number; kind: string; sill: number; height: number }[] = [];
  for (const o of plan.openings ?? []) {
    const oh = o.from[1] === o.to[1];
    if (oh !== seg.horiz) continue;
    const ofixed = oh ? o.from[1] : o.from[0];
    if (ofixed !== seg.fixed) continue;
    const olo = oh ? Math.min(o.from[0], o.to[0]) : Math.min(o.from[1], o.to[1]);
    const ohi = oh ? Math.max(o.from[0], o.to[0]) : Math.max(o.from[1], o.to[1]);
    if (ohi <= seg.lo || olo >= seg.hi) continue;
    out.push({
      lo: Math.max(olo, seg.lo),
      hi: Math.min(ohi, seg.hi),
      kind: o.kind,
      sill: o.sill_mm ?? 0,
      height: o.height_mm,
    });
  }
  return out.sort((a, b) => a.lo - b.lo);
}

// Emit an axis-aligned wall box between [lo,hi] along the segment at z0..z1.
function wallBox(
  faces: Face[],
  seg: Seg,
  lo: number,
  hi: number,
  z0: number,
  z1: number,
  t: number,
  color: RGB,
) {
  if (hi - lo <= 1) return;
  if (seg.horiz) box(faces, lo, hi, seg.fixed - t / 2, seg.fixed + t / 2, z0, z1, color);
  else box(faces, seg.fixed - t / 2, seg.fixed + t / 2, lo, hi, z0, z1, color);
}

function studBox(
  faces: Face[],
  seg: Seg,
  at: number,
  z0: number,
  z1: number,
  w: number,
  d: number,
  color: RGB,
) {
  if (seg.horiz)
    box(faces, at - w / 2, at + w / 2, seg.fixed - d / 2, seg.fixed + d / 2, z0, z1, color);
  else box(faces, seg.fixed - d / 2, seg.fixed + d / 2, at - w / 2, at + w / 2, z0, z1, color);
}

function buildFaces(plan: RenderPlan, phase: number): Face[] {
  const faces: Face[] = [];
  const fp = plan.footprint;
  const H = fp.wall_height_mm;
  const T = fp.wall_thickness_mm;
  const mod = plan.grid?.module_mm ?? 625;
  const segs = uniqueWallSegments(plan);

  // Room floors (flat, z=0), always present.
  for (const room of plan.rooms) {
    faces.push({
      pts: room.polygon.map(([x, y]) => [x, y, 0] as P3),
      normal: [0, 0, 1],
      color: room.outdoor ? COL.deck : tintForRoom(room.areas),
      flat: true,
    });
  }

  // Lab column and other obstacles — part of the bare laboratory (phase >= 0).
  for (const ob of plan.obstacles ?? []) {
    const xs = ob.polygon.map((p) => p[0]);
    const ys = ob.polygon.map((p) => p[1]);
    box(
      faces,
      Math.min(...xs),
      Math.max(...xs),
      Math.min(...ys),
      Math.max(...ys),
      0,
      ob.height_mm ?? H,
      COL.column,
    );
  }

  for (const seg of segs) {
    // Phase 1 — sole plates (KVH 40×80) along every wall line.
    if (phase >= 1) wallBox(faces, seg, seg.lo, seg.hi, 0, 80, 80, COL.plate);

    // Phase 2 — studs (KVH 40×60) at module spacing.
    if (phase >= 2 && phase < 4) {
      for (let at = seg.lo + 30; at <= seg.hi - 30; at += mod)
        studBox(faces, seg, at, 80, H, 40, 60, COL.stud);
      studBox(faces, seg, seg.hi - 30, 80, H, 40, 60, COL.stud);
    }

    // Phase 3 — horizontal noggin rails (fošny) with a cabling gap.
    if (phase >= 3 && phase < 4) {
      wallBox(faces, seg, seg.lo, seg.hi, 700, 850, 30, COL.rail);
      wallBox(faces, seg, seg.lo, seg.hi, 1550, 1700, 30, COL.rail);
    }

    // Phase 4 — biodeska cladding: solid panels with openings cut out.
    if (phase >= 4) {
      const ops = openingsOn(plan, seg);
      let cursor = seg.lo;
      for (const op of ops) {
        wallBox(faces, seg, cursor, op.lo, 0, H, T, COL.panel); // solid before opening
        if (op.sill > 0) wallBox(faces, seg, op.lo, op.hi, 0, op.sill, T, COL.panel); // window sill
        if (op.height < H) wallBox(faces, seg, op.lo, op.hi, op.sill + op.height, H, T, COL.panel); // lintel
        cursor = op.hi;
      }
      wallBox(faces, seg, cursor, seg.hi, 0, H, T, COL.panel);
    }

    // Phase 5 — top ring beam (věnec, KVH 40×80).
    if (phase >= 5) wallBox(faces, seg, seg.lo, seg.hi, H - 80, H, 80, COL.ring);
  }

  // Phase 6 — ceiling joists (KVH 40×160) spanning the width at module spacing.
  if (phase >= 6) {
    for (let x = mod; x < fp.length_mm; x += mod) {
      box(faces, x - 20, x + 20, 0, fp.width_mm, H, H + 160, COL.joist);
    }
  }

  return faces;
}

function shade(color: RGB, normal: P3, dark: boolean, flat: boolean): string {
  const light: P3 = [0.35, -0.35, 0.87];
  const d = flat
    ? 0.9
    : Math.max(0, normal[0] * light[0] + normal[1] * light[1] + normal[2] * light[2]);
  const amb = 0.55;
  const k = Math.min(1, amb + 0.55 * d);
  const bg = dark ? 0.82 : 1;
  return `rgb(${Math.round(color[0] * k * bg)},${Math.round(color[1] * k * bg)},${Math.round(color[2] * k * bg)})`;
}

export function drawFloorPlan(canvas: HTMLCanvasElement, plan: RenderPlan, opts: RenderOpts): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  const W = canvas.clientWidth || 720;
  const Hc = canvas.clientHeight || 460;
  if (canvas.width !== W * dpr || canvas.height !== Hc * dpr) {
    canvas.width = W * dpr;
    canvas.height = Hc * dpr;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, Hc);

  const { yaw, pitch } = opts;
  const cx = plan.footprint.length_mm / 2;
  const cy = plan.footprint.width_mm / 2;
  // Azimuth (yaw) about the vertical axis, elevation (pitch) above the ground.
  // North (+y) maps up-and-back, so the plan keeps the drawing's orientation
  // (axis 1 left, row A front/bottom, row J back/top) — viewed from the south-above.
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const sinP = Math.sin(pitch);
  const cosP = Math.cos(pitch);
  // "Toward viewer" gradient of screen depth in world space — used for culling + sort.
  const toV: P3 = [-sinY * cosP, -cosY * cosP, sinP];

  const proj = (p: P3): [number, number] => {
    const x = p[0] - cx;
    const y = p[1] - cy;
    const x1 = x * cosY - y * sinY;
    const y1 = x * sinY + y * cosY;
    return [x1, y1 * sinP + p[2] * cosP];
  };
  const depth = (p: P3) => (p[0] - cx) * toV[0] + (p[1] - cy) * toV[1] + p[2] * toV[2];

  const faces = buildFaces(plan, opts.phase);

  // Visibility + screen projection + fit.
  type Draw = { poly: [number, number][]; z: number; color: RGB; normal: P3; flat: boolean };
  const draws: Draw[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const f of faces) {
    if (!f.flat) {
      const dot = f.normal[0] * toV[0] + f.normal[1] * toV[1] + f.normal[2] * toV[2];
      if (dot <= 0.0001) continue; // back-face cull
    }
    const poly = f.pts.map(proj);
    let zsum = 0;
    for (let i = 0; i < f.pts.length; i++) {
      zsum += depth(f.pts[i]);
      const s = poly[i];
      if (s[0] < minX) minX = s[0];
      if (s[0] > maxX) maxX = s[0];
      if (s[1] < minY) minY = s[1];
      if (s[1] > maxY) maxY = s[1];
    }
    draws.push({ poly, z: zsum / f.pts.length, color: f.color, normal: f.normal, flat: !!f.flat });
  }

  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const scale = Math.min((W * 0.86) / spanX, (Hc * 0.86) / spanY);
  const ox = W / 2 - ((minX + maxX) / 2) * scale;
  const oy = Hc / 2 + ((minY + maxY) / 2) * scale;

  draws.sort((a, b) => a.z - b.z); // far first

  ctx.lineJoin = 'round';
  ctx.lineWidth = 0.6;
  for (const d of draws) {
    ctx.beginPath();
    for (let i = 0; i < d.poly.length; i++) {
      const px = ox + d.poly[i][0] * scale;
      const py = oy - d.poly[i][1] * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = shade(d.color, d.normal, !!opts.dark, d.flat);
    ctx.fill();
    ctx.strokeStyle = opts.dark ? 'rgba(0,0,0,0.35)' : 'rgba(60,45,25,0.28)';
    ctx.stroke();
  }

  // Room labels at polygon centroids on the floor.
  if (opts.labels !== false) {
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const room of plan.rooms) {
      let ax = 0;
      let ay = 0;
      for (const [x, y] of room.polygon) {
        ax += x;
        ay += y;
      }
      ax /= room.polygon.length;
      ay /= room.polygon.length;
      const [sx, sy] = proj([ax, ay, 0]);
      const px = ox + sx * scale;
      const py = oy - sy * scale;
      ctx.fillStyle = opts.dark ? 'rgba(255,255,255,0.92)' : 'rgba(35,25,10,0.9)';
      ctx.strokeStyle = opts.dark ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 3;
      ctx.strokeText(room.name, px, py);
      ctx.fillText(room.name, px, py);
    }
  }
}
