import { z } from 'zod';
import type { AdminReport, AdminHistory } from '@aex/types';
import { contentIdSchema, learningModuleSchema, exerciseOptionSchema } from './content';

const count = z.number().int().nonnegative();
const metrics = z.object({ responses: count, correct: count, incorrect: count, accuracy: z.number().min(0).max(100).nullable() }).strict();
const exercise = z.object({ id: contentIdSchema, moduleId: contentIdSchema, title: z.string(), scenario: z.string(), question: z.string(),
  sortOrder: count, options: z.array(exerciseOptionSchema), available: z.boolean() }).strict();
export const adminReportSchema = z.object({
  source: z.literal('server'), organizationId: contentIdSchema,
  participants: z.array(metrics.extend({ id: contentIdSchema, name: z.string(), group: z.string().nullable(),
    summary: z.object({ total: count, completed: count, isComplete: z.boolean() }).strict(), status: z.enum(['completed', 'started', 'pending']) }).strict()),
  exercises: z.array(z.object({ exercise, metrics, participants: count }).strict()),
  modules: z.array(z.object({ module: learningModuleSchema, metrics, participants: count, completedActivities: count }).strict()),
  metrics: metrics.extend({ participants: count, active: count, completed: count, simulations: count, completedActivities: count }).strict(),
}).strict() satisfies z.ZodType<AdminReport>;

export const adminHistorySchema = z.object({
  source: z.literal('server'), organizationId: contentIdSchema, total: count, page: z.number().int().positive(), pageSize: z.literal(50),
  entries: z.array(z.object({ id: contentIdSchema, participantId: contentIdSchema, participantName: z.string(), exerciseId: contentIdSchema,
    exerciseTitle: z.string(), moduleId: contentIdSchema, correct: z.boolean(), selectedLabel: z.string(), submittedAt: z.iso.datetime({ offset: true }) }).strict()),
}).strict() satisfies z.ZodType<AdminHistory>;

export const adminHistoryQuerySchema = z.object({
  participantId: contentIdSchema.optional(), exerciseId: contentIdSchema.optional(),
  page: z.string().regex(/^[1-9]\d{0,5}$/).transform(Number).optional(),
}).strict();

/** Internal SQL snapshot, consumed only by NestJS. No answer keys or full results. */
export const adminSnapshotSchema = z.object({
  participants: z.array(z.object({ id: contentIdSchema, name: z.string(), group: z.null() }).strict()),
  exercises: z.array(exercise), modules: z.array(learningModuleSchema),
  groups: z.array(z.object({ participantId: contentIdSchema, exerciseId: contentIdSchema, responses: count, correct: count }).strict()),
}).strict();
export type AdminSnapshot = z.infer<typeof adminSnapshotSchema>;
