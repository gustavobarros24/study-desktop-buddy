import {
  DEFAULT_PLACEMENT,
  DEFAULT_PREFERENCES,
  EMBLEM_LIMITS,
  EMBLEM_MAX_BYTES,
  PLAN_LIMITS,
} from '@shared/settings';
import { z } from 'zod';
import { EMBLEM_FILE_PATTERN } from './emblemFiles';
import { isPng } from './png';

interface Range {
  readonly min: number;
  readonly max: number;
}

const MAX_NAME_LENGTH = 255;
const MAX_RATIO = 1024;

const within = ({ min, max }: Range) => z.number().min(min).max(max);
const wholeWithin = (range: Range) => within(range).int();

export const planSchema = z.strictObject({
  studyMinutes: wholeWithin(PLAN_LIMITS.studyMinutes),
  breakMinutes: wholeWithin(PLAN_LIMITS.breakMinutes),
  rounds: wholeWithin(PLAN_LIMITS.rounds),
});

export const placementSchema = z.strictObject({
  x: within(EMBLEM_LIMITS.x),
  y: within(EMBLEM_LIMITS.y),
  size: within(EMBLEM_LIMITS.size),
  rotation: within(EMBLEM_LIMITS.rotation),
  opacity: within(EMBLEM_LIMITS.opacity),
});

const nameSchema = z.string().min(1).max(MAX_NAME_LENGTH);
const ratioSchema = within({ min: 1 / MAX_RATIO, max: MAX_RATIO });

export const emblemUploadSchema = z.strictObject({
  name: nameSchema,
  ratio: ratioSchema,
  png: z
    .instanceof(Uint8Array)
    .refine((data) => data.byteLength <= EMBLEM_MAX_BYTES, 'The image is too large')
    .refine(isPng, 'The image is not a valid PNG'),
});

const preferenceFields = {
  language: z.enum(['pt-PT', 'en-US']),
  theme: z.enum(['light', 'dark']),
  slimeColor: z.string().regex(/^#[0-9a-f]{6}$/i),
  plan: planSchema,
};

export const preferencesPatchSchema = z.strictObject({
  language: preferenceFields.language.exactOptional(),
  theme: preferenceFields.theme.exactOptional(),
  slimeColor: preferenceFields.slimeColor.exactOptional(),
  plan: preferenceFields.plan.exactOptional(),
});

const storedEmblemSchema = z.object({
  file: z.string().regex(EMBLEM_FILE_PATTERN),
  name: nameSchema,
  ratio: ratioSchema,
  placement: placementSchema.catch(DEFAULT_PLACEMENT),
});

export const storedSettingsSchema = z.object({
  language: preferenceFields.language.catch(DEFAULT_PREFERENCES.language),
  theme: preferenceFields.theme.catch(DEFAULT_PREFERENCES.theme),
  slimeColor: preferenceFields.slimeColor.catch(DEFAULT_PREFERENCES.slimeColor),
  plan: preferenceFields.plan.catch(DEFAULT_PREFERENCES.plan),
  emblem: storedEmblemSchema.nullable().catch(null),
});

export type StoredEmblem = z.infer<typeof storedEmblemSchema>;
export type StoredSettings = z.infer<typeof storedSettingsSchema>;
