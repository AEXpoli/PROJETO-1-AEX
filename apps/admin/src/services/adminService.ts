import type { Exercise, ExerciseResult, ParticipantSummary } from '@aex/types/training';
import type { AdminReport, AdminHistory, ParticipantRow, ResultMetrics } from '@aex/types/admin';
export type { AdminReport, ExerciseRow, ParticipantRow } from '@aex/types/admin';

export type Participant = { id: string; name: string; group: string };
export type AdminDataset = {
  participants: readonly Participant[];
  exercises: readonly Exercise[];
  results: readonly { participantId: string; result: ExerciseResult }[];
};
export type HistoryFilters = { participantId?: string | undefined; exerciseId?: string | undefined; page?: number | undefined };
export interface AdminService { getReport(): Promise<AdminReport>; getHistory(filters?: HistoryFilters): Promise<AdminHistory> }

export function resultMetrics(results: readonly ExerciseResult[]): ResultMetrics {
  const correct = results.filter((result) => result.correct).length;
  return { responses: results.length, correct, incorrect: results.length - correct,
    accuracy: results.length > 0 ? Math.round(correct / results.length * 1000) / 10 : null };
}

export function buildReport(data: AdminDataset): AdminReport {
  const ids = new Set<string>();
  for (const { participantId, result } of data.results) {
    const exercise = data.exercises.find((item) => item.id === result.attempt.exerciseId);
    if (!data.participants.some((participant) => participant.id === participantId)
      || !exercise?.options.some((option) => option.id === result.attempt.selectedOptionId)
      || result.evaluation !== 'demonstrative' || ids.has(result.attempt.id)) throw new Error('Fixture administrativa inválida.');
    ids.add(result.attempt.id);
  }
  const participants = data.participants.map((participant): ParticipantRow => {
    const results = data.results.filter((entry) => entry.participantId === participant.id).map((entry) => entry.result);
    const firstCompletions = new Map<string, ExerciseResult>();
    for (const result of [...results].sort((a, b) => (a.completedAt ?? '').localeCompare(b.completedAt ?? ''))) {
      if (result.completedAt && !firstCompletions.has(result.attempt.exerciseId)) firstCompletions.set(result.attempt.exerciseId, result);
    }
    const completed = firstCompletions.size;
    const correct = [...firstCompletions.values()].filter((result) => result.correct).length;
    const isComplete = data.exercises.length > 0 && completed === data.exercises.length;
    const summary: ParticipantSummary = {
      total: data.exercises.length, completed, correct, reviewed: completed - correct,
      points: completed * 10, isComplete,
      exerciseStats: data.exercises.map((exercise) => {
        const metrics = resultMetrics(results.filter((result) => result.attempt.exerciseId === exercise.id));
        return { exerciseId: exercise.id, attempts: metrics.responses, correct: metrics.correct, incorrect: metrics.incorrect };
      }),
    };
    return { ...participant, ...resultMetrics(results), summary,
      status: isComplete ? 'completed' : results.length > 0 ? 'started' : 'pending' };
  });
  return {
    source: 'demonstrative', organizationId: null, participants,
    exercises: data.exercises.map((exercise) => {
      const entries = data.results.filter((entry) => entry.result.attempt.exerciseId === exercise.id);
      return { exercise: { id: exercise.id, moduleId: exercise.moduleId, title: exercise.title, question: exercise.question, options: exercise.options,
        scenario: [exercise.scenario.sender, exercise.scenario.message, exercise.scenario.address].filter(Boolean).join('\n'), sortOrder: 0, available: true },
        metrics: resultMetrics(entries.map((entry) => entry.result)), participants: new Set(entries.map((entry) => entry.participantId)).size };
    }),
    modules: [...new Set(data.exercises.map(exercise => exercise.moduleId))].map(id => {
      const exercises = data.exercises.filter(exercise => exercise.moduleId === id);
      const results = data.results.filter(entry => exercises.some(exercise => exercise.id === entry.result.attempt.exerciseId));
      return { module: { id, title: 'Módulo demonstrativo', description: '', sortOrder: 0 }, metrics: resultMetrics(results.map(entry => entry.result)),
        completedActivities: new Set(results.filter(entry => entry.result.completedAt).map(entry => `${entry.participantId}/${entry.result.attempt.exerciseId}`)).size,
        participants: new Set(results.map(entry => entry.participantId)).size };
    }),
    metrics: { ...resultMetrics(data.results.map((entry) => entry.result)), participants: participants.length,
      active: participants.filter((participant) => participant.responses > 0).length,
      completed: participants.filter((participant) => participant.status === 'completed').length, simulations: data.exercises.length,
      completedActivities: participants.reduce((sum, person) => sum + person.summary.completed, 0) },
  };
}

export function filterParticipants(rows: readonly ParticipantRow[], query: string, status: string): ParticipantRow[] {
  const normalized = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const search = normalized(query.trim());
  return rows.filter((row) => normalized(`${row.name} ${row.id} ${row.group ?? ''}`).includes(search)
    && (status === 'all' || row.status === status));
}

export function createMockAdminService(data: AdminDataset): AdminService {
  return { getReport: () => Promise.resolve(buildReport(data)), getHistory: (filters = {}) => {
    const page = filters.page ?? 1;
    const entries = data.results.filter(entry => (!filters.participantId || entry.participantId === filters.participantId)
      && (!filters.exerciseId || entry.result.attempt.exerciseId === filters.exerciseId)).map(entry => ({
        id: entry.result.attempt.id, participantId: entry.participantId, participantName: data.participants.find(person => person.id === entry.participantId)?.name ?? '',
        exerciseId: entry.result.attempt.exerciseId, exerciseTitle: data.exercises.find(exercise => exercise.id === entry.result.attempt.exerciseId)?.title ?? '',
        moduleId: data.exercises.find(exercise => exercise.id === entry.result.attempt.exerciseId)?.moduleId ?? '', correct: entry.result.correct,
        selectedLabel: entry.result.selectedLabel, submittedAt: entry.result.attempt.submittedAt,
      })).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt) || b.id.localeCompare(a.id));
    return Promise.resolve({ source: 'demonstrative', organizationId: null, page, pageSize: 50, total: entries.length, entries: entries.slice((page - 1) * 50, page * 50) });
  } };
}
