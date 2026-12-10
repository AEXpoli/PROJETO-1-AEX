import type { LearningModule, ParticipantExercise, ParticipantSummary, ScenarioChannel } from './training';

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

/** Autoria de exercícios no painel. O conteúdo é do catálogo, compartilhado por todo o aplicativo. */
export type ScenarioSenderMode = 'unknown' | 'named' | 'claims';
/** Só a alternativa ideal conta como acerto; as outras diferem na explicação mostrada. */
export type ExerciseOptionLevel = 'ideal' | 'partial' | 'wrong';
export interface ExerciseDraftOption { text: string; level: ExerciseOptionLevel; explanation: string }
export interface ExerciseDraft {
  moduleId: string;
  title: string;
  channel: ScenarioChannel;
  senderMode: ScenarioSenderMode;
  /** Nome ou "diz ser…"; vazio quando senderMode é unknown. */
  sender: string;
  /** Só para e-mail; vazio nos outros canais. */
  subject: string;
  message: string;
  question: string;
  options: ExerciseDraftOption[];
}
export interface CreatedExercise { id: string; moduleId: string; title: string }
