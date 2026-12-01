import { EmptyState, PageHeading, percentage } from '../../../components/Report';
import { adminService } from '../../../services/service';

const categories = { phishing: 'Phishing', 'social-engineering': 'Engenharia social' };

export default async function SimulationsPage() {
  const report = await adminService.getReport();
  return <>
    <PageHeading section="Simulações" title="Exercícios e simulações" description="Catálogo publicado de situações educativas sobre golpes digitais." />
    <p className="section-label">{report.exercises.length} simulações</p>
    {report.exercises.length === 0 ? <EmptyState title="Nenhuma simulação disponível" /> : <div className="simulation-list">{report.exercises.map(({ exercise, metrics }, index) => (
      <article className="panel simulation" key={exercise.id}>
        <div className="simulation-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</div>
        <div className="simulation-content"><p className="eyebrow">{exercise.category ? categories[exercise.category] : 'Sem categoria'}</p><h2>{exercise.title}</h2>
          <details><summary>Ver cenário educativo</summary><div className="scenario"><p>{exercise.scenario}</p><p><strong>Pergunta:</strong> {exercise.question}</p><ul>{exercise.options.map((option) => <li key={option.id}>{option.label}</li>)}</ul><p className="caption">Conteúdo fictício. Endereços exibidos apenas como texto.</p></div></details>
        </div>
        <dl className="simulation-stats"><div><dt>Respostas</dt><dd>{metrics.responses}</dd></div><div><dt>Acertos</dt><dd>{percentage(metrics.accuracy)}</dd></div></dl>
      </article>
    ))}</div>}
  </>;
}
