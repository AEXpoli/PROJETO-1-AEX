import Link from 'next/link';
import { EmptyState, PageHeading } from '../../../../components/Report';
import { ExerciseWizard } from '../../../../components/ExerciseWizard';
import { adminService } from '../../../../services/service';
import { reportMode } from '../../../../services/apiAdminService';

export default async function NewExercisePage() {
  const report = await adminService.getReport();
  const modules = report.modules.map(({ module }) => ({ id: module.id, title: module.title }));
  return <>
    <p className="breadcrumb"><Link href="/simulacoes">← Simulações</Link></p>
    <PageHeading section="Simulações" title="Criar exercício novo"
      description="Monte uma situação fictícia em 5 passos: o tipo, a mensagem, as alternativas, a classificação de cada uma e a revisão final." />
    {modules.length === 0
      ? <EmptyState title="Nenhum módulo publicado" description="Publique um módulo antes de criar exercícios." />
      : <ExerciseWizard modules={modules} demo={reportMode(process.env.ADMIN_DATA_MODE) === 'demo'} />}
  </>;
}
