'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '../../../auth/server';
import { authConfig } from '../../../auth/config';
import { AccessError, apiRequest, UUID } from '../../../auth/core';
import { createAccessRequestsClient, type DecisionOutcome } from '../../../services/accessRequests';

export async function decideAccessRequest(data: FormData) {
  const id = data.get('request_id');
  const decision = data.get('decision');
  let outcome: DecisionOutcome = 'missing';
  if (typeof id === 'string' && UUID.test(id) && (decision === 'approve' || decision === 'reject')) {
    // The organization comes from the revalidated session, never from the form.
    const { token, organization } = await requireAdmin();
    const client = createAccessRequestsClient((path, init) => apiRequest(authConfig().api, token, path, init), organization.id);
    try { outcome = await client.decide(id, decision); }
    catch (error) {
      if (error instanceof AccessError && error.kind === 'session') redirect('/login?reason=session');
      if (error instanceof AccessError && error.kind === 'denied') redirect('/acesso-nao-autorizado');
      outcome = 'error';
    }
  }
  revalidatePath('/solicitacoes');
  revalidatePath('/participantes');
  redirect(`/solicitacoes?resultado=${outcome}`);
}
