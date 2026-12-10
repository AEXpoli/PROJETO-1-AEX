import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { AdminContentModule } from '../src/admin-content/admin-content.module';

const USER = '11111111-1111-4111-8111-111111111111';
const ORG = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const MODULE = 'a5400000-0000-4000-8000-000000000004';
const EXERCISE = '55555555-5555-4555-8555-555555555555';

const draft = {
  moduleId: MODULE,
  title: '  Neto pedindo Pix  ',
  channel: 'chat',
  senderMode: 'claims',
  sender: 'seu neto',
  subject: 'ignorado fora do e-mail',
  message: 'Vó, troquei de número. Preciso de um Pix urgente, depois te explico.',
  question: 'O que você deve fazer?',
  options: [
    { text: 'Fazer o Pix na hora', level: 'wrong', explanation: 'Golpistas usam a pressa para impedir a confirmação.' },
    { text: 'Ligar para o número antigo do neto', level: 'ideal', explanation: 'Confirmar pelo contato conhecido é o caminho mais seguro.' },
    { text: 'Perguntar algo que só ele sabe', level: 'partial', explanation: 'Ajuda, mas a pessoa pode ter dados seus. Confirme pelo número antigo.' },
  ],
};

interface Call { method: string; path: string; query: string; body: unknown }

describe('Admin exercise authoring with real authentication guards', () => {
  let app: INestApplication<Server>;
  const originalEnv = process.env;
  let role: string;
  let failOn: string;
  let moduleRows: unknown[];
  let patchRows: unknown[];
  let calls: Call[];
  beforeAll(async () => {
    process.env = { ...originalEnv, SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SECRET_KEY: 'sb_secret_test_only' };
    const module = await Test.createTestingModule({ imports: [AdminContentModule] }).compile();
    app = module.createNestApplication<INestApplication<Server>>(); await app.init();
  });
  afterAll(async () => { await app.close(); process.env = originalEnv; });
  beforeEach(() => {
    role = 'admin'; failOn = ''; moduleRows = [{ id: MODULE }]; patchRows = [{ id: EXERCISE }]; calls = [];
    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = new URL(input instanceof Request ? input.url : input.toString());
      const method = init?.method ?? 'GET';
      const body: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
      calls.push({ method, path: url.pathname, query: url.search, body });
      if (failOn === `${method} ${url.pathname}`) return Promise.resolve(Response.json({ code: 'XX000', message: 'private SQL detail' }, { status: 500 }));
      if (url.pathname === '/auth/v1/user') return Promise.resolve(Response.json({ id: USER, aud: 'authenticated', role: 'authenticated' }));
      if (url.pathname.endsWith('/organization_members')) return Promise.resolve(Response.json(role === 'none' ? [] : [{ user_id: USER, organization_id: ORG, role }]));
      if (url.pathname.endsWith('/learning_modules')) return Promise.resolve(Response.json(moduleRows));
      if (url.pathname.endsWith('/exercises') && method === 'GET') return Promise.resolve(Response.json([{ sort_order: 4 }]));
      // .single() pede um objeto (Accept: application/vnd.pgrst.object+json).
      if (url.pathname.endsWith('/exercises') && method === 'POST') return Promise.resolve(Response.json({ id: EXERCISE }, { status: 201 }));
      if (url.pathname.endsWith('/exercises') && method === 'PATCH') return Promise.resolve(Response.json(patchRows));
      if (url.pathname.endsWith('/exercises') && method === 'DELETE') return Promise.resolve(new Response(null, { status: 204 }));
      if (url.pathname.endsWith('/exercise_options') && method === 'POST') return Promise.resolve(new Response(null, { status: 201 }));
      throw new Error(`Unexpected HTTP ${method} ${url.pathname}`);
    });
  });
  afterEach(() => jest.restoreAllMocks());
  const http = () => request(app.getHttpServer());
  const base = `/organizations/${ORG}/admin/exercises`;
  const find = (method: string, table: string) => calls.filter(call => call.method === method && call.path.endsWith(`/${table}`));

  it('requires an authenticated administrator', async () => {
    await http().post(base).send(draft).expect(401);
    await http().post(`${base}/${EXERCISE}/archive`).expect(401);
    expect(calls).toHaveLength(0);
    role = 'participant';
    await http().post(base).auth('t', { type: 'bearer' }).send(draft).expect(403);
    expect(find('POST', 'exercises')).toHaveLength(0);
  });

  it('creates a draft, adds the options and only then publishes it', async () => {
    const response = await http().post(base).auth('t', { type: 'bearer' }).send(draft).expect(201);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toEqual({ id: EXERCISE, moduleId: MODULE, title: 'Neto pedindo Pix' });
    const writes = calls.filter(call => call.method !== 'GET' && call.path.includes('/rest/'));
    expect(writes.map(call => `${call.method} ${call.path.split('/').pop() ?? ''}`)).toEqual(['POST exercises', 'POST exercise_options', 'PATCH exercises']);
    expect(writes[0]?.body).toEqual({
      module_id: MODULE, title: 'Neto pedindo Pix', question: 'O que você deve fazer?', sort_order: 5, status: 'draft', category: 'phishing',
      scenario: 'Mensagem fictícia no WhatsApp, de um contato que diz ser seu neto: Vó, troquei de número. Preciso de um Pix urgente, depois te explico.',
    });
    expect(writes[1]?.body).toEqual([
      { exercise_id: EXERCISE, option_text: 'Fazer o Pix na hora', is_correct: false, explanation: draft.options[0]?.explanation, sort_order: 0 },
      { exercise_id: EXERCISE, option_text: 'Ligar para o número antigo do neto', is_correct: true, explanation: draft.options[1]?.explanation, sort_order: 1 },
      { exercise_id: EXERCISE, option_text: 'Perguntar algo que só ele sabe', is_correct: false, explanation: draft.options[2]?.explanation, sort_order: 2 },
    ]);
    expect(writes[2]?.body).toEqual({ status: 'published' });
    expect(writes[2]?.query).toContain('status=eq.draft');
  });

  it('marks calls as social engineering', async () => {
    await http().post(base).auth('t', { type: 'bearer' }).send({ ...draft, channel: 'call', sender: 'da Central do Banco Azul' }).expect(201);
    const insert = find('POST', 'exercises')[0]?.body as { category: string; scenario: string };
    expect(insert.category).toBe('social-engineering');
    expect(insert.scenario).toMatch(/^Ligação fictícia de uma pessoa que diz ser da Central do Banco Azul: /);
  });

  it('rejects an incomplete draft before touching the database and lists the problems', async () => {
    const response = await http().post(base).auth('t', { type: 'bearer' })
      .send({ ...draft, options: draft.options.map(option => ({ ...option, level: 'wrong' })) }).expect(400);
    expect(response.body).toMatchObject({ message: 'Exercício incompleto.', issues: [{ path: 'options', message: 'Marque qual alternativa é a ideal.' }] });
    await http().post(base).auth('t', { type: 'bearer' }).send({ ...draft, is_correct: true }).expect(400);
    await http().post(base).auth('t', { type: 'bearer' }).send({ ...draft, channel: 'sms', senderMode: 'claims' }).expect(400);
    expect(find('POST', 'exercises')).toHaveLength(0);
  });

  it('refuses unpublished modules', async () => {
    moduleRows = [];
    await http().post(base).auth('t', { type: 'bearer' }).send(draft).expect(404);
    expect(find('POST', 'exercises')).toHaveLength(0);
  });

  it('deletes the draft when the options cannot be saved, without leaking SQL details', async () => {
    failOn = 'POST /rest/v1/exercise_options';
    const response = await http().post(base).auth('t', { type: 'bearer' }).send(draft).expect(503);
    expect(JSON.stringify(response.body)).not.toContain('private');
    expect(find('DELETE', 'exercises')).toHaveLength(1);
    expect(find('DELETE', 'exercises')[0]?.query).toContain('status=eq.draft');
    expect(find('PATCH', 'exercises')).toHaveLength(0);
  });

  it('deletes the draft when publishing fails', async () => {
    patchRows = [];
    await http().post(base).auth('t', { type: 'bearer' }).send(draft).expect(503);
    expect(find('DELETE', 'exercises')).toHaveLength(1);
  });

  it('archives a published exercise only once', async () => {
    const response = await http().post(`${base}/${EXERCISE}/archive`).auth('t', { type: 'bearer' }).expect(200);
    expect(response.body).toEqual({ id: EXERCISE, status: 'archived' });
    expect(find('PATCH', 'exercises')[0]?.body).toEqual({ status: 'archived' });
    expect(find('PATCH', 'exercises')[0]?.query).toContain('status=eq.published');
    patchRows = [];
    await http().post(`${base}/${EXERCISE}/archive`).auth('t', { type: 'bearer' }).expect(404);
    await http().post(`${base}/not-a-uuid/archive`).auth('t', { type: 'bearer' }).expect(400);
  });
});
