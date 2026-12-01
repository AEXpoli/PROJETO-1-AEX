import { adminHistorySchema, adminReportSchema } from '@aex/validation';
import type { AdminService, HistoryFilters } from './adminService';

export function reportMode(value: string | undefined): 'real' | 'demo' {
  if (value === undefined || value === '' || value === 'real') return 'real';
  if (value === 'demo') return 'demo';
  throw new Error('ADMIN_DATA_MODE deve ser real ou demo.');
}

/** The caller supplies an authenticated, no-store request made only on Next's server. */
export function createApiAdminService(request: (path: string) => Promise<Response>, organizationId: string): AdminService {
  const base = `/organizations/${encodeURIComponent(organizationId)}/admin`;
  return {
    async getReport() {
      const response = await request(`${base}/report`);
      if (!response.ok) throw new Error('Não foi possível carregar o relatório.');
      const parsed = adminReportSchema.safeParse(await response.json());
      if (!parsed.success || parsed.data.organizationId !== organizationId) throw new Error('Relatório inválido.');
      return parsed.data;
    },
    async getHistory(filters: HistoryFilters = {}) {
      const query = new URLSearchParams();
      if (filters.participantId) query.set('participantId', filters.participantId);
      if (filters.exerciseId) query.set('exerciseId', filters.exerciseId);
      query.set('page', String(filters.page ?? 1));
      const response = await request(`${base}/results?${query}`);
      if (!response.ok) throw new Error('Não foi possível carregar o histórico.');
      const parsed = adminHistorySchema.safeParse(await response.json());
      if (!parsed.success || parsed.data.organizationId !== organizationId) throw new Error('Histórico inválido.');
      return parsed.data;
    },
  };
}
