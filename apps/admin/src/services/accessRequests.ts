import { accessRequestDecisionSchema, accessRequestListSchema } from '@aex/validation';
import type { AccessRequestList } from '@aex/types';

export type DecisionOutcome = 'approved' | 'rejected' | 'decided' | 'missing' | 'error';
type Request = (path: string, init?: RequestInit) => Promise<Response>;

/** The caller supplies an authenticated, no-store request made only on Next's server. */
export function createAccessRequestsClient(request: Request, organizationId: string) {
  const base = `/organizations/${encodeURIComponent(organizationId)}/access-requests`;
  return {
    async list(): Promise<AccessRequestList> {
      const response = await request(base);
      if (!response.ok) throw new Error('Não foi possível carregar as solicitações.');
      const parsed = accessRequestListSchema.safeParse(await response.json());
      if (!parsed.success) throw new Error('Solicitações inválidas.');
      return parsed.data;
    },
    async decide(id: string, decision: 'approve' | 'reject'): Promise<DecisionOutcome> {
      const response = await request(`${base}/${encodeURIComponent(id)}/${decision}`, { method: 'POST' });
      if (response.status === 409) return 'decided';
      if (response.status === 404 || response.status === 400) return 'missing';
      if (!response.ok) return 'error';
      const parsed = accessRequestDecisionSchema.safeParse(await response.json());
      return parsed.success && parsed.data.id === id ? parsed.data.status : 'error';
    },
  };
}

export const decisionMessages: Record<DecisionOutcome, { text: string; success: boolean }> = {
  approved: { text: 'Acesso liberado. A pessoa já pode entrar no aplicativo.', success: true },
  rejected: { text: 'Solicitação recusada. Nenhum acesso foi concedido.', success: true },
  decided: { text: 'Esta solicitação já tinha sido analisada por outra pessoa.', success: false },
  missing: { text: 'Solicitação não encontrada nesta organização.', success: false },
  error: { text: 'Não foi possível concluir. Tente novamente em instantes.', success: false },
};
