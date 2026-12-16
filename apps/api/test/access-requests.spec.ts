import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { AccessRequestsModule } from '../src/access-requests/access-requests.module';

const USER = '11111111-1111-4111-8111-111111111111';
const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const REQ = '44444444-4444-4444-8444-444444444444';
const NOW = '2026-12-02T12:00:00+00:00';

describe('Access request HTTP endpoints with real authentication guards', () => {
  let app: INestApplication<Server>;
  const originalEnv = process.env;
  let role: string;
  let rpcError: string;
  let rpcBody: unknown;
  let calls: { path: string; body: Record<string, unknown> }[];
  beforeAll(async () => {
    process.env = { ...originalEnv, SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SECRET_KEY: 'sb_secret_test_only' };
    const module = await Test.createTestingModule({ imports: [AccessRequestsModule] }).compile();
    app = module.createNestApplication<INestApplication<Server>>(); await app.init();
  });
  afterAll(async () => { await app.close(); process.env = originalEnv; });
  beforeEach(() => {
    role = 'admin'; rpcError = ''; rpcBody = undefined; calls = [];
    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = new URL(input instanceof Request ? input.url : input.toString());
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) as Record<string, unknown> : {};
      calls.push({ path: url.pathname, body });
      if (url.pathname === '/auth/v1/user') return Promise.resolve(Response.json({ id: USER, aud: 'authenticated', role: 'authenticated' }));
      if (url.pathname.endsWith('/organization_members')) return Promise.resolve(Response.json(url.searchParams.get('organization_id') === `eq.${B}` || role === 'none' ? [] : [{ user_id: USER, organization_id: A, role }]));
      if (url.pathname.includes('/rpc/')) {
        if (rpcError) return Promise.resolve(Response.json({ code: rpcError, message: 'private SQL detail' }, { status: 400 }));
        if (rpcBody !== undefined) return Promise.resolve(Response.json(rpcBody));
        if (url.pathname.endsWith('aex_access_request_options')) return Promise.resolve(Response.json({ organizations: [{ id: A, name: 'Instituição A' }], requests: [] }));
        if (url.pathname.endsWith('aex_request_access')) return Promise.resolve(Response.json({ id: REQ, organizationId: A, status: 'pending', createdAt: NOW }));
        if (url.pathname.endsWith('aex_list_access_requests')) return Promise.resolve(Response.json({ pending: [{ id: REQ, name: 'Maria', email: 'maria@example.test', status: 'pending', createdAt: NOW, decidedAt: null, decidedBy: null }], recent: [] }));
        if (url.pathname.endsWith('aex_decide_access_request')) return Promise.resolve(Response.json({ id: REQ, status: body.p_approve ? 'approved' : 'rejected', decidedAt: NOW }));
      }
      throw new Error('Unexpected HTTP path');
    });
  });
  afterEach(() => jest.restoreAllMocks());
  const http = () => request(app.getHttpServer());
  const rpc = (name: string) => calls.find(call => call.path.endsWith(name))?.body;

  it('requires a token on every route', async () => {
    await http().get('/me/access-requests').expect(401);
    await http().post('/me/access-requests').send({ organizationId: A }).expect(401);
    await http().get(`/organizations/${A}/access-requests`).expect(401);
    await http().post(`/organizations/${A}/access-requests/${REQ}/approve`).expect(401);
    expect(calls).toHaveLength(0);
  });
  it('accounts without membership see options and request access for themselves', async () => {
    role = 'none';
    const options = await http().get('/me/access-requests').auth('t', { type: 'bearer' }).expect(200);
    expect(options.headers['cache-control']).toBe('no-store');
    expect((options.body as { organizations: unknown[] }).organizations).toHaveLength(1);
    await http().post('/me/access-requests').auth('t', { type: 'bearer' }).send({ organizationId: A }).expect(201);
    expect(rpc('aex_request_access')).toEqual({ p_user: USER, p_organization: A });
  });
  it('rejects extra fields such as role, name or user id', async () => {
    for (const extra of [{ role: 'admin' }, { userId: B }, { name: 'Outra pessoa' }]) {
      await http().post('/me/access-requests').auth('t', { type: 'bearer' }).send({ organizationId: A, ...extra }).expect(400);
    }
    await http().post('/me/access-requests').auth('t', { type: 'bearer' }).send({ organizationId: 'x' }).expect(400);
    expect(calls.some(call => call.path.includes('/rpc/'))).toBe(false);
  });
  it.each([['23505', 409], ['PT429', 429], ['PT404', 404], ['42501', 403], ['XX000', 503]])('maps %s to %i without SQL details', async (code, status) => {
    rpcError = String(code);
    const result = await http().post('/me/access-requests').auth('t', { type: 'bearer' }).send({ organizationId: A }).expect(Number(status));
    expect(result.text).not.toContain('private');
  });
  it('admin lists and decides; ids come from the token and route', async () => {
    const list = await http().get(`/organizations/${A}/access-requests`).auth('t', { type: 'bearer' }).expect(200);
    expect((list.body as { pending: { email: string }[] }).pending[0]?.email).toBe('maria@example.test');
    expect(rpc('aex_list_access_requests')).toEqual({ p_admin: USER, p_organization: A });
    const approved = await http().post(`/organizations/${A}/access-requests/${REQ}/approve`).auth('t', { type: 'bearer' }).send({ p_approve: false, role: 'admin' }).expect(200);
    expect((approved.body as { status: string }).status).toBe('approved');
    expect(rpc('aex_decide_access_request')).toEqual({ p_admin: USER, p_organization: A, p_request: REQ, p_approve: true });
    calls = [];
    await http().post(`/organizations/${A}/access-requests/${REQ}/reject`).auth('t', { type: 'bearer' }).expect(200);
    expect(rpc('aex_decide_access_request')?.p_approve).toBe(false);
  });
  it.each(['participant', 'none'])('role %s cannot list or decide', async value => {
    role = value;
    await http().get(`/organizations/${A}/access-requests`).auth('t', { type: 'bearer' }).expect(403);
    await http().post(`/organizations/${A}/access-requests/${REQ}/approve`).auth('t', { type: 'bearer' }).expect(403);
    expect(calls.some(call => call.path.includes('/rpc/'))).toBe(false);
  });
  it('another organization and malformed ids are rejected before any write', async () => {
    await http().get(`/organizations/${B}/access-requests`).auth('t', { type: 'bearer' }).expect(403);
    await http().post(`/organizations/${A}/access-requests/not-a-uuid/approve`).auth('t', { type: 'bearer' }).expect(400);
    expect(calls.some(call => call.path.includes('/rpc/'))).toBe(false);
  });
  it('already decided maps to 409 and an off-contract response to 500', async () => {
    rpcError = 'PT409';
    await http().post(`/organizations/${A}/access-requests/${REQ}/approve`).auth('t', { type: 'bearer' }).expect(409);
    rpcError = ''; rpcBody = { pending: 'oops' };
    await http().get(`/organizations/${A}/access-requests`).auth('t', { type: 'bearer' }).expect(500);
  });
});
