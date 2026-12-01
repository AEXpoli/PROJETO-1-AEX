import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { AppModule } from '../src/app.module';

const USER = '10000000-0000-4000-8000-000000000001';
const ORG = '20000000-0000-4000-8000-000000000001';
const EXERCISE = 'a5400000-0000-4000-8000-000000000101';
const OPTION = 'a5400000-0000-4000-8000-000000000202';
const path = `/organizations/${ORG}/admin/report`;
const report = {
  source: 'server',
  participants: [
    {
      id: USER,
      name: 'Ana',
      group: 'Turma Centro',
      responses: 1,
      correct: 1,
      incorrect: 0,
      accuracy: 100,
      summary: {
        total: 1,
        completed: 1,
        correct: 1,
        reviewed: 0,
        points: 10,
        isComplete: true,
        exerciseStats: [{ exerciseId: EXERCISE, attempts: 1, correct: 1, incorrect: 0 }],
      },
      status: 'completed',
    },
  ],
  exercises: [
    {
      exercise: {
        id: EXERCISE,
        moduleId: ORG,
        title: 'SMS suspeito',
        category: 'phishing',
        scenario: 'Mensagem fictícia.',
        question: 'O que fazer?',
        options: [{ id: OPTION, label: 'Conferir' }],
      },
      metrics: { responses: 1, correct: 1, incorrect: 0, accuracy: 100 },
      participants: 1,
    },
  ],
  metrics: {
    responses: 1,
    correct: 1,
    incorrect: 0,
    accuracy: 100,
    participants: 1,
    active: 1,
    completed: 1,
    simulations: 1,
  },
};

describe('GET /organizations/:organizationId/admin/report', () => {
  let app: INestApplication<Server>;
  const originalEnv = process.env;
  let role: 'admin' | 'participant' | null;
  let rpcCalls: { path: string; body: unknown }[];
  let rpcCode: string | undefined;
  let rpcResult: unknown;

  beforeAll(async () => {
    process.env = {
      ...originalEnv,
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_SECRET_KEY: 'sb_secret_test_only',
    };
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication<INestApplication<Server>>();
    await app.init();
  });
  afterAll(async () => {
    await app.close();
    process.env = originalEnv;
  });
  beforeEach(() => {
    role = 'admin';
    rpcCalls = [];
    rpcCode = undefined;
    rpcResult = report;
    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = new URL(input instanceof Request ? input.url : input.toString());
      if (url.pathname === '/auth/v1/user') {
        return Promise.resolve(Response.json({ id: USER, is_anonymous: false }));
      }
      if (url.pathname.endsWith('/organization_members')) {
        expect(url.searchParams.get('user_id')).toBe(`eq.${USER}`);
        expect(url.searchParams.get('organization_id')).toBe(`eq.${ORG}`);
        return Promise.resolve(
          Response.json(role ? [{ user_id: USER, organization_id: ORG, role }] : []),
        );
      }
      expect(url.pathname).toBe('/rest/v1/rpc/aex_admin_report');
      const payload: unknown = JSON.parse(typeof init?.body === 'string' ? init.body : '{}');
      rpcCalls.push({ path: url.pathname, body: payload });
      if (rpcCode) {
        return Promise.resolve(
          Response.json({ code: rpcCode, message: 'SECRET_DATABASE_DETAILS' }, { status: 400 }),
        );
      }
      return Promise.resolve(Response.json(rpcResult));
    });
  });
  afterEach(() => jest.restoreAllMocks());

  const get = (target = path) =>
    request(app.getHttpServer()).get(target).auth('token', { type: 'bearer' });

  it('exige token', async () => {
    await request(app.getHttpServer()).get(path).expect(401);
    expect(rpcCalls).toHaveLength(0);
  });

  it.each([['participant' as const], [null]])('nega acesso para papel %s', async (value) => {
    role = value;
    await get().expect(403);
    expect(rpcCalls).toHaveLength(0);
  });

  it('valida o UUID da organização antes de consultar', async () => {
    await get('/organizations/nao-uuid/admin/report').expect(400);
    expect(rpcCalls).toHaveLength(0);
  });

  it('devolve o relatório validado da organização autorizada', async () => {
    await get().expect('Cache-Control', 'no-store').expect(200, report);
    expect(rpcCalls).toEqual([
      { path: '/rest/v1/rpc/aex_admin_report', body: { p_organization_id: ORG } },
    ]);
  });

  it('rejeita resposta fora do contrato (ex.: gabarito vazado)', async () => {
    const leaked = structuredClone(report);
    Object.assign(leaked.exercises[0]!.exercise.options[0]!, { isCorrect: true });
    rpcResult = leaked;
    const response = await get().expect(500);
    expect(JSON.stringify(response.body)).not.toContain('isCorrect');
  });

  it.each([
    ['PT404', 404],
    ['XX000', 503],
  ])('traduz o erro %s sem expor detalhes', async (code, status) => {
    rpcCode = code;
    const response = await get().expect(status);
    expect(JSON.stringify(response.body)).not.toContain('SECRET');
  });
});
