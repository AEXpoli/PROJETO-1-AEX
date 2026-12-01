import Link from 'next/link';
import { ExerciseTable, HistoryTable, MethodNote, Metrics, ModuleTable, PageHeading, ResultsChart } from '../../../components/Report';
import { adminService } from '../../../services/service';

export default async function ResultsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const participantId = typeof params.participantId === 'string' ? params.participantId : undefined;
  const exerciseId = typeof params.exerciseId === 'string' ? params.exerciseId : undefined;
  const page = typeof params.page === 'string' && /^[1-9]\d{0,5}$/.test(params.page) ? Number(params.page) : 1;
  const [report, history] = await Promise.all([adminService.getReport(), adminService.getHistory({ participantId, exerciseId, page })]);
  const pageLink = (next: number) => {
    const query = new URLSearchParams({ page: String(next) });
    if (participantId) query.set('participantId', participantId);
    if (exerciseId) query.set('exerciseId', exerciseId);
    return `/resultados?${query}`;
  };
  return <>
    <PageHeading section="Resultados" title="Resultados das simulações" description="Indicadores gerais da organização e histórico de respostas com filtros." />
    <Metrics report={report} />
    <div className="report-grid"><section className="panel"><ResultsChart rows={report.exercises} /></section><MethodNote /></div>
    <section className="panel"><div className="panel-heading"><h2>Resumo por exercício</h2><span>{report.source === 'server' ? 'Dados da organização' : 'Dados demonstrativos'}</span></div><ExerciseTable rows={report.exercises} /></section>
    <section className="panel"><div className="panel-heading"><h2>Resumo por módulo</h2></div><ModuleTable rows={report.modules} /></section>
    <section className="panel"><div className="panel-heading"><h2>Histórico de resultados</h2><span>{history.total} respostas</span></div>
      <form className="filters" method="get" action="/resultados" key={`${participantId}|${exerciseId}`}>
        <label>Participante<select name="participantId" defaultValue={participantId ?? ''}><option value="">Todos</option>{report.participants.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
        <label>Exercício<select name="exerciseId" defaultValue={exerciseId ?? ''}><option value="">Todos</option>{report.exercises.map(row => <option key={row.exercise.id} value={row.exercise.id}>{row.exercise.title}</option>)}</select></label>
        <button type="submit">Filtrar histórico</button><Link className="text-link" href="/resultados">Limpar</Link>
      </form>
      <HistoryTable history={history} />
      <nav className="filters" aria-label="Páginas do histórico">
        {page > 1 ? <Link href={pageLink(page - 1)}>Página anterior</Link> : null}
        <span>Página {page} de {Math.max(1, Math.ceil(history.total / history.pageSize))}</span>
        {page * history.pageSize < history.total ? <Link href={pageLink(page + 1)}>Próxima página</Link> : null}
      </nav>
      <p className="caption">Os filtros acima afetam somente o histórico; os indicadores gerais continuam mostrando toda a organização.</p>
    </section>
  </>;
}
