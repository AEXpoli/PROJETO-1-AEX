import { redirect } from 'next/navigation';
import { requireAdmin } from '../auth/server';
import { authConfig } from '../auth/config';
import { AccessError, apiRequest } from '../auth/core';
import { createApiAdminService, type AdminService } from './adminService';

// Relatório real da organização selecionada; a API revalida o papel admin a cada leitura.
export const adminService: AdminService = {
  async getReport() {
    const { token, organization } = await requireAdmin();
    const api = createApiAdminService(() =>
      apiRequest(authConfig().api, token, `/organizations/${organization.id}/admin/report`));
    try {
      return await api.getReport();
    } catch (error) {
      if (error instanceof AccessError && error.kind === 'session') redirect('/login?reason=session');
      if (error instanceof AccessError && error.kind === 'denied') redirect('/acesso-nao-autorizado');
      throw error;
    }
  },
};
