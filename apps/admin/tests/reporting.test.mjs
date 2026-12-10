import assert from 'node:assert/strict';
import test from 'node:test';
import { createApiAdminService, reportMode } from '../src/services/apiAdminService.ts';
import { apiRequest, AccessError } from '../src/auth/core.ts';
import { createMockAdminService } from '../src/services/adminService.ts';
import { adminFixtures } from '../src/data/adminFixtures.ts';

const A = '59000000-0000-4000-8000-000000000010';
const B = '59000000-0000-4000-8000-000000000011';
const empty = { source: 'server', organizationId: A, participants: [], exercises: [], modules: [],
  metrics: { responses: 0, correct: 0, incorrect: 0, accuracy: null, participants: 0, active: 0, completed: 0, simulations: 0, completedActivities: 0 } };
test('modo real é padrão; demonstração requer configuração explícita e valores incorretos não ativam fixtures', () => {
  assert.equal(reportMode(undefined), 'real'); assert.equal(reportMode(''), 'real'); assert.equal(reportMode('real'), 'real');
  assert.equal(reportMode('demo'), 'demo'); assert.throws(() => reportMode('demonstration'));
});
test('relatório real usa Bearer e no-store, mantém zeros/nulo e não acrescenta participantes fictícios', async () => {
  const service = createApiAdminService(path => apiRequest('http://localhost:3002', 'access', path, {}, async (url, init) => {
    assert.equal(url, `http://localhost:3002/organizations/${A}/admin/report`);
    assert.equal(init.headers.Authorization, 'Bearer access'); assert.equal(init.cache, 'no-store');
    assert.equal('apikey' in init.headers, false); return Response.json(empty);
  }), A);
  assert.deepEqual(await service.getReport(), empty);
});
test('histórico propaga somente os filtros previstos e conserva o total e paginação do backend', async () => {
  const history = { source: 'server', organizationId: A, entries: [], total: 103, page: 3, pageSize: 50 };
  const service = createApiAdminService(async path => {
    const url = new URL(path, 'http://api.test');
    assert.equal(url.searchParams.get('participantId'), B); assert.equal(url.searchParams.get('exerciseId'), A); assert.equal(url.searchParams.get('page'), '3');
    assert.equal(url.searchParams.has('role'), false); return Response.json(history);
  }, A);
  assert.deepEqual(await service.getHistory({ participantId: B, exerciseId: A, page: 3, role: 'admin' }), history);
});
test('relatório de outra organização, origem demonstrativa e contrato inválido são rejeitados', async () => {
  for (const data of [{ ...empty, organizationId: B }, { ...empty, source: 'demonstrative' }, { ...empty, metrics: { ...empty.metrics, accuracy: 999 } }]) {
    await assert.rejects(createApiAdminService(async () => Response.json(data), A).getReport());
  }
  await assert.rejects(createApiAdminService(async () => Response.json({ source: 'server', organizationId: B, entries: [], page: 1, pageSize: 50, total: 0 }), A).getHistory());
});
test('sessão expirada e acesso proibido preservam os erros de autenticação para redirecionamento', async () => {
  for (const [status,kind] of [[401,'session'],[403,'denied']]) {
    const service = createApiAdminService(path => apiRequest('http://api.test','access',path,{},async () => new Response(null,{status})), A);
    await assert.rejects(service.getReport(), error => error instanceof AccessError && error.kind === kind);
    await assert.rejects(service.getHistory(), error => error instanceof AccessError && error.kind === kind);
  }
});
test('falha de rede, JSON inválido e erro do backend não acionam fallback para mocks', async () => {
  for (const transport of [async () => { throw new Error('offline'); }, async () => new Response(null,{status:503}), async () => new Response('{')]) {
    const service = createApiAdminService(path => apiRequest('http://api.test','access',path,{},transport), A);
    await assert.rejects(service.getReport());
  }
});
test('modo demonstrativo mantém histórico e módulos inteiramente fictícios e suporta filtros', async () => {
  const service = createMockAdminService(adminFixtures);
  const report = await service.getReport(); const history = await service.getHistory();
  assert.equal(report.source, 'demonstrative'); assert.equal(history.source, 'demonstrative');
  assert.equal(history.total, 12); assert.ok(report.modules.length > 0);
  const person = adminFixtures.participants[0].id;
  assert.ok((await service.getHistory({ participantId: person })).entries.every(row => row.participantId === person));
});
