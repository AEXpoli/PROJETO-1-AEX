import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, describe, it } from 'node:test';

// Verifies the educational catalog itself: every seed file, applied over the real migrations.
const ROOT = resolve(import.meta.dirname, '../../../supabase');
const SEEDS = ['educational_demo.sql', 'educational_expansion.sql'];
const USER = '10000000-0000-4000-8000-000000000001';
const ORG = '20000000-0000-4000-8000-000000000001';
const MODULE_WHATSAPP_PIX = 'a5400000-0000-4000-8000-000000000003';
const ID = (n) => `30000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
let db;

const rows = async (sql, params) => (await db.query(sql, params)).rows;
const seed = async () => { for (const name of SEEDS) await db.exec(readFileSync(resolve(ROOT, 'seeds', name), 'utf8')); };
const exercises = () => rows(`select e.id, e.module_id, e.title, e.scenario, e.question, e.category, e.sort_order
  from public.exercises e join public.learning_modules m on m.id = e.module_id
  where e.status = 'published' and m.status = 'published' order by m.sort_order, e.sort_order`);
const options = (exercise) => rows('select id, option_text, is_correct, explanation, sort_order from public.exercise_options where exercise_id = $1 order by sort_order', [exercise]);
const record = async (exercise, option, n) => (await db.query('select public.aex_record_attempt($1,$2,$3,$4,null) as result', [USER, ID(n), exercise, option])).rows[0].result;

describe('Educational catalog: content quality and learning rules', () => {
  before(async () => {
    db = new PGlite();
    await db.exec('create schema auth; create table auth.users(id uuid primary key); create role anon; create role authenticated; create role service_role bypassrls;');
    for (const name of readdirSync(resolve(ROOT, 'migrations')).filter(name => name.endsWith('.sql')).sort()) {
      await db.exec(readFileSync(resolve(ROOT, 'migrations', name), 'utf8'));
    }
    await seed();
    await db.exec(`
      insert into auth.users values ('${USER}');
      insert into public.profiles(id,display_name) values ('${USER}','Participante fictício');
      insert into public.organizations(id,name) values ('${ORG}','Instituição fictícia');
      insert into public.organization_members(organization_id,user_id) values ('${ORG}','${USER}');
    `);
  });
  beforeEach(async () => { await db.exec('begin; set local role service_role'); });
  afterEach(async () => { await db.exec('rollback'); });
  after(async () => { await db.close(); });

  it('publishes 3 modules and 11 exercises, keeping the original module intact', async () => {
    const modules = await rows("select id, title, sort_order from public.learning_modules where status = 'published' order by sort_order");
    assert.deepEqual(modules.map(m => m.sort_order), [0, 1, 2]);
    assert.equal(modules[2].title, 'WhatsApp e Pix');
    const all = await exercises();
    assert.equal(all.length, 11);
    const original = all.filter(e => e.module_id === 'a5400000-0000-4000-8000-000000000001').map(e => e.title);
    assert.deepEqual(original, ['SMS suspeito', 'Links fraudulentos', 'Falsa central bancária']);
  });
  it('covers the requested themes: WhatsApp relative and Pix', async () => {
    const text = (await exercises()).filter(e => e.module_id === MODULE_WHATSAPP_PIX).map(e => `${e.title} ${e.scenario}`).join(' ');
    assert.match(text, /WhatsApp/);
    assert.match(text, /neto|filha/);
    assert.ok((text.match(/Pix/g) ?? []).length >= 5);
  });
  it('every exercise has a category, unique sort order and three options with exactly one correct', async () => {
    for (const exercise of await exercises()) {
      assert.ok(['phishing', 'social-engineering'].includes(exercise.category), exercise.title);
      const list = await options(exercise.id);
      assert.equal(list.length, 3, exercise.title);
      assert.equal(list.filter(o => o.is_correct).length, 1, exercise.title);
      assert.equal(new Set(list.map(o => o.sort_order)).size, 3, exercise.title);
      assert.equal(new Set(list.map(o => o.option_text)).size, 3, exercise.title);
    }
    const sortOrders = await rows("select module_id, count(*)::int as n, count(distinct sort_order)::int as d from public.exercises group by module_id");
    for (const row of sortOrders) assert.equal(row.n, row.d);
  });
  it('every option explains why, so feedback never comes back empty', async () => {
    for (const exercise of await exercises()) {
      for (const option of await options(exercise.id)) {
        assert.ok(option.explanation.trim().length >= 30, `${exercise.title}: ${option.option_text}`);
      }
    }
  });
  it('the correct answer is not always in the same position', async () => {
    const positions = new Set();
    for (const exercise of await exercises()) positions.add((await options(exercise.id)).findIndex(o => o.is_correct));
    assert.deepEqual([...positions].sort(), [0, 1, 2]);
  });
  it('content stays fictitious: every web address uses the reserved .invalid domain', async () => {
    const texts = [];
    for (const exercise of await exercises()) {
      texts.push(exercise.scenario, exercise.question, ...(await options(exercise.id)).flatMap(o => [o.option_text, o.explanation]));
    }
    for (const text of texts) {
      for (const url of text.match(/https?:\/\/[^\s]+/g) ?? []) assert.match(new URL(url.replace(/[.,;!]$/, '')).hostname, /\.invalid$/, url);
      for (const email of text.match(/[\w.-]+@[\w.-]+\.[a-z]+/gi) ?? []) assert.match(email, /\.invalid$/, email);
      assert.doesNotMatch(text, /\(\d{2}\)\s?\d{4,5}-?\d{4}/, 'no real-looking phone numbers');
    }
  });
  it('the seed is idempotent: running it again changes nothing', async () => {
    const before = await rows('select (select count(*)::int from public.exercises) e, (select count(*)::int from public.exercise_options) o, (select count(*)::int from public.learning_modules) m');
    await db.exec('reset role');
    await seed();
    await db.exec('set local role service_role');
    assert.deepEqual(await rows('select (select count(*)::int from public.exercises) e, (select count(*)::int from public.exercise_options) o, (select count(*)::int from public.learning_modules) m'), before);
  });
  it('new exercises are evaluated by the server and completing the WhatsApp/Pix module awards it', async () => {
    const list = (await exercises()).filter(e => e.module_id === MODULE_WHATSAPP_PIX);
    let n = 0;
    for (const exercise of list) {
      const correct = (await options(exercise.id)).find(o => o.is_correct);
      const result = await record(exercise.id, correct.id, ++n);
      assert.equal(result.correct, true);
      assert.equal(result.pointsAwarded, 10);
      assert.equal(result.correctLabel, correct.option_text);
    }
    const progress = (await rows('select completed_exercises, total_exercises, points, completed_at from public.learning_progress where participant_id = $1 and module_id = $2', [USER, MODULE_WHATSAPP_PIX]))[0];
    assert.equal(progress.completed_exercises, list.length);
    assert.equal(progress.total_exercises, list.length);
    assert.equal(progress.points, list.length * 10);
    assert.ok(progress.completed_at);
    const codes = (await rows('select a.code from public.user_achievements ua join public.achievements a on a.id = ua.achievement_id where ua.participant_id = $1 order by a.code', [USER])).map(r => r.code);
    assert.deepEqual(codes, ['first', 'module', 'phishing']);
  });
  it('a wrong answer returns the explanation of the chosen option and the correct label', async () => {
    const [exercise] = (await exercises()).filter(e => e.module_id === MODULE_WHATSAPP_PIX);
    const list = await options(exercise.id);
    const wrong = list.find(o => !o.is_correct);
    const result = await record(exercise.id, wrong.id, 99);
    assert.equal(result.correct, false);
    assert.equal(result.explanation, wrong.explanation);
    assert.equal(result.correctLabel, list.find(o => o.is_correct).option_text);
  });
});
