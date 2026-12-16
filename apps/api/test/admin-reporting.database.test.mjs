import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { before, after, beforeEach, afterEach, test } from 'node:test';
import ts from 'typescript';
import { Buffer } from 'node:buffer';
import { adminReportSchema, adminHistorySchema, adminSnapshotSchema } from '@aex/validation';

// API sources live in a CommonJS package. Compile this pure mapper in memory for
// the native Node/PGlite runner; the normal API typecheck still checks its types.
const mapperSource = readFileSync(new URL('../src/admin-reporting/build-report.ts', import.meta.url), 'utf8');
const mapper = ts.transpileModule(mapperSource, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { buildAdminReport } = await import(`data:text/javascript;base64,${Buffer.from(mapper).toString('base64')}`);

const id = n => `59000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ADMIN = id(1), OTHER_ADMIN = id(2), U1 = id(3), U2 = id(4), SHARED = id(5), PENDING = id(6), A = id(10), B = id(11);
const MODULE = 'a5400000-0000-4000-8000-000000000001';
const E = [101, 102, 103].map(n => `a5400000-0000-4000-8000-000000000${n}`);
const O = [201, 202, 203, 204, 205, 206, 207, 208, 209].map(n => `a5400000-0000-4000-8000-000000000${n}`);
let db, sequence = 100;
const read = async (resource = 'report', organization = A, user = ADMIN, participant = null, exercise = null, page = 1) =>
  (await db.query('select public.aex_admin_read($1,$2,$3,$4,$5,$6) as data', [user, organization, resource, participant, exercise, page])).rows[0].data;
const record = async (user = U1, exercise = E[0], option = O[0], assignment = null) =>
  (await db.query('select public.aex_record_attempt($1,$2,$3,$4,$5) as data', [user, id(sequence++), exercise, option, assignment])).rows[0].data;
const report = async () => adminReportSchema.parse(buildAdminReport(adminSnapshotSchema.parse(await read()), A));
async function rejects(operation, code) {
  await db.exec('savepoint expected_error');
  await assert.rejects(operation, error => error.code === code);
  await db.exec('rollback to savepoint expected_error; release savepoint expected_error');
}

before(async () => {
  db = new PGlite();
  await db.exec('create schema auth; create table auth.users(id uuid primary key); create role anon; create role authenticated; create role service_role bypassrls;');
  const root = resolve(import.meta.dirname, '../../../supabase');
  for (const name of readdirSync(resolve(root, 'migrations')).filter(name => name.endsWith('.sql')).sort()) await db.exec(readFileSync(resolve(root, 'migrations', name), 'utf8'));
  await db.exec(readFileSync(resolve(root, 'seeds/educational_demo.sql'), 'utf8'));
  await db.exec(`
    insert into auth.users values ${[ADMIN, OTHER_ADMIN, U1, U2, SHARED, PENDING].map(user => `('${user}')`).join(',')};
    insert into public.profiles(id,display_name) values ('${ADMIN}','Admin A'),('${OTHER_ADMIN}','Admin B'),('${U1}','Pessoa A'),('${U2}','Pessoa B'),('${SHARED}','Pessoa compartilhada'),('${PENDING}','Sem respostas');
    insert into public.organizations(id,name) values ('${A}','Organização A'),('${B}','Organização B');
    insert into public.organization_members(organization_id,user_id,role) values
      ('${A}','${ADMIN}','admin'),('${B}','${OTHER_ADMIN}','admin'),('${A}','${U1}','participant'),('${B}','${U2}','participant'),
      ('${A}','${SHARED}','participant'),('${B}','${SHARED}','participant'),('${A}','${PENDING}','participant');
    insert into public.campaigns(id,organization_id,module_id,title,status,created_by) values
      ('${id(20)}','${A}','${MODULE}','Campanha A','active','${ADMIN}'),('${id(21)}','${B}','${MODULE}','Campanha B','active','${OTHER_ADMIN}');
    insert into public.campaign_assignments(id,campaign_id,organization_id,participant_id) values
      ('${id(30)}','${id(20)}','${A}','${SHARED}'),('${id(31)}','${id(21)}','${B}','${SHARED}');
  `);
});
beforeEach(async () => { await db.exec('begin; set local role service_role'); });
afterEach(async () => { await db.exec('rollback'); });
after(async () => { await db.close(); });

test('totais reais conciliam repetições, acertos, erros, conclusões e módulos sem pontuação inventada', async () => {
  await record(); await record(U1, E[0], O[1]); await record(U1, E[1], O[3]);
  const data = await report();
  assert.deepEqual(data.metrics, { participants: 3, active: 1, completed: 0, simulations: 3, completedActivities: 2, responses: 3, correct: 1, incorrect: 2, accuracy: 33.3 });
  assert.equal(data.participants.find(row => row.id === U1).summary.completed, 2);
  assert.deepEqual(Object.keys(data.participants.find(row => row.id === U1).summary).sort(), ['completed','isComplete','total']);
  assert.equal(data.participants.find(row => row.id === PENDING).accuracy, null);
  assert.equal(data.modules[0].completedActivities, 2);
  assert.equal(data.modules[0].metrics.responses, 3);
  assert.equal(data.exercises.reduce((sum, row) => sum + row.metrics.responses, 0), data.metrics.responses);
  assert.equal(JSON.stringify(data).includes('correctLabel'), false);
  assert.equal(JSON.stringify(data.exercises).includes('is_correct'), false);
});

test('prática livre de vínculo único é visível só à instituição desse participante', async () => {
  await record(); await record(U2);
  assert.deepEqual((await read()).groups.map(row => row.participantId), [U1]);
  assert.deepEqual((await read('report', B, OTHER_ADMIN)).groups.map(row => row.participantId), [U2]);
  await rejects(() => read('history', A, ADMIN, U2), 'PT404');
});

test('múltiplos vínculos excluem prática livre e campanhas continuam na origem, sem modificar histórico', async () => {
  await record(SHARED); await record(SHARED, E[0], O[1], id(30)); await record(SHARED, E[0], O[1], id(31));
  const before = (await db.query('select to_jsonb(a) as data from public.exercise_attempts a order by id')).rows;
  for (const [org, admin] of [[A, ADMIN], [B, OTHER_ADMIN]]) {
    const data = await read('report', org, admin);
    assert.equal(data.groups.length, 1); assert.equal(data.groups[0].responses, 1);
    const history = adminHistorySchema.parse(await read('history', org, admin));
    assert.equal(history.total, 1); assert.equal(history.entries[0].participantId, SHARED);
  }
  assert.deepEqual((await db.query('select to_jsonb(a) as data from public.exercise_attempts a order by id')).rows, before);
});

test('vínculo revogado ou convertido em admin deixa de expor participante e prática livre', async () => {
  await record();
  await db.exec('reset role');
  await db.query('delete from public.organization_members where user_id=$1', [U1]);
  await db.exec('set local role service_role');
  assert.equal((await read()).groups.length, 0);
  assert.equal((await read('history')).entries.length, 0);
});

test('RPC verifica o emissor, rejeita participante e administrador de outra organização', async () => {
  await rejects(() => read('report', A, U1), 'PT403');
  await rejects(() => read('report', B, ADMIN), 'PT403');
  await rejects(() => read('report', A, id(999)), 'PT403');
});

test('sem respostas e sem participantes retorna listas vazias e percentual nulo', async () => {
  const empty = await report(); assert.equal(empty.metrics.accuracy, null); assert.equal(empty.metrics.completedActivities, 0);
  assert.ok(empty.participants.every(row => row.status === 'pending'));
  await db.exec('reset role'); await db.query('delete from public.campaign_assignments');
  await db.query("delete from public.organization_members where organization_id=$1 and role='participant'", [A]);
  await db.exec('set local role service_role');
  assert.deepEqual((await report()).participants, []); assert.equal((await read('history')).total, 0);
});

test('histórico filtra por exercício e participante e mantém paginação estável sem truncar agregados em 1000 linhas', async () => {
  await db.query(`insert into public.exercise_attempts(participant_id,exercise_id,selected_option_id,is_correct,answered_at)
    select $1,$2,$3,true,'2026-11-20T12:00:00Z' from generate_series(1,1051)`, [U1,E[0],O[1]]);
  assert.equal((await report()).metrics.responses, 1051);
  assert.equal((await report()).metrics.completedActivities, 1);
  const first = adminHistorySchema.parse(await read('history', A, ADMIN, U1, E[0], 1));
  const second = adminHistorySchema.parse(await read('history', A, ADMIN, U1, E[0], 2));
  assert.equal(first.total, 1051); assert.equal(first.entries.length, 50); assert.equal(second.entries.length, 50);
  assert.equal(new Set([...first.entries,...second.entries].map(row => row.id)).size, 100);
  assert.equal((await read('history', A, ADMIN, U1, E[1])).total, 0);
  assert.equal((await read('history', A, ADMIN, U1, E[0], 22)).entries.length, 1);
});

test('conteúdo arquivado preserva histórico local e não revela exercícios privados de outra instituição', async () => {
  await record(); await record(U2, E[1], O[3]);
  await db.exec('reset role');
  await db.query("update public.exercises set status='archived' where id=any($1::uuid[])", [[E[0],E[1]]]);
  await db.exec('set local role service_role');
  const data = await report();
  assert.ok(data.exercises.some(row => row.exercise.id === E[0] && !row.exercise.available));
  assert.ok(!data.exercises.some(row => row.exercise.id === E[1]));
  assert.equal(data.metrics.responses, 1);
});

test('função não é privilegiada nem executável por clientes públicos; RLS e grants permanecem restritos', async () => {
  const result = await db.query(`select p.prosecdef,
    has_function_privilege('anon',p.oid,'EXECUTE') as anon,
    has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated
    from pg_proc p where proname='aex_admin_read'`);
  assert.deepEqual(result.rows, [{ prosecdef: false, anon: false, authenticated: false }]);
  for (const table of ['profiles','organization_members','exercise_attempts','learning_progress']) {
    assert.equal((await db.query('select relrowsecurity from pg_class where oid=$1::regclass', [`public.${table}`])).rows[0].relrowsecurity, true);
    assert.equal((await db.query("select has_table_privilege('authenticated',$1,'SELECT') as allowed", [`public.${table}`])).rows[0].allowed, false);
  }
  await db.exec('reset role; set local role authenticated');
  await rejects(() => read(), '42501');
});
