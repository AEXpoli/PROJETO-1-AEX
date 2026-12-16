import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { AppModule } from '../src/app.module';

const ADMIN = '59000000-0000-4000-8000-000000000001';
const ORG = '59000000-0000-4000-8000-000000000010';
const OTHER = '59000000-0000-4000-8000-000000000011';
describe('Administrative reporting: HTTP guards and real Supabase SDK', () => {
  let app: INestApplication<Server>;
  const originalEnv = process.env;
  let role: string; let authStatus: number; let rpcCode: string | null; let calls: URL[];
  beforeAll(async () => {
    process.env = { ...originalEnv, SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SECRET_KEY: 'sb_secret_test_only' };
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication<INestApplication<Server>>(); await app.init();
  });
  afterAll(async () => { await app.close(); process.env = originalEnv; });
  beforeEach(() => {
    role = 'admin'; authStatus = 200; rpcCode = null; calls = [];
    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = new URL(input instanceof Request ? input.url : input.toString()); calls.push(url);
      if (url.pathname === '/auth/v1/user') return Promise.resolve(Response.json(authStatus === 200 ? { id: ADMIN, aud: 'authenticated', is_anonymous: false,
        user_metadata: { role: 'admin', organization_id: OTHER } } : { message: 'private' }, { status: authStatus }));
      expect(new Headers(init?.headers).get('apikey')).toBe('sb_secret_test_only');
      if (url.pathname.endsWith('/organization_members')) {
        expect(url.searchParams.get('user_id')).toBe(`eq.${ADMIN}`);
        return Promise.resolve(Response.json(url.searchParams.get('organization_id') === `eq.${ORG}` ? [{ user_id: ADMIN, organization_id: ORG, role }] : []));
      }
      if (url.pathname.endsWith('/rpc/aex_admin_read')) {
        if (typeof init?.body !== 'string') throw new Error('Expected JSON request body');
        const inputBody: unknown = JSON.parse(init.body);
        expect(inputBody).toMatchObject({ p_admin_id: ADMIN, p_organization_id: ORG });
        if (rpcCode) return Promise.resolve(Response.json({ code: rpcCode, message: 'private SQL detail' }, { status: 400 }));
        if (inputBody && typeof inputBody === 'object' && 'p_resource' in inputBody && inputBody.p_resource === 'history') {
          expect(inputBody).toMatchObject({ p_page: 2, p_participant_id: ADMIN });
          return Promise.resolve(Response.json({ source: 'server', organizationId: ORG, entries: [], total: 0, page: 2, pageSize: 50 }));
        }
        return Promise.resolve(Response.json({ participants: [], modules: [], exercises: [], groups: [] }));
      }
      throw new Error('Unexpected request');
    });
  });
  afterEach(() => jest.restoreAllMocks());
  for (const endpoint of ['report','results']) {
    it(`${endpoint}: missing or invalid token never reaches reporting`, async () => {
      await request(app.getHttpServer()).get(`/organizations/${ORG}/admin/${endpoint}`).expect(401);
      expect(calls).toHaveLength(0);
      authStatus = 401;
      await request(app.getHttpServer()).get(`/organizations/${ORG}/admin/${endpoint}`).auth('invalid', { type: 'bearer' }).expect(401);
      expect(calls).toHaveLength(1);
    });
    it(`${endpoint}: participant cannot promote itself using metadata or query parameters`, async () => {
      role = 'participant';
      await request(app.getHttpServer()).get(`/organizations/${ORG}/admin/${endpoint}?role=admin`).auth('access', { type: 'bearer' }).expect(403);
      expect(calls.some(url => url.pathname.includes('/rpc/'))).toBe(false);
    });
    it(`${endpoint}: admin cannot query another organization`, async () => {
      await request(app.getHttpServer()).get(`/organizations/${OTHER}/admin/${endpoint}`).auth('access', { type: 'bearer' }).expect(403);
      expect(calls.some(url => url.pathname.includes('/rpc/'))).toBe(false);
    });
  }
  it('authorized empty report is validated and non-cacheable', async () => {
    const response = await request(app.getHttpServer()).get(`/organizations/${ORG}/admin/report`).auth('access', { type: 'bearer' }).expect(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toMatchObject({ source: 'server', organizationId: ORG, participants: [], metrics: { responses: 0, accuracy: null, completedActivities: 0 } });
  });
  it('validates and forwards history filters without accepting actor/organization overrides', async () => {
    await request(app.getHttpServer()).get(`/organizations/${ORG}/admin/results?participantId=${ADMIN}&page=2`).auth('access', { type: 'bearer' }).expect(200);
    for (const query of ['participantId=invalid','page=-1',`organizationId=${OTHER}`,'role=admin']) {
      const before = calls.filter(url => url.pathname.includes('/rpc/')).length;
      await request(app.getHttpServer()).get(`/organizations/${ORG}/admin/results?${query}`).auth('access', { type: 'bearer' }).expect(400);
      expect(calls.filter(url => url.pathname.includes('/rpc/')).length).toBe(before);
    }
  });
  it.each([['PT403',403],['PT404',404],['XX000',503]] as const)('database authorization/failures remain closed (%s)', async (code,status) => {
    rpcCode = code;
    const response = await request(app.getHttpServer()).get(`/organizations/${ORG}/admin/report`).auth('access', { type: 'bearer' }).expect(status);
    expect(response.text).not.toContain('private');
  });
});
