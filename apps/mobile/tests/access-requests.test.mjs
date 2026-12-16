import assert from 'node:assert/strict';
import test from 'node:test';
import { loadAccessOptions, requestMessages, sendAccessRequest } from '../src/auth/accessRequests.ts';

const A = '59000000-0000-4000-8000-000000000010';
const R = '59000000-0000-4000-8000-000000000020';
const NOW = '2026-12-02T12:00:00+00:00';
const options = { organizations: [{ id: A, name: 'Instituição A' }], requests: [{ id: R, organizationId: A, organizationName: 'Instituição A', status: 'pending', createdAt: NOW, decidedAt: null }] };

test('opções usam o token da sessão e validam o contrato', async () => {
  const result = await loadAccessOptions('http://api.test', 'access', async (url, init) => {
    assert.equal(url, 'http://api.test/me/access-requests');
    assert.equal(init.headers.Authorization, 'Bearer access');
    return Response.json(options);
  });
  assert.deepEqual(result, { status: 'ok', options });
  assert.equal((await loadAccessOptions('http://api.test', 'a', async () => Response.json({ organizations: 'x' }))).status, 'error');
  assert.equal((await loadAccessOptions('http://api.test', 'a', async () => new Response(null, { status: 401 }))).status, 'session');
  assert.equal((await loadAccessOptions('http://api.test', 'a', async () => { throw new Error('offline'); })).status, 'error');
});
test('pedido envia somente a organização e traduz as respostas', async () => {
  let body;
  const sent = await sendAccessRequest('http://api.test', 'access', A, async (url, init) => {
    assert.equal(url, 'http://api.test/me/access-requests'); assert.equal(init.method, 'POST');
    body = JSON.parse(init.body);
    return Response.json({ id: R, organizationId: A, status: 'pending', createdAt: NOW }, { status: 201 });
  });
  assert.equal(sent, 'sent');
  assert.deepEqual(body, { organizationId: A });
  for (const [status, outcome] of [[401, 'session'], [409, 'member'], [429, 'wait'], [503, 'error']]) {
    assert.equal(await sendAccessRequest('http://api.test', 'a', A, async () => new Response(null, { status })), outcome);
    assert.ok(requestMessages[outcome].length > 10);
  }
});
