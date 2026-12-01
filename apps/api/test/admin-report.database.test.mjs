import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, describe, it } from 'node:test';

const ANA = '10000000-0000-4000-8000-000000000001';
const BETO = '10000000-0000-4000-8000-000000000002';
const ADMIN = '10000000-0000-4000-8000-000000000003';
const OUTRA = '10000000-0000-4000-8000-000000000004';
const CAIO = '10000000-0000-4000-8000-000000000005';
const ORG1 = '20000000-0000-4000-8000-000000000001';
const ORG2 = '20000000-0000-4000-8000-000000000002';
const E = [101, 102, 103].map((n) => `a5400000-0000-4000-8000-000000000${n}`);
// Alternativas do seed: os índices 1, 5 e 7 são as corretas de cada exercício.
const O = [201, 202, 203, 204, 205, 206, 207, 208, 209].map(
  (n) => `a5400000-0000-4000-8000-000000000${n}`,
);
let sequence = 0;
let db;

async function answer(user, exercise, option) {
  sequence += 1;
  const id = `30000000-0000-4000-8000-${String(sequence).padStart(12, '0')}`;
  await db.query('select public.aex_record_attempt($1,$2,$3,$4)', [user, id, exercise, option]);
}
async function report(organization = ORG1) {
  return (await db.query('select public.aex_admin_report($1) as result', [organization])).rows[0]
    .result;
}
async function rejected(operation, code) {
  await db.exec('savepoint rejection');
  await assert.rejects(operation, (error) => error.code === code);
  await db.exec('rollback to savepoint rejection; release savepoint rejection');
}

describe('aex_admin_report', () => {
  before(async () => {
    db = new PGlite();
    await db.exec(
      'create schema auth; create table auth.users(id uuid primary key); create role anon; create role authenticated; create role service_role bypassrls;',
    );
    const root = resolve(import.meta.dirname, '../../../supabase');
    for (const name of readdirSync(resolve(root, 'migrations'))
      .filter((name) => name.endsWith('.sql'))
      .sort()) {
      await db.exec(readFileSync(resolve(root, 'migrations', name), 'utf8'));
    }
    await db.exec(readFileSync(resolve(root, 'seeds/educational_demo.sql'), 'utf8'));
    await db.exec(`
      insert into auth.users values ('${ANA}'), ('${BETO}'), ('${ADMIN}'), ('${OUTRA}'), ('${CAIO}');
      insert into public.profiles(id,display_name) values
        ('${ANA}','Ana'), ('${BETO}','Beto'), ('${ADMIN}','Admin'), ('${OUTRA}','Outra org'), ('${CAIO}','Caio');
      insert into public.organizations(id,name) values ('${ORG1}','Turma Centro'), ('${ORG2}','Turma Norte');
      insert into public.organization_members(organization_id,user_id,role) values
        ('${ORG1}','${ANA}','participant'), ('${ORG1}','${BETO}','participant'), ('${ORG1}','${CAIO}','participant'),
        ('${ORG1}','${ADMIN}','admin'), ('${ORG2}','${OUTRA}','participant');
    `);
  });
  beforeEach(async () => {
    await db.exec('begin; set local role service_role');
  });
  afterEach(async () => {
    await db.exec('rollback');
  });
  after(async () => {
    await db.close();
  });

  it('relatório vazio lista participantes e catálogo sem dividir por zero', async () => {
    const result = await report();
    assert.equal(result.source, 'server');
    assert.deepEqual(result.metrics, {
      responses: 0,
      correct: 0,
      incorrect: 0,
      accuracy: null,
      participants: 3,
      active: 0,
      completed: 0,
      simulations: 3,
    });
    assert.deepEqual(
      result.participants.map((row) => [row.name, row.group, row.status]),
      [
        ['Ana', 'Turma Centro', 'pending'],
        ['Beto', 'Turma Centro', 'pending'],
        ['Caio', 'Turma Centro', 'pending'],
      ],
    );
    assert.deepEqual(
      result.exercises.map((row) => row.exercise.id),
      E,
    );
    assert.equal(result.exercises[0].metrics.accuracy, null);
  });

  it('agrega respostas, repetições e primeiras conclusões', async () => {
    await answer(ANA, E[0], O[0]); // erro
    await answer(ANA, E[0], O[1]); // repetição correta: não muda a primeira conclusão
    await answer(ANA, E[1], O[5]);
    await answer(ANA, E[2], O[7]);
    await answer(BETO, E[0], O[1]);
    await answer(OUTRA, E[0], O[0]); // outra organização: fora do relatório

    const result = await report();
    assert.deepEqual(result.metrics, {
      responses: 5,
      correct: 4,
      incorrect: 1,
      accuracy: 80,
      participants: 3,
      active: 2,
      completed: 1,
      simulations: 3,
    });
    const [ana, beto, caio] = result.participants;
    assert.equal(ana.status, 'completed');
    assert.deepEqual(
      { responses: ana.responses, correct: ana.correct, accuracy: ana.accuracy },
      { responses: 4, correct: 3, accuracy: 75 },
    );
    assert.deepEqual(
      {
        completed: ana.summary.completed,
        correct: ana.summary.correct,
        reviewed: ana.summary.reviewed,
        points: ana.summary.points,
        isComplete: ana.summary.isComplete,
      },
      { completed: 3, correct: 2, reviewed: 1, points: 30, isComplete: true },
    );
    assert.deepEqual(ana.summary.exerciseStats[0], {
      exerciseId: E[0],
      attempts: 2,
      correct: 1,
      incorrect: 1,
    });
    assert.equal(beto.status, 'started');
    assert.equal(caio.status, 'pending');
    assert.deepEqual(result.exercises[0].metrics, {
      responses: 3,
      correct: 2,
      incorrect: 1,
      accuracy: 66.7,
    });
    assert.equal(result.exercises[0].participants, 2);
    for (const key of ['responses', 'correct', 'incorrect']) {
      assert.equal(
        result.exercises.reduce((total, row) => total + row.metrics[key], 0),
        result.metrics[key],
      );
    }
  });

  it('não expõe gabarito, explicações nem administradores', async () => {
    await answer(ANA, E[0], O[1]);
    const result = await report();
    const raw = JSON.stringify(result);
    assert.ok(
      !raw.includes('is_correct') && !raw.includes('isCorrect') && !raw.includes('explanation'),
    );
    assert.deepEqual(Object.keys(result.exercises[0].exercise.options[0]).sort(), ['id', 'label']);
    assert.ok(!result.participants.some((row) => row.id === ADMIN));
  });

  it('mantém no relatório exercícios arquivados que já foram respondidos', async () => {
    await answer(ANA, E[0], O[1]);
    await db.exec(
      `update public.exercises set status='archived' where id in ('${E[0]}','${E[1]}')`,
    );
    const result = await report();
    assert.deepEqual(
      result.exercises.map((row) => row.exercise.id),
      [E[0], E[2]],
    );
    assert.equal(result.metrics.simulations, 2);
  });

  it('isola organizações e rejeita organização inexistente', async () => {
    await answer(ANA, E[0], O[1]);
    const other = await report(ORG2);
    assert.deepEqual(
      other.participants.map((row) => row.name),
      ['Outra org'],
    );
    assert.equal(other.metrics.responses, 0);
    await rejected(() => report('20000000-0000-4000-8000-000000000999'), 'PT404');
  });

  it('não pode ser executada pelas roles públicas', async () => {
    await db.exec('reset role; set local role authenticated');
    await rejected(() => report(), '42501');
  });
});
