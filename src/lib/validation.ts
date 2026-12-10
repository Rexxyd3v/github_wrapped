import { z } from 'zod';

export const usernameSchema = z
  .string()
  .trim()
  .min(1, 'Enter a GitHub username.')
  .max(39)
  .regex(/^[a-z\d](?:[a-z\d-]*[a-z\d])?$/i, 'Use a valid GitHub username, without @ or a URL.')
  .refine((s) => !s.includes('--'), 'GitHub usernames cannot contain consecutive hyphens.');
export const generationSchema = z.object({
  username: usernameSchema,
  year: z.number().int().min(2008).max(new Date().getUTCFullYear()),
  authorized: z.boolean().default(false),
  regenerate: z.boolean().default(false),
});
export const saveSchema = z.object({
  receipt: z.string().max(300_000),
  regenerate: z.boolean().default(false),
});
export const visibilitySchema = z.object({
  visibility: z.enum(['private', 'public']),
  listed: z.boolean().default(false),
});
export const uuidSchema = z.uuid();
export const lastCompleteYear = () => new Date().getUTCFullYear() - 1;
export function formatMetric(value: number | null) {
  return value === null ? 'Unavailable' : new Intl.NumberFormat('en-US').format(value);
}
export function derivePersonality(activeDays: number | null, commits: number | null) {
  if (activeDays === null || commits === null || commits === 0) return null;
  if (activeDays >= 180)
    return {
      title: 'The steady shipper.',
      reason: `You contributed on ${activeDays} days. A playful label based on available activity, not a skill assessment.`,
    };
  if (activeDays >= 60)
    return {
      title: 'The momentum maker.',
      reason: `You built across ${activeDays} active days. A playful reflection on your contribution pattern.`,
    };
  return {
    title: 'The spark starter.',
    reason: `Your ${activeDays} active days brought ideas to life. A playful label, not a measure of your ability.`,
  };
}
