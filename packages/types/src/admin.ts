import type { LearningModule, ParticipantExercise, ParticipantSummary } from './training';

export interface ResultMetrics { responses: number; correct: number; incorrect: number; accuracy: number | null }
export interface AdminParticipant { id: string; name: string; group: string | null }
export type ParticipantRow = AdminParticipant & ResultMetrics & {
  summary: Pick<ParticipantSummary, 'total' | 'completed' | 'isComplete'>; status: 'completed' | 'started' | 'pending';
};
export type AdminExercise = ParticipantExercise & { available: boolean };
export interface ExerciseRow { exercise: AdminExercise; metrics: ResultMetrics; participants: number }
export interface ModuleRow { module: LearningModule; metrics: ResultMetrics; completedActivities: number; participants: number }
export interface AdminReport {
  source: 'server' | 'demonstrative';
  organizationId: string | null;
  participants: ParticipantRow[];
  exercises: ExerciseRow[];
  modules: ModuleRow[];
  metrics: ResultMetrics & { participants: number; active: number; completed: number; simulations: number; completedActivities: number };
}
export interface AdminHistoryEntry {
  id: string; participantId: string; participantName: string; exerciseId: string; exerciseTitle: string;
  moduleId: string; correct: boolean; selectedLabel: string; submittedAt: string;
}
export interface AdminHistory {
  source: 'server' | 'demonstrative'; organizationId: string | null;
  entries: AdminHistoryEntry[]; total: number; page: number; pageSize: number;
}
