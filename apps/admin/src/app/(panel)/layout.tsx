import type { ReactNode } from 'react';
import Link from 'next/link';
import { Navigation } from '../../components/Navigation';
import { PendingButton } from '../../components/PendingButton';
import { requireAdmin } from '../../auth/server';
import { logout, selectOrganization } from '../../auth/actions';
import { reportMode } from '../../services/apiAdminService';

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const context = await requireAdmin();
  const demo = reportMode(process.env.ADMIN_DATA_MODE) === 'demo';
  return <div className="app-shell">
    <aside className="sidebar">
      <Link className="brand" href="/">AEX<span>Administração</span></Link>
      <p className="nav-label">ACOMPANHAMENTO</p>
      <Navigation />
      <Link className="invite-link" href="/convites">Convidar administrador</Link>
      <div className="sidebar-note"><strong>Educação digital</strong><p>Projeto acadêmico<br />Grupo G9 · Poli USP</p></div>
    </aside>
    <div className="workspace">
      <div className="topbar"><span>Painel de acompanhamento educativo</span><span className="demo-badge">{demo ? 'Dados demonstrativos' : 'Dados da organização'}</span></div>
      <div className="account-bar">
        <span><strong>{context.me.profile.display_name}</strong> · {context.organization.name}</span>
        {context.organizations.length > 1 && <form action={selectOrganization} className="organization-form">
          <label htmlFor="organization">Organização</label><select id="organization" name="organization" defaultValue={context.organization.id}>
            {context.organizations.map(org => <option key={org.id} value={org.id}>{org.name}</option>)}
          </select><PendingButton pendingLabel="Trocando…">Selecionar</PendingButton>
        </form>}
        <form action={logout}><PendingButton className="secondary-button" pendingLabel="Saindo…">Sair da conta</PendingButton></form>
      </div>
      {demo ? <div className="demo-notice"><strong>Ambiente de demonstração.</strong> Participantes e respostas são fictícios. Este modo não apresenta os resultados reais.</div> : null}
      <main id="conteudo" tabIndex={-1}>{children}</main>
      <footer>AEX · {demo ? 'Resultados educativos ilustrativos.' : 'Acompanhamento educativo da organização selecionada.'}</footer>
    </div>
  </div>;
}
