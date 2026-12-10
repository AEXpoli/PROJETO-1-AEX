import assert from 'node:assert/strict';
import test from 'node:test';
import { createAccessRequestsClient, decisionMessages } from '../src/services/accessRequests.ts';
import { apiRequest, AccessError } from '../src/auth/core.ts';

const A = '59000000-0000-4000-8000-000000000010';
const R = '59000000-0000-4000-8000-000000000020';
const NOW = '2026-12-02T12:00:00+00:00';
const list = { pending: [{ id: R, name: 'Maria', email: 'maria@example.test', status: 'pending', createdAt: NOW, decidedAt: null, decidedBy: null }], recent: [] };
const client = transport => createAccessRequestsClient((path, init) => apiRequest('http://localhost:3002', 'access', path, init, transport), A);

test('lista usa Bearer, no-store e a organização da sessão', async () => {
  const result = await client(async (url, init) => {
    assert.equal(url, `http://localhost:3002/organizations/${A}/access-requests`);
    assert.equal(init.headers.Authorization, 'Bearer access'); assert.equal(init.cache, 'no-store');
    return Response.json(list);
  }).list();
  assert.deepEqual(result, list);
});
test('lista fora do contrato ou com erro é rejeitada', async () => {
  await assert.rejects(client(async () => Response.json({ pending: 'x' })).list());
  await assert.rejects(client(async () => new Response(null, { status: 503 })).list());
  await assert.rejects(client(async () => new Response(null, { status: 403 })).list(), error => error instanceof AccessError && error.kind === 'denied');
});
test('decisão usa POST na rota certa e traduz os status da API', async () => {
  let seen;
  const outcome = await client(async (url, init) => { seen = { url, method: init.method }; return Response.json({ id: R, status: 'approved', decidedAt: NOW }); }).decide(R, 'approve');
  assert.deepEqual(seen, { url: `http://localhost:3002/organizations/${A}/access-requests/${R}/approve`, method: 'POST' });
  assert.equal(outcome, 'approved');
  assert.equal(await client(async () => Response.json({ id: R, status: 'rejected', decidedAt: NOW })).decide(R, 'reject'), 'rejected');
  assert.equal(await client(async () => new Response(null, { status: 409 })).decide(R, 'approve'), 'decided');
  assert.equal(await client(async () => new Response(null, { status: 404 })).decide(R, 'approve'), 'missing');
  assert.equal(await client(async () => new Response(null, { status: 503 })).decide(R, 'approve'), 'error');
  assert.equal(await client(async () => Response.json({ id: A, status: 'approved', decidedAt: NOW })).decide(R, 'approve'), 'error');
});
test('todas as situações têm mensagem para o administrador', () => {
  for (const key of ['approved', 'rejected', 'decided', 'missing', 'error']) assert.ok(decisionMessages[key].text.length > 10);
});
