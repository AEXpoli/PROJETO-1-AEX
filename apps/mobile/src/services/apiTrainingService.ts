import type { Exercise, ExerciseAttempt, LearningModule, ParticipantExercise, RecordedExerciseResult, TrainingProgress, TrainingService } from '@aex/types/training';
import { achievementsResponseSchema, attemptsResponseSchema, contentIdSchema, learningModuleSchema, learningModulesResponseSchema, participantExerciseSchema, participantExercisesResponseSchema, participantProgressSchema, recordedExerciseResultSchema, submitExerciseAttemptSchema } from '@aex/validation';
import type { SessionStorage } from '../auth/types';
import { describeScenario, findAddresses } from './scenarioPresentation.ts';

const CHANNEL_LABELS = { chat: 'Conversa fictícia', sms: 'Mensagem de texto fictícia', email: 'E-mail fictício', call: 'Ligação fictícia' } as const;

export class TrainingError extends Error {
  readonly kind: 'network' | 'session' | 'forbidden' | 'unavailable' | 'invalid' | 'pending' | 'storage' | 'rejected';
  constructor(kind: TrainingError['kind']) {
    super({ network: 'Não foi possível conectar. Confira sua conexão e tente novamente.', session: 'Sua sessão expirou. Entre novamente.', forbidden: 'Você não tem acesso a esta atividade. Verifique seu vínculo com a instituição.', unavailable: 'Esta atividade não está disponível. Volte à lista e atualize os conteúdos.', invalid: 'Não foi possível confirmar os dados recebidos. Tente atualizar novamente.', pending: 'Há uma resposta aguardando confirmação. Confirme a escolha anterior antes de iniciar outra tentativa.', storage: 'Não foi possível guardar a solicitação com segurança neste aparelho. Tente novamente.', rejected: 'Esta resposta não foi aceita. Volte à atividade para atualizar as alternativas.' }[kind]);
    this.kind = kind;
  }
}
export function trainingMessage(error: unknown) { return error instanceof TrainingError ? error.message : 'Não foi possível concluir agora. Confira sua conexão e tente novamente.'; }
export type PendingAttempt = Omit<ExerciseAttempt, 'submittedAt'>;
export interface ApiTrainingService extends TrainingService {
  getModules(): Promise<readonly LearningModule[]>;
  getModule(id: string): Promise<LearningModule>;
  getModuleExercises(id: string): Promise<readonly Exercise[]>;
  getExercise(id: string): Promise<Exercise>;
  getPendingAttempt(exerciseId: string): Promise<PendingAttempt | null>;
  submitAnswer(exerciseId: string, optionId: string): Promise<RecordedExerciseResult>;
  dispose(): void;
}

/** Visual hints only; correctness and points never depend on this mapping. */
export function presentExercise(value: ParticipantExercise): Exercise {
  const title = value.title.toLocaleLowerCase('pt-BR');
  const kind = /liga[cç][aã]o|central banc[aá]ria/.test(`${title} ${value.scenario.toLocaleLowerCase('pt-BR')}`) ? 'call' : /link/.test(title) ? 'link' : 'sms';
  const shown = describeScenario(value.scenario, kind === 'call');
  // Qualquer endereço ganha o aviso de que é fictício, não só nos exercícios de link.
  const address = findAddresses(value.scenario)[0];
  return { id: value.id, moduleId: value.moduleId, title: value.title, question: value.question, options: value.options,
    category: kind === 'call' ? 'social-engineering' : 'phishing',
    introduction: kind === 'call' ? 'Uma ligação fictícia vai chegar. Atenda para ver o que a pessoa diz e depois escolha uma alternativa, no seu ritmo.' : 'Leia a situação fictícia e escolha uma alternativa, no seu ritmo.',
    scenario: {
      kind, label: CHANNEL_LABELS[shown.channel], sender: shown.sender, message: value.scenario, ...(address ? { address } : {}),
      channel: shown.channel, parts: shown.parts,
      ...(shown.context ? { context: shown.context } : {}), ...(shown.subject ? { subject: shown.subject } : {}), ...(shown.note ? { note: shown.note } : {}),
    },
    takeaway: '',
  };
}

// Shared across provider remounts, so concurrent retries cannot create two IDs.
const locks = new Map<string, Promise<unknown>>();
async function exclusive<T>(key: string, action: () => Promise<T>): Promise<T> {
  const previous = locks.get(key) ?? Promise.resolve();
  const current = previous.catch(() => undefined).then(action);
  locks.set(key, current);
  try { return await current; } finally { if (locks.get(key) === current) locks.delete(key); }
}

export function createApiTrainingService(options: {
  api: string; userId: string; getToken: () => Promise<string | null>; onDenied: (status: 401 | 403) => void;
  storage: SessionStorage; uuid: () => string; transport?: typeof fetch;
}): ApiTrainingService {
  contentIdSchema.parse(options.userId);
  const transport = options.transport ?? fetch;
  const cancellation = new AbortController();
  let active = true;
  const results = new Map<string, RecordedExerciseResult>();
  const key = (exercise: string) => `aex-real-attempt-${options.userId}-${exercise}`;
  const alive = () => { if (!active) throw new TrainingError('session'); };
  const validId = (id: string) => { if (!contentIdSchema.safeParse(id).success) throw new TrainingError('unavailable'); return id; };
  const validate = <T>(schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } }, value: unknown): T => {
    const parsed = schema.safeParse(value);
    if (!parsed.success) throw new TrainingError('invalid');
    return parsed.data;
  };
  async function request<T>(path: string, schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } }, body?: unknown): Promise<T> {
    alive();
    let token: string | null;
    try { token = await options.getToken(); } catch { throw new TrainingError('network'); }
    alive();
    if (!token) { options.onDenied(401); throw new TrainingError('session'); }
    let response: Response;
    try {
      response = await transport(`${options.api.replace(/\/$/, '')}${path}`, {
        method: body === undefined ? 'GET' : 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: AbortSignal.any([cancellation.signal, AbortSignal.timeout(10000)]),
      });
    } catch { throw new TrainingError('network'); }
    alive();
    if (response.status === 401 || response.status === 403) { options.onDenied(response.status); throw new TrainingError(response.status === 401 ? 'session' : 'forbidden'); }
    if (response.status === 404) throw new TrainingError('unavailable');
    if (response.status === 400) throw new TrainingError('rejected');
    if (response.status === 409) throw new TrainingError('invalid');
    if (!response.ok) throw new TrainingError('network');
    let value: unknown;
    try { value = await response.json(); } catch { throw new TrainingError('invalid'); }
    alive();
    return validate(schema, value);
  }
  async function pending(exerciseId: string): Promise<PendingAttempt | null> {
    alive(); validId(exerciseId);
    try {
      const raw = await options.storage.getItem(key(exerciseId));
      if (!raw) return null;
      const value: unknown = JSON.parse(raw);
      if (!value || typeof value !== 'object' || !('exerciseId' in value) || value.exerciseId !== exerciseId || !('id' in value) || !('selectedOptionId' in value)) throw new Error();
      const parsed = submitExerciseAttemptSchema.parse({ id: value.id, selectedOptionId: value.selectedOptionId });
      return { id: parsed.id, exerciseId, selectedOptionId: parsed.selectedOptionId };
    } catch { throw new TrainingError('storage'); }
  }
  async function submit(exerciseId: string, selectedOptionId: string, requestedId?: string) {
    validId(exerciseId); validId(selectedOptionId);
    return exclusive(key(exerciseId), async () => {
      alive();
      let attempt = await pending(exerciseId);
      if (attempt && (attempt.selectedOptionId !== selectedOptionId || (requestedId && attempt.id !== requestedId))) throw new TrainingError('pending');
      if (!attempt) {
        attempt = { id: validId(requestedId ?? options.uuid()), exerciseId, selectedOptionId };
        try { await options.storage.setItem(key(exerciseId), JSON.stringify(attempt)); } catch { throw new TrainingError('storage'); }
      }
      const cached = results.get(attempt.id);
      if (cached) {
        if (cached.attempt.exerciseId !== exerciseId || cached.attempt.selectedOptionId !== selectedOptionId) throw new TrainingError('invalid');
        return cached;
      }
      let result: RecordedExerciseResult;
      try {
        result = await request(`/exercises/${exerciseId}/attempts`, recordedExerciseResultSchema, { id: attempt.id, selectedOptionId: attempt.selectedOptionId });
      } catch (error) {
        // HTTP 400 is a definitive rejection. Connection failures and conflicts
        // keep their original ID because the transaction may have committed.
        if (error instanceof TrainingError && error.kind === 'rejected') {
          try { await options.storage.removeItem(key(exerciseId)); } catch { throw new TrainingError('storage'); }
        }
        throw error;
      }
      if (result.attempt.id !== attempt.id || result.attempt.exerciseId !== exerciseId || result.attempt.selectedOptionId !== attempt.selectedOptionId) throw new TrainingError('invalid');
      results.set(result.attempt.id, result);
      // Retain until feedback is acknowledged, including across process restarts.
      return result;
    });
  }
  async function getProgress(): Promise<TrainingProgress> {
    const [progress, history, achievements] = await Promise.all([
      request('/me/progress', participantProgressSchema), request('/me/attempts', attemptsResponseSchema), request('/me/achievements', achievementsResponseSchema),
    ]);
    alive(); history.forEach(result => results.set(result.attempt.id, result));
    return { ...progress, results: history, achievements };
  }
  async function getModuleExercises(id: string) {
    const list = await request(`/modules/${validId(id)}/exercises`, participantExercisesResponseSchema);
    if (list.some(exercise => exercise.moduleId !== id)) throw new TrainingError('invalid');
    return list.map(presentExercise);
  }
  return {
    getModules: () => request('/modules', learningModulesResponseSchema),
    async getModule(id) {
      const module = await request(`/modules/${validId(id)}`, learningModuleSchema);
      if (module.id !== id) throw new TrainingError('invalid');
      return module;
    },
    async getExercises() {
      const modules = await request('/modules', learningModulesResponseSchema);
      const groups = await Promise.all(modules.map(module => getModuleExercises(module.id)));
      return groups.flat();
    },
    getModuleExercises,
    async getExercise(id) {
      const exercise = await request(`/exercises/${validId(id)}`, participantExerciseSchema);
      if (exercise.id !== id) throw new TrainingError('invalid');
      return presentExercise(exercise);
    },
    getPendingAttempt: pending, getProgress,
    submitAnswer: (exercise, option) => submit(exercise, option),
    submitAttempt: attempt => submit(attempt.exerciseId, attempt.selectedOptionId, attempt.id),
    async completeAttempt(id) {
      validId(id);
      // Rewards and completion already happened atomically in POST /attempts.
      const progress = await getProgress();
      const result = progress.results.find(value => value.attempt.id === id);
      if (!result) throw new TrainingError('invalid');
      await exclusive(key(result.attempt.exerciseId), async () => {
        alive(); const value = await pending(result.attempt.exerciseId);
        if (value?.id === id) {
          try { await options.storage.removeItem(key(value.exerciseId)); } catch { throw new TrainingError('storage'); }
        }
      });
      return progress;
    },
    dispose() { active = false; cancellation.abort(); },
  };
}
