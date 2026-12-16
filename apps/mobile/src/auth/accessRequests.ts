import { accessRequestCreatedSchema, accessRequestOptionsSchema } from '@aex/validation';
import type { AccessRequestOptions } from '@aex/types';

export type AccessOptionsResult = { status: 'ok'; options: AccessRequestOptions } | { status: 'session' | 'error' };
export type RequestOutcome = 'sent' | 'member' | 'wait' | 'session' | 'error';

const headers = (token: string) => ({ Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' });

/** Organizations this account can ask to join and its latest request per organization. */
export async function loadAccessOptions(api: string, token: string, transport: typeof fetch = fetch): Promise<AccessOptionsResult> {
  try {
    const response = await transport(`${api}/me/access-requests`, { headers: headers(token), signal: AbortSignal.timeout(10000) });
    if (response.status === 401) return { status: 'session' };
    if (!response.ok) return { status: 'error' };
    const parsed = accessRequestOptionsSchema.safeParse(await response.json());
    return parsed.success ? { status: 'ok', options: parsed.data } : { status: 'error' };
  } catch { return { status: 'error' }; }
}

/** Sends only the organization; name and e-mail come from the verified account on the server. */
export async function sendAccessRequest(api: string, token: string, organizationId: string, transport: typeof fetch = fetch): Promise<RequestOutcome> {
  try {
    const response = await transport(`${api}/me/access-requests`, {
      method: 'POST', headers: headers(token), body: JSON.stringify({ organizationId }), signal: AbortSignal.timeout(10000),
    });
    if (response.status === 401) return 'session';
    if (response.status === 409) return 'member';
    if (response.status === 429) return 'wait';
    if (!response.ok) return 'error';
    return accessRequestCreatedSchema.safeParse(await response.json()).success ? 'sent' : 'error';
  } catch { return 'error'; }
}

export const requestMessages: Record<Exclude<RequestOutcome, 'sent'>, string> = {
  member: 'Sua conta já tem acesso a esta instituição. Toque em Verificar novamente.',
  wait: 'Seu pedido anterior foi recusado há pouco. Aguarde um pouco antes de pedir de novo ou fale com a instituição.',
  session: 'Sua sessão expirou. Saia e entre novamente.',
  error: 'Não foi possível enviar agora. Confira sua conexão e tente novamente.',
};
