import Link from 'next/link';
import type { AdminReport, ExerciseRow } from '../services/adminService';
import { EmptyState, percentage, statusLabels } from './Report';

/**
 * Componentes da visão geral. Cada bloco tem tamanho fixo, qualquer que seja o número de
 * exercícios: o detalhe completo fica em /resultados.
 */

const share = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Barra de proporção (um tom só). O valor sempre aparece em texto ao lado: a barra não é a única leitura. */
function Meter({ value, label }: { value: number | null; label: string }) {
  return <div className="meter" title={label} aria-hidden="true">
    <div className="bar-track"><div className="meter-fill" style={{ width: `${value ?? 0}%` }} /></div>
  </div>;
}

export function DashboardMetrics({ report }: { report: AdminReport }) {
  const { metrics, exercises } = report;
  const practiced = exercises.filter(row => row.metrics.responses > 0).length;
  const tiles = [
    { title: 'Participantes ativos', value: String(metrics.active), note: `de ${plural(metrics.participants, 'participante vinculado', 'participantes vinculados')}` },
    { title: 'Acerto geral', value: percentage(metrics.accuracy), note: `${metrics.correct} corretas em ${plural(metrics.responses, 'resposta', 'respostas')}`, meter: metrics.accuracy },
    { title: 'Exercícios praticados', value: String(practiced), note: `de ${plural(exercises.length, 'exercício disponível', 'exercícios disponíveis')}`, meter: share(practiced, exercises.length) },
    { title: 'Percurso concluído', value: String(metrics.completed), note: `de ${plural(metrics.participants, 'participante', 'participantes')} concluíram todas as atividades` },
  ];
  return <div className="metrics">{tiles.map(tile => <article className="metric" key={tile.title}>
    <h2>{tile.title}</h2><strong>{tile.value}</strong>
    {tile.meter !== undefined ? <Meter value={tile.meter} label={`${tile.title}: ${tile.value}`} /> : null}
    <p>{tile.note}</p>
  </article>)}</div>;
}

/** Abaixo deste acerto, o exercício entra na lista "para retomar". */
export const ATTENTION_THRESHOLD = 70;

/** Onde a turma mais erra: até 5 exercícios abaixo do limite, menor acerto primeiro. */
export function AttentionList({ report, limit = 5 }: { report: AdminReport; limit?: number }) {
  const moduleTitle = new Map(report.modules.map(row => [row.module.id, row.module.title]));
  const answered = report.exercises.filter(row => row.metrics.responses > 0);
  const unanswered = report.exercises.length - answered.length;
  // Menor acerto primeiro; no empate, o que tem mais respostas (mais evidência) vem antes.
  const below = answered.filter(row => (row.metrics.accuracy ?? 0) < ATTENTION_THRESHOLD)
    .sort((a, b) => (a.metrics.accuracy ?? 0) - (b.metrics.accuracy ?? 0) || b.metrics.responses - a.metrics.responses);
  const rows = below.slice(0, limit);
  const hidden = below.length - rows.length;
  return <section className="panel" aria-labelledby="attention-title">
    <div className="panel-heading"><div><p className="eyebrow">Abaixo de {ATTENTION_THRESHOLD}% de acerto</p><h2 id="attention-title">Exercícios para retomar</h2></div>
      <Link href="/resultados">Ver todos os exercícios →</Link></div>
    {rows.length ? <ol className="rank-list">{rows.map((row, index) => <AttentionRow key={row.exercise.id} row={row} position={index + 1} module={moduleTitle.get(row.exercise.moduleId)} />)}</ol>
      : answered.length ? <EmptyState title="Nenhum exercício para retomar" description={`Todos os exercícios respondidos estão com ${ATTENTION_THRESHOLD}% de acerto ou mais.`} />
      : <EmptyState title="Ainda não há respostas" description="Quando os participantes responderem, os exercícios com mais erros aparecem aqui." />}
    <p className="panel-foot">{[
      hidden > 0 ? `Mais ${plural(hidden, 'exercício', 'exercícios')} abaixo de ${ATTENTION_THRESHOLD}% em Resultados.` : null,
      unanswered > 0 ? `${plural(unanswered, 'exercício ainda sem respostas', 'exercícios ainda sem respostas')}.` : null,
      'Acerto inclui repetições.',
    ].filter(Boolean).join(' ')}</p>
  </section>;
}

function AttentionRow({ row, position, module }: { row: ExerciseRow; position: number; module: string | undefined }) {
  const { exercise, metrics } = row;
  const summary = `${plural(metrics.correct, 'acerto', 'acertos')} em ${plural(metrics.responses, 'resposta', 'respostas')}`;
  return <li className="rank-row">
    <span className="rank-position" aria-hidden="true">{position}</span>
    <div className="rank-name"><Link href={`/resultados?exerciseId=${encodeURIComponent(exercise.id)}`}>{exercise.title}</Link>{module ? <small>{module}</small> : null}</div>
    <Meter value={metrics.accuracy} label={`${exercise.title}: ${percentage(metrics.accuracy)} de acerto`} />
    <div className="rank-value"><strong>{percentage(metrics.accuracy)}</strong><small>{summary}</small></div>
  </li>;
}

/** Uma barra dividida (≤ 3 partes, em ordem): não iniciado → em andamento → concluído. */
export function ParticipationSummary({ report }: { report: AdminReport }) {
  const total = report.participants.length;
  const parts = (['completed', 'started', 'pending'] as const).map(status => ({
    status, label: statusLabels[status], count: report.participants.filter(person => person.status === status).length,
  }));
  return <section className="panel" aria-labelledby="participation-title">
    <div className="panel-heading"><div><p className="eyebrow">Participação</p><h2 id="participation-title">Situação dos participantes</h2></div>
      <Link href="/participantes">Ver participantes →</Link></div>
    {total === 0 ? <EmptyState title="Nenhum participante vinculado" /> : <div className="participation">
      <div className="segmented" aria-hidden="true">{parts.filter(part => part.count > 0).map(part => {
        const width = share(part.count, total);
        return <div key={part.status} className={`segment ${part.status}`} style={{ flexGrow: part.count }} title={`${part.label}: ${part.count}`}>
          {width >= 14 ? <span>{part.count}</span> : null}
        </div>;
      })}</div>
      <ul className="segment-legend">{parts.map(part => <li key={part.status}>
        <i className={`swatch ${part.status}`} aria-hidden="true" /><span>{part.label}</span>
        <strong>{part.count}</strong><small>{percentage(Math.round(share(part.count, total)))}</small>
      </li>)}</ul>
    </div>}
    <p className="panel-foot">Concluir indica participação nas atividades, não certificação de segurança.</p>
  </section>;
}

/** Uma linha por módulo: cresce com os módulos, não com os exercícios. */
export function ModuleOverview({ report }: { report: AdminReport }) {
  const exercisesPerModule = new Map<string, number>();
  for (const row of report.exercises) exercisesPerModule.set(row.exercise.moduleId, (exercisesPerModule.get(row.exercise.moduleId) ?? 0) + 1);
  return <section className="panel" aria-labelledby="modules-title">
    <div className="panel-heading"><div><p className="eyebrow">Desempenho por tema</p><h2 id="modules-title">Módulos</h2></div>
      <Link href="/simulacoes">Ver simulações →</Link></div>
    {report.modules.length === 0 ? <EmptyState title="Nenhum módulo disponível" /> : <ul className="module-list">
      <li className="module-row module-head" aria-hidden="true"><span>Módulo</span><span>Acerto</span><span /><span className="module-stats"><span>Participantes</span><span>Respostas</span><span>Concluídas</span></span></li>
      {report.modules.map(row => {
        const count = exercisesPerModule.get(row.module.id) ?? 0;
        return <li key={row.module.id} className="module-row">
          <div className="rank-name"><span>{row.module.title}</span><small>{plural(count, 'exercício', 'exercícios')}</small></div>
          <Meter value={row.metrics.accuracy} label={`${row.module.title}: ${percentage(row.metrics.accuracy)} de acerto`} />
          <div className="rank-value"><strong>{percentage(row.metrics.accuracy)}</strong><small>{row.metrics.responses ? 'de acerto' : 'sem respostas'}</small></div>
          <dl className="module-stats">
            <div><dt>Participantes</dt><dd>{row.participants}</dd></div>
            <div><dt>Respostas</dt><dd>{row.metrics.responses}</dd></div>
            <div><dt>Concluídas</dt><dd>{row.completedActivities}</dd></div>
          </dl>
        </li>;
      })}
    </ul>}
  </section>;
}
