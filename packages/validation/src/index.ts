import { z } from 'zod';
export { adminReportSchema, adminHistorySchema, adminHistoryQuerySchema, adminSnapshotSchema } from './admin';
export type { AdminSnapshot } from './admin';
export {
  accessRequestOptionsSchema,
  accessRequestCreatedSchema,
  createAccessRequestSchema,
  accessRequestListSchema,
  accessRequestDecisionSchema,
} from './access';
export {
  submitExerciseAttemptSchema,
  recordedExerciseResultSchema,
  attemptsResponseSchema,
  participantProgressSchema,
  achievementsResponseSchema,
} from './attempts';
export {
  contentIdSchema,
  learningModuleSchema,
  exerciseOptionSchema,
  participantExerciseSchema,
  learningModulesResponseSchema,
  participantExercisesResponseSchema,
} from './content';

export const portSchema = z
  .union([z.number(), z.string().regex(/^\d+$/)])
  .transform((value) => Number(value))
  .pipe(z.number().int().min(1).max(65535));

export type PortInput = z.input<typeof portSchema>;
export {
  composeScenario,
  describeScenario,
  scenarioIsCall,
  findAddresses,
  splitAddresses,
  chunk,
  singleLine,
  UNKNOWN_NUMBER,
  UNKNOWN_SENDER,
} from './scenario';
export type { ScenarioPresentation } from './scenario';
export { exerciseDraftSchema, createdExerciseSchema, draftIssues, SENDER_MODES, DRAFT_LIMITS } from './authoring';
