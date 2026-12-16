import assert from 'node:assert/strict';
import test from 'node:test';
import { createApiTrainingService, TrainingError } from '../src/services/apiTrainingService.ts';

const id = n => `a5800000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const userId = id(1);
const module = { id: id(2), title: 'Contatos digitais', description: 'Aprender com situações fictícias.', sortOrder: 0 };
const exercise = { id: id(3), moduleId: module.id, title: 'SMS suspeito', scenario: 'Uma mensagem pede seus dados.', question: 'O que fazer?', sortOrder: 0,
  options: [{ id: id(4), label: 'Primeira alternativa' }, { id: id(5), label: 'Segunda alternativa' }] };
const timestamp = '2026-11-26T12:00:00.000Z';
const json = value => new Response(JSON.stringify(value), { status: 200, headers: { 'Content-Type': 'application/json' } });
const errorKind = kind => error => error instanceof TrainingError && error.kind === kind;

function setup() {
  const memory = new Map([['aex-mock-progress', '{"points":9999}']]);
  const history = new Map();
  const calls = [];
  const denied = [];
  const settings = { correct: false, offline: false, loseReply: false, status: 200, token: 'access-token', failStorage: false };
  let sequence = 100;
  const storage = {
    async getItem(key) { return memory.get(key) ?? null; },
    async setItem(key, value) { if (settings.failStorage) throw new Error('disk'); memory.set(key, value); },
    async removeItem(key) { memory.delete(key); },
  };
  const progress = () => {
    const first = [...history.values()][0];
    const summary = { total: 1, completed: first ? 1 : 0, correct: first?.correct ? 1 : 0, reviewed: first && !first.correct ? 1 : 0, points: first ? 10 : 0, isComplete: Boolean(first) };
    return { evaluation: 'server', completions: first ? [{ exerciseId: exercise.id, correct: first.correct }] : [],
      summary: { ...summary, exerciseStats: [{ exerciseId: exercise.id, attempts: history.size, correct: [...history.values()].filter(r => r.correct).length, incorrect: [...history.values()].filter(r => !r.correct).length }] },
      modules: [{ moduleId: module.id, ...summary }] };
  };
  const transport = async (url, init) => {
    calls.push({ path: new URL(url).pathname, ...init });
    if (settings.offline) throw new TypeError('network');
    if (settings.status !== 200) return new Response(null, { status: settings.status });
    const path = new URL(url).pathname;
    if (init.method === 'POST') {
      assert.equal(path, `/exercises/${exercise.id}/attempts`);
      const body = JSON.parse(init.body);
      assert.deepEqual(Object.keys(body).sort(), ['id', 'selectedOptionId']);
      if (!history.has(body.id)) history.set(body.id, {
        attempt: { ...body, exerciseId: exercise.id, submittedAt: timestamp },
        correct: settings.correct, selectedLabel: 'Escolha avaliada pelo servidor', correctLabel: 'Alternativa indicada pelo servidor',
        explanation: 'Explicação educativa retornada pela API.', completedAt: timestamp, evaluation: 'server', assignmentId: null, pointsAwarded: history.size ? 0 : 10,
      });
      if (settings.loseReply) { settings.loseReply = false; throw new TypeError('connection lost after commit'); }
      return json(history.get(body.id));
    }
    if (path === '/modules') return json([module]);
    if (path === `/modules/${module.id}`) return json(module);
    if (path === `/modules/${module.id}/exercises`) return json([exercise]);
    if (path === `/exercises/${exercise.id}`) return json(exercise);
    if (path === '/me/attempts') return json([...history.values()]);
    if (path === '/me/progress') return json(progress());
    if (path === '/me/achievements') return json([{ id: 'first', title: 'Primeiro passo', description: 'Sua primeira atividade.', unlocked: history.size > 0 }]);
    throw new Error(`Unexpected endpoint: ${path}`);
  };
  const create = (overrides = {}) => createApiTrainingService({ api: 'http://192.168.1.10:3002/', userId,
    getToken: async () => settings.token, onDenied: status => denied.push(status), storage, uuid: () => id(sequence++), transport, ...overrides });
  return { create, settings, calls, memory, history, denied, transport, progress };
}

test('carrega módulos, detalhes e exercícios usando os contratos públicos, sem gabaritos', async () => {
  const h = setup(); const service = h.create();
  assert.deepEqual(await service.getModules(), [module]);
  assert.deepEqual(await service.getModule(module.id), module);
  const list = await service.getExercises();
  assert.deepEqual(await service.getModuleExercises(module.id), list);
  assert.deepEqual(await service.getExercise(exercise.id), list[0]);
  assert.equal(list[0].scenario.message, exercise.scenario);
  assert.deepEqual(list[0].options, exercise.options);
  assert.equal(list[0].takeaway, '');
  assert.equal(JSON.stringify(list).includes('is_correct'), false);
  assert.equal(JSON.stringify(list).includes('correctOptionId'), false);
  assert.ok(h.calls.every(call => call.headers.Authorization === 'Bearer access-token'));
});

for (const correct of [true, false]) test(`apresenta resposta ${correct ? 'correta' : 'incorreta'} calculada exclusivamente pela API`, async () => {
  const h = setup(); h.settings.correct = correct;
  const service = h.create();
  const result = await service.submitAnswer(exercise.id, exercise.options[0].id);
  assert.equal(result.correct, correct);
  assert.equal(result.explanation, 'Explicação educativa retornada pela API.');
  assert.equal(result.evaluation, 'server');
  const progress = await service.completeAttempt(result.attempt.id);
  assert.deepEqual(progress.summary, h.progress().summary);
  assert.equal(progress.summary.points, 10);
  assert.equal(progress.achievements[0].unlocked, true);
  assert.equal(await service.getPendingAttempt(exercise.id), null);
  assert.equal(h.calls.filter(call => call.method === 'POST').length, 1);
});

test('não envia identidade, gabarito, pontos ou recompensas informados pelo cliente', async () => {
  const h = setup();
  await h.create().submitAttempt({ id: id(88), exerciseId: exercise.id, selectedOptionId: exercise.options[0].id, userId: id(99), correct: true, is_correct: true, points: 999 });
  assert.deepEqual(JSON.parse(h.calls[0].body), { id: id(88), selectedOptionId: exercise.options[0].id });
  const stored = [...h.memory.entries()].find(([key]) => key.startsWith('aex-real-attempt-'))[1];
  assert.deepEqual(Object.keys(JSON.parse(stored)).sort(), ['exerciseId', 'id', 'selectedOptionId']);
});

test('recupera histórico, progresso e conquistas da API após reiniciar, sem importar progresso mockado', async () => {
  const h = setup(); const first = h.create();
  const result = await first.submitAnswer(exercise.id, exercise.options[0].id);
  const before = await first.completeAttempt(result.attempt.id);
  first.dispose();
  assert.deepEqual(await h.create().getProgress(), before);
  assert.equal(before.summary.points, 10);
  assert.equal(h.memory.get('aex-mock-progress'), '{"points":9999}');
  assert.equal([...h.memory.keys()].some(key => key.startsWith('aex-real-attempt-')), false);
});

test('resposta perdida depois do commit é reenviada com o mesmo UUID após reinício', async () => {
  const h = setup(); h.settings.loseReply = true;
  const first = h.create();
  await assert.rejects(first.submitAnswer(exercise.id, exercise.options[0].id), errorKind('network'));
  const pending = await first.getPendingAttempt(exercise.id);
  first.dispose();
  const second = h.create();
  assert.deepEqual(await second.getPendingAttempt(exercise.id), pending);
  const result = await second.submitAnswer(exercise.id, pending.selectedOptionId);
  assert.equal(result.attempt.id, pending.id);
  assert.equal(h.history.size, 1);
  assert.equal((await second.completeAttempt(result.attempt.id)).summary.points, 10);
  const posts = h.calls.filter(call => call.method === 'POST');
  assert.equal(posts.length, 2);
  assert.equal(posts[0].body, posts[1].body);
});

test('histórico carregado permite recuperar o feedback pendente sem outro envio', async () => {
  const h = setup(); h.settings.loseReply = true;
  const first = h.create();
  await assert.rejects(first.submitAnswer(exercise.id, exercise.options[0].id)); first.dispose();
  const second = h.create(); await second.getProgress();
  const result = await second.submitAnswer(exercise.id, exercise.options[0].id);
  assert.equal(result.explanation, 'Explicação educativa retornada pela API.');
  assert.equal(h.calls.filter(call => call.method === 'POST').length, 1);
});

test('duplo toque concorrente usa a mesma tentativa e só uma requisição', async () => {
  const h = setup(); const service = h.create();
  const results = await Promise.all([service.submitAnswer(exercise.id, exercise.options[0].id), service.submitAnswer(exercise.id, exercise.options[0].id)]);
  assert.deepEqual(results[0], results[1]);
  assert.equal(h.history.size, 1);
  assert.equal(h.calls.length, 1);
});

test('não permite trocar a alternativa de um envio incerto; nova prática após confirmar preserva histórico e pontos do servidor', async () => {
  const h = setup(); const service = h.create(); h.settings.offline = true;
  await assert.rejects(service.submitAnswer(exercise.id, exercise.options[0].id));
  await assert.rejects(service.submitAnswer(exercise.id, exercise.options[1].id), errorKind('pending'));
  h.settings.offline = false;
  const first = await service.submitAnswer(exercise.id, exercise.options[0].id); await service.completeAttempt(first.attempt.id);
  const second = await service.submitAnswer(exercise.id, exercise.options[1].id);
  assert.notEqual(second.attempt.id, first.attempt.id);
  assert.equal(second.pointsAwarded, 0);
  const progress = await service.completeAttempt(second.attempt.id);
  assert.equal(progress.results.length, 2); assert.equal(progress.summary.points, 10);
});

test('falha de rede ao atualizar não apaga resposta nem descarta a chave de reenvio', async () => {
  const h = setup(); const service = h.create();
  const result = await service.submitAnswer(exercise.id, exercise.options[0].id);
  h.settings.offline = true;
  await assert.rejects(service.completeAttempt(result.attempt.id), errorKind('network'));
  assert.equal((await service.getPendingAttempt(exercise.id)).id, result.attempt.id);
  h.settings.offline = false;
  assert.equal((await service.completeAttempt(result.attempt.id)).results.length, 1);
});

test('sessão expirada e acesso revogado retiram acesso; falha de rede não encerra sessão', async () => {
  for (const status of [401, 403]) {
    const h = setup(); h.settings.status = status;
    await assert.rejects(h.create().getModules(), errorKind(status === 401 ? 'session' : 'forbidden'));
    assert.deepEqual(h.denied, [status]);
  }
  const h = setup(); h.settings.offline = true;
  await assert.rejects(h.create().getProgress(), errorKind('network'));
  assert.deepEqual(h.denied, []);
});

test('usa token renovado em cada requisição e nunca consulta sem sessão', async () => {
  const h = setup(); const service = h.create();
  await service.getModules(); h.settings.token = 'renewed'; await service.getModules();
  assert.equal(h.calls[1].headers.Authorization, 'Bearer renewed');
  h.settings.token = null;
  await assert.rejects(service.getModules(), errorKind('session'));
  assert.equal(h.calls.length, 2);
});

test('pendências são isoladas por participante e serviço encerrado não envia mais requisições', async () => {
  const h = setup(); const service = h.create();
  await service.submitAnswer(exercise.id, exercise.options[0].id);
  assert.equal(await h.create({ userId: id(900) }).getPendingAttempt(exercise.id), null);
  service.dispose();
  await assert.rejects(service.getProgress(), errorKind('session'));
  assert.equal(h.calls.length, 1);
});

test('falha de persistência impede o POST; pendência corrompida nunca é substituída', async () => {
  const h = setup(); const service = h.create(); h.settings.failStorage = true;
  await assert.rejects(service.submitAnswer(exercise.id, exercise.options[0].id), errorKind('storage'));
  assert.equal(h.calls.length, 0);
  h.settings.failStorage = false;
  const key = `aex-real-attempt-${userId}-${exercise.id}`; h.memory.set(key, '{');
  await assert.rejects(service.submitAnswer(exercise.id, exercise.options[0].id), errorKind('storage'));
  assert.equal(h.memory.get(key), '{'); assert.equal(h.calls.length, 0);
});

test('contrato inválido, gabarito antecipado e resposta de outro exercício são rejeitados', async () => {
  const h = setup();
  for (const response of [{ ...exercise, is_correct: true }, { ...exercise, id: id(99) }, { ...exercise, options: [{ ...exercise.options[0], is_correct: true }, exercise.options[1]] }]) {
    await assert.rejects(h.create({ transport: async () => json(response) }).getExercise(exercise.id), errorKind('invalid'));
  }
  await assert.rejects(h.create().getExercise('../me'), errorKind('unavailable'));
  assert.equal(h.calls.length, 0);
});

test('ausência de conteúdos é representada por listas vazias, sem fallback para mocks', async () => {
  const service = setup().create({ transport: async () => json([]) });
  assert.deepEqual(await service.getModules(), []); assert.deepEqual(await service.getExercises(), []);
});

test('alternativa rejeitada libera nova escolha; conflito mantém a chave original', async () => {
  const h = setup(); const service = h.create(); h.settings.status = 400;
  await assert.rejects(service.submitAnswer(exercise.id, exercise.options[0].id), errorKind('rejected'));
  assert.equal(await service.getPendingAttempt(exercise.id), null);
  h.settings.status = 409;
  await assert.rejects(service.submitAnswer(exercise.id, exercise.options[1].id), errorKind('invalid'));
  assert.equal((await service.getPendingAttempt(exercise.id)).selectedOptionId, exercise.options[1].id);
});

test('resposta HTTP tardia é descartada após saída da conta', async () => {
  let release;
  const h = setup();
  const service = h.create({ transport: () => new Promise(resolve => { release = resolve; }) });
  const loading = service.getModules(); await Promise.resolve();
  service.dispose(); release(json([module]));
  await assert.rejects(loading, errorKind('session'));
});
