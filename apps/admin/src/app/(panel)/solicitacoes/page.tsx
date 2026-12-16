import { redirect } from 'next/navigation';
import type { AccessRequestItem } from '@aex/types';
import { EmptyState, PageHeading } from '../../../components/Report';
import { PendingButton } from '../../../components/PendingButton';
import { requireAdmin } from '../../../auth/server';
import { authConfig } from '../../../auth/config';
import { AccessError, apiRequest } from '../../../auth/core';
import { createAccessRequestsClient, decisionMessages, type DecisionOutcome } from '../../../services/accessRequests';
import { decideAccessRequest } from './actions';

const date = (value: string) => new Date(value).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
const statusLabel = { pending: 'Aguardando', approved: 'Aprovada', rejected: 'Recusada' } as const;

function Decision({ item }: { item: AccessRequestItem }) {
  return <div className="request-actions">
    <form action={decideAccessRequest}>
      <input type="hidden" name="request_id" value={item.id} /><input type="hidden" name="decision" value="approve" />
      <PendingButton ariaLabel={`Aprovar acesso de ${item.name}`} pendingLabel="Aprovando…">Aprovar</PendingButton>
    </form>
    <form action={decideAccessRequest}>
      <input type="hidden" name="request_id" value={item.id} /><input type="hidden" name="decision" value="reject" />
      <PendingButton className="secondary-button" ariaLabel={`Recusar acesso de ${item.name}`} pendingLabel="Recusando…">Recusar</PendingButton>
    </form>
  </div>;
}

export default async function AccessRequestsPage({ searchParams }: { searchParams: Promise<{ resultado?: string | string[] }> }) {
  const [{ token, organization }, params] = await Promise.all([requireAdmin(), searchParams]);
  const client = createAccessRequestsClient((path, init) => apiRequest(authConfig().api, token, path, init), organization.id);
  let list;
  try { list = await client.list(); }
  catch (error) {
    if (error instanceof AccessError && error.kind === 'session') redirect('/login?reason=session');
    if (error instanceof AccessError && error.kind === 'denied') redirect('/acesso-nao-autorizado');
    throw error;
  }
  const result = typeof params.resultado === 'string' && params.resultado in decisionMessages ? decisionMessages[params.resultado as DecisionOutcome] : null;
  return <>
    <PageHeading section="Solicitações" title="Solicitações de acesso" description={`Pessoas que criaram uma conta no aplicativo e pediram para participar de ${organization.name}.`} />
    {result && <p className={result.success ? 'auth-success' : 'auth-alert'} role={result.success ? 'status' : 'alert'}>{result.text}</p>}
    <section className="panel">
      <div className="panel-heading"><h2>Aguardando análise</h2><span>{list.pending.length} {list.pending.length === 1 ? 'pedido' : 'pedidos'}</span></div>
      {list.pending.length === 0 ? <EmptyState title="Nenhuma solicitação pendente" description="Quando alguém pedir acesso pelo aplicativo, o pedido aparecerá aqui." /> :
        <div className="table-scroll" role="region" aria-label="Solicitações pendentes" tabIndex={0}><table>
          <thead><tr>{['Nome', 'E-mail', 'Pedido em', 'Decisão'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{list.pending.map(item => <tr key={item.id}>
            <th scope="row">{item.name}</th><td>{item.email}</td><td>{date(item.createdAt)}</td><td><Decision item={item} /></td>
          </tr>)}</tbody>
        </table></div>}
    </section>
    <section className="panel">
      <div className="panel-heading"><h2>Analisadas nos últimos 30 dias</h2><span>{list.recent.length}</span></div>
      {list.recent.length === 0 ? <EmptyState title="Nenhuma decisão recente" description="As aprovações e recusas aparecerão aqui." /> :
        <div className="table-scroll" role="region" aria-label="Solicitações analisadas" tabIndex={0}><table>
          <thead><tr>{['Nome', 'E-mail', 'Situação', 'Analisada em', 'Por'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{list.recent.map(item => <tr key={item.id}>
            <th scope="row">{item.name}</th><td>{item.email}</td><td><span className={`status ${item.status}`}>{statusLabel[item.status]}</span></td>
            <td>{item.decidedAt ? date(item.decidedAt) : '—'}</td><td>{item.decidedBy ?? '—'}</td>
          </tr>)}</tbody>
        </table></div>}
    </section>
    <p className="caption">Aprovar cria o vínculo de participante nesta organização. A aprovação nunca altera um papel já existente nem concede acesso administrativo. Uma pessoa recusada pode pedir novamente após uma hora.</p>
  </>;
}
