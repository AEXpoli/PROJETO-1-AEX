import type { AdminReport, ResultMetrics } from '@aex/types';
import type { AdminSnapshot } from '@aex/validation';

export function buildAdminReport(data: AdminSnapshot, organizationId: string): AdminReport {
  const metrics = (groups: AdminSnapshot['groups']): ResultMetrics => {
    const responses = groups.reduce((sum, row) => sum + row.responses, 0);
    const correct = groups.reduce((sum, row) => sum + row.correct, 0);
    return { responses, correct, incorrect: responses - correct, accuracy: responses ? Math.round(correct / responses * 1000) / 10 : null };
  };
  const participants = data.participants.map(person => {
    const groups = data.groups.filter(row => row.participantId === person.id);
    const completed = groups.length;
    const catalog = data.exercises.filter(exercise => exercise.available || groups.some(row => row.exerciseId === exercise.id));
    const isComplete = catalog.length > 0 && completed === catalog.length;
    return { ...person, ...metrics(groups), summary: { total: catalog.length, completed, isComplete },
      status: isComplete ? 'completed' as const : groups.length ? 'started' as const : 'pending' as const };
  });
  return {
    source: 'server', organizationId, participants,
    exercises: data.exercises.map(exercise => {
      const groups = data.groups.filter(row => row.exerciseId === exercise.id);
      return { exercise, metrics: metrics(groups), participants: groups.length };
    }),
    modules: data.modules.map(module => {
      const exercises = new Set(data.exercises.filter(exercise => exercise.moduleId === module.id).map(exercise => exercise.id));
      const groups = data.groups.filter(row => exercises.has(row.exerciseId));
      return { module, metrics: metrics(groups), completedActivities: groups.length, participants: new Set(groups.map(row => row.participantId)).size };
    }),
    metrics: { ...metrics(data.groups), participants: participants.length, active: participants.filter(person => person.responses > 0).length,
      completed: participants.filter(person => person.status === 'completed').length, simulations: data.exercises.filter(exercise => exercise.available).length,
      completedActivities: data.groups.length },
  };
}
