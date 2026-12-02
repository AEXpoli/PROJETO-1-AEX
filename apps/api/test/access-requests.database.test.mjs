import assert from 'node:assert/strict';
import { before, after, beforeEach, afterEach, describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const ADMIN = '11111111-1111-4111-8111-111111111111';
const USER = '22222222-2222-4222-8222-222222222222';
const MEMBER = '33333333-3333-4333-8333-333333333333';
const UNCONFIRMED = '44444444-4444-4444-8444-444444444444';
const OTHER_ADMIN = '55555555-5555-4555-8555-555555555555';
const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const MISSING = '99999999-9999-4999-8999-999999999999';
let db;

const one = async (sql, params) => (await db.query(sql, params)).rows[0].result;
const request = (user = USER, org = A) => one('select public.aex_request_access($1,$2) as result', [user, org]);
const options = (user = USER) => one('select public.aex_access_request_options($1) as result', [user]);
const list = (admin = ADMIN, org = A) => one('select public.aex_list_access_requests($1,$2) as result', [admin, org]);
const decide = (id, approve, admin = ADMIN, org = A) => one('select public.aex_decide_access_request($1,$2,$3,$4) as result', [admin, org, id, approve]);
async function reject(operation, code) {
  await db.exec('savepoint rejection');
  await assert.rejects(operation, error => error.code === code);
  await db.exec('rollback to savepoint rejection; release savepoint rejection');
}
const role = async (user = USER, org = A) => (await db.query('select role from public.organization_members where user_id = $1 and organization_id = $2', [user, org])).rows[0]?.role;

describe('Access requests: real PostgreSQL functions and permissions', () => {
  before(async () => {
    db = new PGlite();
    await db.exec('create schema auth; create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb); create role anon; create role authenticated; create role service_role bypassrls;');
    const root = resolve(import.meta.dirname, '../../../supabase/migrations');
    for (const name of ['20261111002325_aex_initial_schema_backend_only.sql', '20261202120000_aex_access_requests.sql']) await db.exec(readFileSync(resolve(root, name), 'utf8'));
    await db.exec(`
      insert into auth.users values
        ('${ADMIN}','admin@example.test',now(),'{}'), ('${USER}','Pessoa@Example.test',now(),'{"display_name":"  Maria Fictícia  "}'),
        ('${MEMBER}','member@example.test',now(),'{}'), ('${UNCONFIRMED}','late@example.test',null,'{}'),
        ('${OTHER_ADMIN}','other@example.test',now(),'{}');
      insert into public.organizations(id,name) values ('${A}','Instituição A'), ('${B}','Instituição B');
      insert into public.profiles(id,display_name) values ('${ADMIN}','Admin fictício'), ('${MEMBER}','Membro fictício'), ('${OTHER_ADMIN}','Outro admin');
      insert into public.organization_members(organization_id,user_id,role) values
        ('${A}','${ADMIN}','admin'), ('${A}','${MEMBER}','participant'), ('${B}','${OTHER_ADMIN}','admin');
    `);
  });
  after(async () => { await db.close(); });
  beforeEach(async () => { await db.exec('begin'); });
  afterEach(async () => { await db.exec('rollback'); });

  it('request uses the account name/email and is idempotent while pending', async () => {
    const first = await request();
    assert.equal(first.status, 'pending');
    assert.equal((await request()).id, first.id);
    const row = (await db.query('select display_name,email from public.access_requests where id = $1', [first.id])).rows[0];
    assert.deepEqual(row, { display_name: 'Maria Fictícia', email: 'pessoa@example.test' });
    const view = await options();
    assert.deepEqual(view.organizations.map(org => org.id), [A, B]);
    assert.equal(view.requests[0].organizationName, 'Instituição A');
  });
  it('options hide organizations the account already belongs to', async () => {
    assert.deepEqual((await options(MEMBER)).organizations.map(org => org.id), [B]);
  });
  it('approval atomically creates profile and participant membership', async () => {
    const { id } = await request();
    assert.equal((await list()).pending.length, 1);
    assert.equal((await decide(id, true)).status, 'approved');
    assert.equal(await role(), 'participant');
    const view = await list();
    assert.equal(view.pending.length, 0);
    assert.equal(view.recent[0].decidedBy, 'Admin fictício');
    await reject(() => decide(id, false), 'PT409');
    await reject(() => request(), '23505');
  });
  it('rejection grants nothing and slows down an immediate new request', async () => {
    const { id } = await request();
    assert.equal((await decide(id, false)).status, 'rejected');
    assert.equal(await role(), undefined);
    assert.equal(Number((await db.query('select count(*) as n from public.profiles where id = $1', [USER])).rows[0].n), 0);
    await reject(() => request(), 'PT429');
    await db.query("update public.access_requests set decided_at = now() - interval '2 hours', created_at = now() - interval '3 hours' where id = $1", [id]);
    assert.equal((await request()).status, 'pending');
  });
  it('only an admin of the same organization lists or decides', async () => {
    const { id } = await request();
    await reject(() => list(MEMBER), '42501');
    await reject(() => decide(id, true, MEMBER), '42501');
    await reject(() => list(OTHER_ADMIN), '42501');
    await reject(() => decide(id, true, OTHER_ADMIN, B), 'PT404');
    await reject(() => decide(id, true, OTHER_ADMIN), '42501');
    assert.equal(await role(), undefined);
  });
  it('approval never changes an existing role', async () => {
    const { id } = await request(ADMIN, B);
    await decide(id, true, OTHER_ADMIN, B);
    assert.equal(await role(ADMIN, B), 'participant');
    await db.query("insert into public.access_requests(organization_id,user_id,display_name,email) values ($1,$2,'X','x@example.test')", [A, OTHER_ADMIN]);
    await db.query("update public.organization_members set role = 'admin' where user_id = $1 and organization_id = $2", [ADMIN, B]);
    const pending = (await list(ADMIN, A)).pending.find(item => item.email === 'x@example.test');
    await db.query("insert into public.organization_members values ($1,$2,'admin')", [A, OTHER_ADMIN]);
    await decide(pending.id, true);
    assert.equal(await role(OTHER_ADMIN, A), 'admin');
  });
  it('unconfirmed accounts and unknown organizations cannot request', async () => {
    await reject(() => request(UNCONFIRMED), '42501');
    await reject(() => options(UNCONFIRMED), '42501');
    await reject(() => request(USER, MISSING), 'PT404');
    await reject(() => decide(MISSING, true), 'PT404');
  });
  it('table and functions are closed to public roles', async () => {
    for (const roleName of ['anon', 'authenticated']) {
      await db.exec(`savepoint r; set local role ${roleName}`);
      await assert.rejects(() => db.query('select * from public.access_requests'), error => error.code === '42501');
      await db.exec('rollback to savepoint r; release savepoint r');
      await db.exec(`savepoint r; set local role ${roleName}`);
      await assert.rejects(() => request(), error => error.code === '42501');
      await db.exec('rollback to savepoint r; release savepoint r');
    }
  });
});
