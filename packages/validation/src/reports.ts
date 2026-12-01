import { z } from 'zod';
import type { AdminReport } from '@aex/types';
import { contentIdSchema, exerciseOptionSchema } from './content';

const count = z.number().int().nonnegative();
const metrics = {
  responses: count,
  correct: count,
  incorrect: count,
  accuracy: z.number().min(0).max(100).nullable(),
};

const participantSummarySchema = z
  .object({
    total: count,
    completed: count,
    correct: count,
    reviewed: count,
    points: count,
    isComplete: z.boolean(),
    exerciseStats: z.array(
      z
        .object({ exerciseId: contentIdSchema, attempts: count, correct: count, incorrect: count })
        .strict(),
    ),
  })
  .strict();

const adminReportExerciseSchema = z
  .object({
    id: contentIdSchema,
    moduleId: contentIdSchema,
    title: z.string(),
    category: z.enum(['phishing', 'social-engineering']).nullable(),
    scenario: z.string(),
    question: z.string(),
    options: z.array(exerciseOptionSchema),
  })
  .strict();

/** Valida a saída de `aex_admin_report` antes de devolvê-la ao painel. */
export const adminReportSchema = z
  .object({
    source: z.literal('server'),
    participants: z.array(
      z
        .object({
          id: contentIdSchema,
          name: z.string(),
          group: z.string(),
          ...metrics,
          summary: participantSummarySchema,
          status: z.enum(['completed', 'started', 'pending']),
        })
        .strict(),
    ),
    exercises: z.array(
      z
        .object({
          exercise: adminReportExerciseSchema,
          metrics: z.object(metrics).strict(),
          participants: count,
        })
        .strict(),
    ),
    metrics: z
      .object({
        ...metrics,
        participants: count,
        active: count,
        completed: count,
        simulations: count,
      })
      .strict(),
  })
  .strict() satisfies z.ZodType<AdminReport>;
