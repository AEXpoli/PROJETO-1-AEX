import 'server-only';
import { redirect } from 'next/navigation';
import type { AdminService } from './adminService';
import { createApiAdminService, reportMode } from './apiAdminService';
import { requireAdmin } from '../auth/server';
import { authConfig } from '../auth/config';
import { AccessError, apiRequest } from '../auth/core';

async function service(): Promise<AdminService> {
  const session = await requireAdmin();
  if (reportMode(process.env.ADMIN_DATA_MODE) === 'demo') {
    const [{ adminFixtures }, { createMockAdminService }] = await Promise.all([import('../data/adminFixtures'), import('./adminService')]);
    return createMockAdminService(adminFixtures);
  }
  return createApiAdminService(async path => {
    try { return await apiRequest(authConfig().api, session.token, path); }
    catch (error) {
      if (error instanceof AccessError && error.kind === 'session') redirect('/login?reason=session');
      if (error instanceof AccessError && error.kind === 'denied') redirect('/acesso-nao-autorizado');
      throw new Error('Não foi possível conectar à API. Tente novamente.');
    }
  }, session.organization.id);
}
export const adminService: AdminService = {
  async getReport() { return (await service()).getReport(); },
  async getHistory(filters) { return (await service()).getHistory(filters); },
};
