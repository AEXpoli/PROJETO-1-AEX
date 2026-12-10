import Link from 'next/link';
import type { ReactNode } from 'react';
import { InfoDialog } from './InfoDialog';
import type { AdminReport, ExerciseRow, ParticipantRow } from '../services/adminService';
import type { AdminHistory, ModuleRow } from '@aex/types/admin';

export const percentage = (value: number | null) => value === null ? '—' : `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
export const statusLabels = { completed: 'Concluído', started: 'Em andamento', pending: 'Não iniciado' };

export function PageHeading({ title, description, section, info }: { title: string; description: string; section: string; info?: ReactNode }) {
  return <header className="page-heading"><p className="eyebrow">AEX / {section}</p>
    {info ? <div className="title-row"><h1>{title}</h1>{info}</div> : <h1>{title}</h1>}<p>{description}</p></header>;
}

export function EmptyState({ title = 'Nenhum resultado disponível', description = 'Não há respostas para apresentar neste recorte.' }: { title?: string; description?: string }) {
  return <div className="empty-state"><span aria-hidden="true">—</span><h2>{title}</h2><p>{description}</p></div>;
}

export function Metrics({ report }: { report: AdminReport }) {
  const { metrics } = report;
  const cards = [
    { title: 'Participantes', value: metrics.participants, note: `${metrics.active} com respostas registradas` },
    { title: 'Respostas registradas', value: metrics.responses, note: 'Inclui novas tentativas do mesmo exercício' },
    { title: 'Percentual de acertos', value: percentage(metrics.accuracy), note: `${metrics.correct} corretas · ${metrics.incorrect} incorretas` },
    { title: 'Atividades concluídas', value: metrics.completedActivities, note: `${metrics.completed} participantes com percurso concluído` },
  ];
  return <><div className="metrics">{cards.map((card) => <article className="metric" key={card.title}><h2>{card.title}</h2><strong>{card.value}</strong><p>{card.note}</p></article>)}</div>
    {metrics.completedActivities === 0 ? <p className="caption">Ainda não há atividades concluídas neste recorte.</p> : null}</>;
}

export function ResultsChart({ rows }: { rows: readonly ExerciseRow[] }) {
  if (!rows.some((row) => row.metrics.responses > 0)) return <EmptyState />;
  return <figure className="chart">
    <figcaption>Distribuição das respostas por exercício</figcaption>
    <p className="legend"><span><i className="correct-dot" />Corretas</span><span><i className="incorrect-dot" />Incorretas</span></p>
    {rows.map(({ exercise, metrics }) => <div className="chart-row" key={exercise.id}>
      <div className="chart-label"><span>{exercise.title}</span><strong>{percentage(metrics.accuracy)}</strong></div>
      <div className="bar-track" aria-hidden="true"><div className="bar-correct" style={{ width: `${metrics.responses ? metrics.correct / metrics.responses * 100 : 0}%` }} /><div className="bar-incorrect" style={{ width: `${metrics.responses ? metrics.incorrect / metrics.responses * 100 : 0}%` }} /></div>
      <p>{metrics.correct} corretas / {metrics.incorrect} incorretas · {metrics.responses} respostas</p>
    </div>)}
    <p className="caption">Percentuais calculados sobre todas as respostas, incluindo repetições.</p>
  </figure>;
}

export function ParticipationChart({ report }: { report: AdminReport }) {
  if (report.participants.length === 0) return <EmptyState title="Nenhum participante disponível" />;
  return <figure className="chart"><figcaption>Situação dos participantes</figcaption>
    {(['completed', 'started', 'pending'] as const).map((status) => {
      const count = report.participants.filter((participant) => participant.status === status).length;
      return <div className="chart-row" key={status}><div className="chart-label"><span>{statusLabels[status]}</span><strong>{count}</strong></div>
        <div className="bar-track" aria-hidden="true"><div className="bar-neutral" style={{ width: `${count / report.participants.length * 100}%` }} /></div></div>;
    })}<p className="caption">Conclusão indica participação nas atividades, não certificação de segurança.</p>
  </figure>;
}

export function ParticipantsTable({ rows }: { rows: readonly ParticipantRow[] }) {
  if (!rows.length) return <EmptyState title="Nenhum participante encontrado" description="Não há participantes neste recorte. Se aplicou filtros, ajuste a busca ou a situação." />;
  return <div className="table-scroll" role="region" aria-label="Tabela de participantes" tabIndex={0}><table>
    <caption>Participantes e resultados educativos</caption>
    <thead><tr>{['Participante', 'Turma', 'Situação', 'Concluídos', 'Respostas', 'Corretas', 'Incorretas', 'Acertos'].map((label) => <th scope="col" key={label}>{label}</th>)}</tr></thead>
    <tbody>{rows.map((row) => <tr key={row.id}><th scope="row"><Link className="person-name" href={`/resultados?participantId=${encodeURIComponent(row.id)}`}>{row.name}</Link><small>{row.id}</small></th><td>{row.group ?? '—'}</td><td><span className={`status ${row.status}`}>{statusLabels[row.status]}</span></td><td>{row.summary.completed} de {row.summary.total}</td><td>{row.responses}</td><td>{row.correct}</td><td>{row.incorrect}</td><td>{percentage(row.accuracy)}</td></tr>)}</tbody>
  </table></div>;
}

export function ExerciseTable({ rows }: { rows: readonly ExerciseRow[] }) {
  if (!rows.length) return <EmptyState title="Nenhuma simulação disponível" />;
  return <div className="table-scroll" role="region" aria-label="Resultados por exercício" tabIndex={0}><table>
    <caption>Desempenho por exercício</caption><thead><tr>{['Exercício', 'Participantes', 'Respostas', 'Corretas', 'Incorretas', 'Acertos'].map((label) => <th scope="col" key={label}>{label}</th>)}</tr></thead>
    <tbody>{rows.map(({ exercise, metrics, participants }) => <tr key={exercise.id}><th scope="row"><Link href={`/resultados?exerciseId=${encodeURIComponent(exercise.id)}`}>{exercise.title}</Link>{!exercise.available ? <small>Fora do catálogo atual</small> : null}</th><td>{participants}</td><td>{metrics.responses}</td><td>{metrics.correct}</td><td>{metrics.incorrect}</td><td>{percentage(metrics.accuracy)}</td></tr>)}</tbody>
  </table></div>;
}

export function MethodNote() {
  return <InfoDialog title="Como interpretar estes dados"><p>Acertos = respostas corretas ÷ total de respostas. Repetições entram nessa conta; conclusões são contadas uma vez por exercício e participante. Sem respostas, o percentual aparece como “—”. Nenhum indicador comprova segurança digital na vida real.</p><p>Campanhas pertencem à instituição de origem. Práticas livres aparecem somente para participantes vinculados a uma única instituição; com múltiplos vínculos, ficam fora deste relatório.</p><Link href="/simulacoes">Consultar as simulações <span aria-hidden="true">→</span></Link></InfoDialog>;
}

export function ModuleTable({ rows }: { rows: readonly ModuleRow[] }) {
  if (!rows.length) return <EmptyState title="Nenhum módulo disponível" />;
  return <div className="table-scroll" role="region" aria-label="Resultados por módulo" tabIndex={0}><table>
    <caption>Desempenho por módulo</caption><thead><tr>{['Módulo', 'Participantes', 'Atividades concluídas', 'Respostas', 'Corretas', 'Incorretas', 'Acertos'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
    <tbody>{rows.map(row => <tr key={row.module.id}><th scope="row">{row.module.title}</th><td>{row.participants}</td><td>{row.completedActivities}</td><td>{row.metrics.responses}</td><td>{row.metrics.correct}</td><td>{row.metrics.incorrect}</td><td>{percentage(row.metrics.accuracy)}</td></tr>)}</tbody>
  </table></div>;
}

export function HistoryTable({ history }: { history: AdminHistory }) {
  if (!history.entries.length) return <EmptyState title="Nenhuma resposta neste recorte" description="Não há registros nesta página. Ajuste os filtros ou volte à primeira página." />;
  return <div className="table-scroll" role="region" aria-label="Histórico de resultados" tabIndex={0}><table>
    <caption>Histórico de respostas · horários de Brasília</caption><thead><tr>{['Data', 'Participante', 'Exercício', 'Alternativa selecionada', 'Resultado'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
    <tbody>{history.entries.map(row => <tr key={row.id}><td>{new Date(row.submittedAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</td><th scope="row">{row.participantName}</th><td>{row.exerciseTitle}</td><td>{row.selectedLabel}</td><td>{row.correct ? 'Correta' : 'Incorreta'}</td></tr>)}</tbody>
  </table></div>;
}
