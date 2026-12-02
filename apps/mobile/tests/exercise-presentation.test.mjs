import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { presentExercise } from '../src/services/apiTrainingService.ts';

// Reads titles/scenarios straight from the seeds, so new content is checked against the app's visual hints.
const seeds = ['educational_demo.sql', 'educational_expansion.sql']
  .map(name => readFileSync(resolve(import.meta.dirname, '../../../supabase/seeds', name), 'utf8')).join('\n');
const exercises = [...seeds.matchAll(/\('(a5400000-[0-9a-f-]+)', '(a5400000-[0-9a-f-]+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)'/g)]
  .map(([, id, moduleId, title, scenario, question]) => ({ id, moduleId, title, scenario, question, sortOrder: 0, options: [] }));
const kind = title => presentExercise(exercises.find(e => e.title === title)).scenario.kind;

test('as seeds trazem os 11 exercícios esperados', () => {
  assert.equal(exercises.length, 11);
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
