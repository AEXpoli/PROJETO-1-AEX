import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { presentExercise } from '../src/services/apiTrainingService.ts';
import { chunk, splitAddresses } from '../src/services/scenarioPresentation.ts';
import { composeScenario } from '@aex/validation';

// Reads titles/scenarios straight from the seeds, so new content is checked against the app's visual hints.
const seeds = ['educational_demo.sql', 'educational_expansion.sql', 'educational_variety.sql']
  .map(name => readFileSync(resolve(import.meta.dirname, '../../../supabase/seeds', name), 'utf8')).join('\n');
const exercises = [...seeds.matchAll(/\('(a5400000-[0-9a-f-]+)', '(a5400000-[0-9a-f-]+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)'/g)]
  .map(([, id, moduleId, title, scenario, question]) => ({ id, moduleId, title, scenario, question, sortOrder: 0, options: [] }));
const kind = title => presentExercise(exercises.find(e => e.title === title)).scenario.kind;

test('as seeds trazem os 17 exercícios esperados', () => {
  assert.equal(exercises.length, 17);
});
test('ligações aparecem como ligação, inclusive as novas', () => {
  for (const title of ['Falsa central bancária', 'Ligação de falso funcionário com motoboy', 'Ligação pedindo Pix para conta segura']) assert.equal(kind(title), 'call', title);
});
test('exercícios de link destacam o endereço fictício', () => {
  for (const title of ['Links fraudulentos', 'Link encurtado em e-mail de cadastro']) {
    const shown = presentExercise(exercises.find(e => e.title === title)).scenario;
    assert.equal(shown.kind, 'link', title);
    assert.match(shown.address, /^https:\/\/[^\s]+\.invalid\//, title);
  }
});
test('mensagens de WhatsApp e Pix aparecem como mensagem, nunca como ligação', () => {
  for (const title of ['Parente com número novo', 'Pedido de segredo no WhatsApp', 'Pix recebido por engano', 'QR Code Pix de taxa de entrega', 'SMS de pontos expirando']) {
    assert.equal(kind(title), 'sms', title);
  }
});
test('o texto completo do cenário chega ao app sem cortes', () => {
  for (const exercise of exercises) assert.equal(presentExercise(exercise).scenario.message, exercise.scenario);
});

const shown = title => presentExercise(exercises.find(e => e.title === title)).scenario;
const expected = {
  'SMS suspeito': ['sms', 'Entrega Nuvem'],
  'Links fraudulentos': ['sms', 'Loja Jardim'],
  'Falsa central bancária': ['call', 'Banco Aurora'],
  'SMS de pontos expirando': ['sms', 'Clube Vantagens Aurora'],
  'Link encurtado em e-mail de cadastro': ['email', 'Remetente desconhecido'],
  'Ligação de falso funcionário com motoboy': ['call', 'Banco Aurora'],
  'Parente com número novo': ['chat', 'Número desconhecido'],
  'Pedido de segredo no WhatsApp': ['chat', 'Filha'],
  'Pix recebido por engano': ['sms', 'Número desconhecido'],
  'QR Code Pix de taxa de entrega': ['sms', 'Entrega Nuvem'],
  'Ligação pedindo Pix para conta segura': ['call', 'Banco Aurora'],
  'Código que você mesmo pediu': ['sms', 'Banco Aurora'],
  'Boleto com valor certo': ['email', 'Remetente desconhecido'],
  'Neto no número de sempre': ['chat', 'Lucas'],
  'Suporte técnico que liga para você': ['call', 'Rede Conecta Internet'],
  'Amiga que já fez o Pix': ['chat', 'Cida'],
  'Irmã que passou o código do WhatsApp': ['call', 'Tereza'],
};
test('cada exercício aparece no canal certo, com remetente', () => {
  assert.equal(Object.keys(expected).length, exercises.length);
  for (const [title, [channel, sender]] of Object.entries(expected)) {
    assert.equal(shown(title).channel, channel, title);
    assert.equal(shown(title).sender, sender, title);
  }
});
test('o e-mail traz o assunto e a conversa traz quem diz ser o remetente', () => {
  assert.equal(shown('Link encurtado em e-mail de cadastro').subject, 'Atualização obrigatória');
  assert.match(shown('Pedido de segredo no WhatsApp').context, /diz ser sua filha/);
  assert.match(shown('Links fraudulentos').context, /loja-jardim\.invalid/);
});
test('balões, falas e notas juntos reproduzem todo o texto, sem o prefixo "fictícia"', () => {
  const words = text => text.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  for (const exercise of exercises) {
    const scenario = presentExercise(exercise).scenario;
    const body = [...scenario.parts, scenario.note ?? ''].join(' ');
    assert.doesNotMatch(scenario.parts[0], /^(Mensagem|Ligação|E-mail) fictíci/, exercise.title);
    assert.ok(words(exercise.scenario).endsWith(words(body)), exercise.title);
  }
});
test('ligações mostram falas diretas em blocos curtos', () => {
  for (const title of ['Falsa central bancária', 'Ligação de falso funcionário com motoboy', 'Ligação pedindo Pix para conta segura', 'Suporte técnico que liga para você', 'Irmã que passou o código do WhatsApp']) {
    const { parts } = shown(title);
    assert.ok(parts.length >= 2, title);
    for (const line of parts) assert.ok(line.length <= 110, `${title}: ${line}`);
    assert.doesNotMatch(parts.join(' '), /\b(afirma|pede que você|diz ser)\b/, title);
  }
});
test('a narração depois do SMS fica fora do balão', () => {
  const scenario = shown('QR Code Pix de taxa de entrega');
  assert.match(scenario.note, /^Ao abrir o pagamento/);
  assert.doesNotMatch(scenario.parts.join(' '), /Ao abrir/);
});
test('todo endereço do texto é destacado na mensagem, sem pontuação final', () => {
  for (const exercise of exercises) {
    const urls = exercise.scenario.match(/https?:\/\/\S+/g) ?? [];
    const scenario = presentExercise(exercise).scenario;
    if (!urls.length) { assert.equal(scenario.address, undefined, exercise.title); continue; }
    assert.match(scenario.address, /^https:\/\/[^\s]+\.invalid(\/[^\s]*[^.,;!?])?$/, exercise.title);
    const pieces = splitAddresses(scenario.parts.join(' '));
    assert.equal(pieces.map(piece => piece.text).join(''), scenario.parts.join(' '), exercise.title);
    assert.ok(pieces.some(piece => piece.address && piece.text === scenario.address), exercise.title);
  }
});
test('blocos de conversa respeitam frases e números com ponto', () => {
  assert.deepEqual(chunk('Faça um Pix de R$ 1.800 agora. Não conte a ninguém!', 20), ['Faça um Pix de R$ 1.800 agora.', 'Não conte a ninguém!']);
  assert.deepEqual(chunk('Acesse https://a.invalid/x. Depois volte.', 200), ['Acesse https://a.invalid/x. Depois volte.']);
});

// Gabarito lido das seeds (só no teste; o app nunca recebe is_correct).
const options = [...seeds.matchAll(/\('(a5400000-[0-9a-f-]+)', '(a5400000-[0-9a-f-]+)',\s*'([^']+)', (true|false),\s*'([^']+)', (\d+)\)/g)]
  .map(([, id, exerciseId, label, correct, , order]) => ({ id, exerciseId, label, correct: correct === 'true', order: Number(order) }));
test('cada exercício tem três alternativas e exatamente uma correta', () => {
  for (const exercise of exercises) {
    const own = options.filter(option => option.exerciseId === exercise.id);
    assert.equal(own.length, 3, exercise.title);
    assert.equal(own.filter(option => option.correct).length, 1, exercise.title);
  }
});
test('a resposta certa varia: posição, situações legítimas e o que fazer depois do golpe', () => {
  const correct = options.filter(option => option.correct);
  assert.deepEqual([...new Set(correct.map(option => option.order))].sort(), [0, 1, 2]);
  const variety = exercises.filter(exercise => exercise.moduleId === 'a5400000-0000-4000-8000-000000000004');
  const answers = variety.map(exercise => correct.find(option => option.exerciseId === exercise.id).label);
  assert.equal(variety.length, 6);
  assert.ok(answers.filter(label => !/oficial/i.test(label)).length >= 3, 'ao menos 3 respostas sem "canal oficial"');
  assert.ok(answers.some(label => /responder normalmente|Digitar o código/.test(label)), 'há mensagem legítima');
  assert.ok(answers.some(label => /devolução|Avisar logo a família/.test(label)), 'há "e agora?"');
});

// Exercícios criados no painel: o texto montado por composeScenario precisa virar a tela certa no app.
const draft = (channel, senderMode, sender, extra = {}) => ({ channel, senderMode, sender, subject: '', message: 'Olá! Tudo bem? Preciso de um favor urgente. Me chama aqui.', ...extra });
const composed = (title, value) => presentExercise({ id: 'a5400000-0000-4000-8000-0000000000ff', moduleId: 'a5400000-0000-4000-8000-000000000004', title, scenario: composeScenario(value), question: 'O que fazer?', sortOrder: 0, options: [] }).scenario;
test('exercícios do painel aparecem no canal e com o remetente escolhidos', () => {
  const cases = [
    [draft('chat', 'unknown', ''), 'chat', 'Número desconhecido', undefined],
    [draft('chat', 'named', 'ana Paula'), 'chat', 'Ana Paula', 'Ana Paula, contato salvo no celular.'],
    [draft('chat', 'claims', 'sua filha'), 'chat', 'Filha', 'Um contato que diz ser sua filha.'],
    [draft('sms', 'unknown', ''), 'sms', 'Número desconhecido', undefined],
    [draft('sms', 'named', 'Banco Azul'), 'sms', 'Banco Azul', undefined],
    [draft('email', 'unknown', '', { subject: 'Sua conta será bloqueada' }), 'email', 'Remetente desconhecido', undefined],
    [draft('email', 'named', 'Loja Online', { subject: 'Pedido confirmado' }), 'email', 'Loja Online', undefined],
    [draft('call', 'unknown', ''), 'call', 'Número desconhecido', undefined],
    [draft('call', 'claims', 'da Central do Banco Azul'), 'call', 'Banco Azul', 'Quem liga é uma pessoa que diz ser da Central do Banco Azul.'],
  ];
  for (const [value, channel, sender, context] of cases) {
    // O título não cita o canal: a tela vem só do texto montado.
    const shown = composed('Exercício novo', value);
    assert.equal(shown.channel, channel, `${value.channel}/${value.senderMode}`);
    assert.equal(shown.kind === 'call', channel === 'call', `${value.channel}/${value.senderMode}`);
    assert.equal(shown.sender, sender, `${value.channel}/${value.senderMode}`);
    assert.equal(shown.context, context, `${value.channel}/${value.senderMode}`);
    assert.equal(shown.parts.join(' '), value.message, `${value.channel}/${value.senderMode}`);
  }
  assert.equal(composed('E-mail', draft('email', 'unknown', '', { subject: 'Pedido confirmado' })).subject, 'Pedido confirmado');
});
test('mensagem que cita uma ligação continua sendo mensagem', () => {
  assert.equal(composed('Ligação perdida', { ...draft('sms', 'unknown', ''), message: 'Você perdeu uma ligação do banco. Retorne agora.' }).kind, 'sms');
});
