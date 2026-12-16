import Link from 'next/link';
import { EmptyState, PageHeading, percentage } from '../../../components/Report';
import { ArchiveExerciseButton } from '../../../components/ArchiveExerciseButton';
import { ClearExerciseDraft } from '../../../components/ClearExerciseDraft';
import { adminService } from '../../../services/service';
import { reportMode } from '../../../services/apiAdminService';
import { archiveMessages, type ArchiveOutcome } from '../../../services/exerciseAuthoring';

const isArchiveOutcome = (value: unknown): value is ArchiveOutcome => typeof value === 'string' && value in archiveMessages;

export default async function SimulationsPage({ searchParams }: { searchParams: Promise<{ criado?: string; arquivado?: string }> }) {
  const [report, params] = await Promise.all([adminService.getReport(), searchParams]);
  const demo = reportMode(process.env.ADMIN_DATA_MODE) === 'demo';
  const created = params.criado ? report.exercises.find(({ exercise }) => exercise.id === params.criado)?.exercise : undefined;
  const archived = isArchiveOutcome(params.arquivado) ? archiveMessages[params.arquivado] : null;
  return <>
    <div className="heading-with-action">
      <PageHeading section="Simulações" title="Exercícios e simulações" description="Situações educativas e desempenho registrado nos exercícios." />
      {!demo && <Link className="button-link" href="/simulacoes/novo">+ Criar exercício novo</Link>}
    </div>
    {params.criado && <>
      <ClearExerciseDraft />
      <p className="auth-success" role="status">{created ? <>Exercício <strong>“{created.title}”</strong> publicado. Ele já aparece no aplicativo, no fim do módulo.</> : 'Exercício publicado. Ele já aparece no aplicativo.'}</p>
    </>}
    {archived && <p className={archived.success ? 'auth-success' : 'auth-alert'} role={archived.success ? 'status' : 'alert'}>{archived.text}</p>}
    <p className="section-label">{report.exercises.length} simulações · {report.modules.length} módulos</p>
    {report.exercises.length === 0 ? <EmptyState title="Nenhuma simulação disponível" /> : <div className="simulation-list">{report.exercises.map(({ exercise, metrics }, index) => (
      <article className={exercise.id === params.criado ? 'panel simulation highlighted' : 'panel simulation'} key={exercise.id}>
        <div className="simulation-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</div>
        <div className="simulation-content"><p className="eyebrow">{report.modules.find(row => row.module.id === exercise.moduleId)?.module.title} · {exercise.available ? 'Disponível' : 'Fora do catálogo atual'}</p><h2>{exercise.title}</h2>
          <details><summary>Ver cenário educativo</summary><div className="scenario"><p>{exercise.scenario}</p><p><strong>Pergunta:</strong> {exercise.question}</p><ul>{exercise.options.map((option) => <li key={option.id}>{option.label}</li>)}</ul><p className="caption">Situação educativa. Endereços exibidos apenas como texto.</p></div></details>
        </div>
        <div className="simulation-side">
          <dl className="simulation-stats"><div><dt>Respostas</dt><dd>{metrics.responses}</dd></div><div><dt>Acertos</dt><dd>{percentage(metrics.accuracy)}</dd></div></dl>
          {exercise.available && !demo && <ArchiveExerciseButton id={exercise.id} title={exercise.title} />}
        </div>
      </article>
    ))}</div>}
  </>;
}
