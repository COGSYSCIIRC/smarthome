import { z } from 'zod';

/**
 * A logical device role — the stable unit of identity in the platform. A role's
 * physical source may change per environment, but its identity (and therefore
 * its Home Assistant entities) stays constant.
 */
export const RoleSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9_]+$/, 'role id must be snake_case'),
    display_name: z.string().min(1),
    area: z.string().regex(/^[a-z0-9_]+$/),
    profile: z.string().regex(/^[a-z0-9-]+$/),
    /** Primary capability of the profile that this role exposes. */
    capability: z.string().regex(/^[a-z0-9_]+$/),
    /** Additional capabilities from the same profile (e.g. battery, link). */
    extra_capabilities: z.array(z.string().regex(/^[a-z0-9_]+$/)).default([]),
    /**
     * Stable entity slug used to build Home Assistant entity ids. Defaults to
     * the role id when omitted. Example: role `living_main_light` may set
     * `living_main` so the entity is `light.ciirc_living_main`.
     */
    entity_slug: z
      .string()
      .regex(/^[a-z0-9_]+$/)
      .optional(),
    required: z.boolean().default(true),
  })
  .strict();
export type Role = z.infer<typeof RoleSchema>;

export const AreaSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9_]+$/),
    name: z.string().min(1),
  })
  .strict();
export type Area = z.infer<typeof AreaSchema>;

/**
 * Floor plan — the physical timber-frame build that hosts the logical areas.
 *
 * The showroom is a stick-built (KVH) timber structure erected inside the CIIRC
 * laboratory. The plan is optional and purely descriptive: it carries the room
 * geometry and the construction stack so the documentation and the 3D viewer can
 * render the same source of truth. It never changes entity identity — logical
 * `areas`/`roles` remain the stable contract; rooms merely reference them.
 *
 * Coordinates are plan-view millimetres in a right-handed grid: `x` runs along the
 * building length, `y` across its width, origin at the front-left interior corner.
 * All room/obstacle polygons are expected to be axis-aligned rectilinear rings.
 */
const Point2DSchema = z.tuple([z.number(), z.number()]);

/**
 * One layer of the timber build sequence (one construction sketch = one layer).
 * `order` is the erection order, 1 = first element placed on the floor slab.
 */
export const ConstructionLayerSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9_]+$/),
    order: z.number().int().positive(),
    /** Human name of the build step, e.g. "Podkladní profily". */
    name: z.string().min(1),
    /** Structural element, e.g. "Sole plate", "Sloupky". */
    element: z.string().min(1),
    /** Timber profile / material, e.g. "KVH 40×80", "BIODESKA 19 mm". */
    profile: z.string().min(1),
    /** Typical axis spacing in mm for repeated members (studs, joists). */
    spacing_mm: z.number().int().positive().optional(),
    /** Source construction sketch this layer was taken from. */
    sketch: z.string().optional(),
    note: z.string().optional(),
  })
  .strict();
export type ConstructionLayer = z.infer<typeof ConstructionLayerSchema>;

/** A physical room; `areas` maps it to the logical device areas it hosts. */
export const FloorRoomSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9_]+$/),
    name: z.string().min(1),
    /** Logical `areas` hosted in this room (each must exist in `site.areas`). */
    areas: z.array(z.string().regex(/^[a-z0-9_]+$/)).default([]),
    /** Rectilinear ring of plan-view [x, y] points (mm). */
    polygon: z.array(Point2DSchema).min(3),
    /** Clear height in mm; defaults to the footprint wall height. */
    height_mm: z.number().int().positive().optional(),
    /** Floor area from the drawing (m²). Authoritative label; polygon is geometry. */
    area_m2: z.number().positive().optional(),
    /** Outdoor space (e.g. terrace) — rendered as decking, hosts no walls of its own. */
    outdoor: z.boolean().default(false),
  })
  .strict();
export type FloorRoom = z.infer<typeof FloorRoomSchema>;

/** A non-buildable volume inside the footprint (e.g. the lab structural column). */
export const FloorObstacleSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9_]+$/),
    name: z.string().min(1),
    kind: z.enum(['column', 'shaft', 'fixture']).default('column'),
    polygon: z.array(Point2DSchema).min(3),
    height_mm: z.number().int().positive().optional(),
  })
  .strict();
export type FloorObstacle = z.infer<typeof FloorObstacleSchema>;

/** A door / window / pass-through cut into a wall, as a plan-view segment. */
export const FloorOpeningSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9_]+$/),
    kind: z.enum(['door', 'window', 'pass']),
    /** Segment endpoints on the wall line, plan-view [x, y] mm. */
    from: Point2DSchema,
    to: Point2DSchema,
    /** Sill height (bottom of opening) in mm. Doors default to 0. */
    sill_mm: z.number().int().nonnegative().default(0),
    /** Opening height in mm. */
    height_mm: z.number().int().positive(),
    note: z.string().optional(),
  })
  .strict();
export type FloorOpening = z.infer<typeof FloorOpeningSchema>;

export const FloorPlanSchema = z
  .object({
    units: z.literal('mm').default('mm'),
    footprint: z
      .object({
        length_mm: z.number().int().positive(),
        width_mm: z.number().int().positive(),
        wall_height_mm: z.number().int().positive(),
        wall_thickness_mm: z.number().int().positive(),
      })
      .strict(),
    /** Stud/joist module used to lay out repeated members. */
    grid: z.object({ module_mm: z.number().int().positive() }).strict().optional(),
    construction: z.array(ConstructionLayerSchema).min(1),
    rooms: z.array(FloorRoomSchema).min(1),
    obstacles: z.array(FloorObstacleSchema).default([]),
    openings: z.array(FloorOpeningSchema).default([]),
  })
  .strict();
export type FloorPlan = z.infer<typeof FloorPlanSchema>;

/**
 * Site inventory — the single source of truth for the physical/logical layout
 * of one showroom installation.
 */
export const SiteInventorySchema = z
  .object({
    schema_version: z.literal(1),
    id: z.string().regex(/^[a-z0-9-]+$/, 'site id must be kebab-case'),
    name: z.string().min(1),
    institution: z.string().min(1),
    location: z
      .object({
        address: z.string().min(1),
        latitude: z.number(),
        longitude: z.number(),
        timezone: z.string().min(1),
        currency: z.string().min(1),
      })
      .strict(),
    areas: z.array(AreaSchema).min(1),
    roles: z.array(RoleSchema).min(1),
    /** Optional physical floor plan of the timber-frame build (see FloorPlanSchema). */
    floor_plan: FloorPlanSchema.optional(),
  })
  .strict()
  .superRefine((site, ctx) => {
    const areaIds = new Set(site.areas.map((a) => a.id));
    const seen = new Set<string>();
    site.roles.forEach((role, index) => {
      if (seen.has(role.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `duplicate role id "${role.id}"`,
          path: ['roles', index, 'id'],
        });
      }
      seen.add(role.id);
      if (!areaIds.has(role.area)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `role "${role.id}" references unknown area "${role.area}"`,
          path: ['roles', index, 'area'],
        });
      }
    });

    if (site.floor_plan) {
      const roomIds = new Set<string>();
      site.floor_plan.rooms.forEach((room, index) => {
        if (roomIds.has(room.id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `duplicate room id "${room.id}"`,
            path: ['floor_plan', 'rooms', index, 'id'],
          });
        }
        roomIds.add(room.id);
        room.areas.forEach((areaId, areaIndex) => {
          if (!areaIds.has(areaId)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `room "${room.id}" references unknown area "${areaId}"`,
              path: ['floor_plan', 'rooms', index, 'areas', areaIndex],
            });
          }
        });
      });

      const orders = new Set<number>();
      site.floor_plan.construction.forEach((layer, index) => {
        if (orders.has(layer.order)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `duplicate construction order ${layer.order}`,
            path: ['floor_plan', 'construction', index, 'order'],
          });
        }
        orders.add(layer.order);
      });
    }
  });
export type SiteInventory = z.infer<typeof SiteInventorySchema>;

/** Resolve the entity slug for a role (explicit override or the role id). */
export function roleEntitySlug(role: Pick<Role, 'id' | 'entity_slug'>): string {
  return role.entity_slug ?? role.id;
}
