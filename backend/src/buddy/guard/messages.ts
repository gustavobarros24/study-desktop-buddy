import { z } from 'zod';

const sightingSchema = z.object({
  type: z.literal('sighting'),
  id: z.number().int(),
  service: z.string(),
  kind: z.enum(['tab', 'app']),
  closable: z.boolean(),
  target: z.object({
    x: z.number(),
    y: z.number(),
    width: z.number().nonnegative(),
    height: z.number().nonnegative(),
  }),
});

export const helperMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('ready') }),
  sightingSchema,
  z.object({ type: z.literal('gone'), id: z.number().int(), closed: z.boolean() }),
]);

export type Sighting = z.infer<typeof sightingSchema>;
