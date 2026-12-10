import { AttentionList, DashboardMetrics, ModuleOverview, ParticipationSummary } from '../../components/Dashboard';
import { MethodNote, PageHeading } from '../../components/Report';
import { adminService } from '../../services/service';

export default async function HomePage() {
  const report = await adminService.getReport();
  return <>
    <PageHeading section="Dashboard" title="Visão geral" info={<MethodNote />}
      description="Como a turma está indo e quais temas vale retomar na próxima conversa." />
    <div className="overview-context"><span><strong>{report.source === 'server' ? 'Resultados da organização' : 'Base demonstrativa'}</strong></span><span>{report.metrics.simulations} simulações disponíveis</span></div>
    <DashboardMetrics report={report} />
    <div className="report-grid">
      <AttentionList report={report} />
      <ParticipationSummary report={report} />
    </div>
    <ModuleOverview report={report} />
    <aside className="insight"><strong>Leitura educativa, sem classificação competitiva.</strong><p>Os indicadores ajudam a escolher temas para retomar. Eles não certificam a capacidade de reconhecer golpes na vida real.</p></aside>
  </>;
}
