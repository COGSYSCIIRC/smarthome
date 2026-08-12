import { z } from 'zod';

/** A single scenario step: either set device values or wait for a duration. */
export const ScenarioSetStepSchema = z
  .object({
    set: z
      .object({
        role: z.string().regex(/^[a-z0-9_]+$/),
        values: z.record(z.union([z.string(), z.number(), z.boolean()])),
      })
      .strict(),
  })
  .strict();

export const ScenarioWaitStepSchema = z
  .object({
    // Duration string ("500ms", "3s", "1min"). Parsed with parseDuration.
    wait: z.union([z.string(), z.number()]),
  })
  .strict();

/** Toggle a simulated device's availability (online/offline). */
export const ScenarioAvailabilityStepSchema = z
  .object({
    availability: z
      .object({
        role: z.string().regex(/^[a-z0-9_]+$/),
        online: z.boolean(),
      })
      .strict(),
  })
  .strict();

export const ScenarioStepSchema = z.union([
  ScenarioSetStepSchema,
  ScenarioWaitStepSchema,
  ScenarioAvailabilityStepSchema,
]);
export type ScenarioStep = z.infer<typeof ScenarioStepSchema>;

export const ScenarioSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/, 'scenario id must be kebab-case'),
    name: z.string().min(1),
    description: z.string().optional(),
    steps: z.array(ScenarioStepSchema).min(1),
  })
  .strict();
export type Scenario = z.infer<typeof ScenarioSchema>;

export function isSetStep(step: ScenarioStep): step is z.infer<typeof ScenarioSetStepSchema> {
  return 'set' in step;
}
export function isWaitStep(step: ScenarioStep): step is z.infer<typeof ScenarioWaitStepSchema> {
  return 'wait' in step;
}
export function isAvailabilityStep(
  step: ScenarioStep,
): step is z.infer<typeof ScenarioAvailabilityStepSchema> {
  return 'availability' in step;
}
