export interface HealthResponse {
  status: 'ok';
}
export type { ResultMetrics, AdminParticipant, ParticipantRow, AdminExercise, ExerciseRow, ModuleRow, AdminReport, AdminHistory, AdminHistoryEntry, ScenarioSenderMode, ExerciseOptionLevel, ExerciseDraftOption, ExerciseDraft, CreatedExercise } from './admin';
export type { AccessRequestStatus, AccessRequestOptions, AccessRequestCreated, AccessRequestItem, AccessRequestList, AccessRequestDecision } from './access';
export type { LearningModule, ParticipantExercise, ScenarioChannel } from './training';
export type { SubmitExerciseAttempt, RecordedExerciseResult, ParticipantProgress } from './training';

export type { Exercise, ExerciseOption, ExerciseAttempt, ExerciseResult, TrainingProgress, Achievement, ParticipantSummary, PerformanceSummary, TrainingService } from './training';

export interface ApplicationInfo {
  name: string;
  phase: 3;
}
