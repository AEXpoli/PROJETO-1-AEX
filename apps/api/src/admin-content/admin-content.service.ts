import { BadRequestException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { CreatedExercise } from '@aex/types';
import { composeScenario, draftIssues, exerciseDraftSchema } from '@aex/validation';
import { SupabaseService } from '../supabase/supabase.service';
import { UUID_PATTERN } from '../auth/auth.types';

const unavailable = () => new ServiceUnavailableException('Não foi possível salvar o exercício. Tente novamente.');
const timeout = () => AbortSignal.timeout(5000);

/**
 * Autoria do catálogo educativo. Módulos e exercícios são compartilhados por todo o
 * aplicativo (não pertencem a uma organização), como as seeds.
 */
@Injectable()
export class AdminContentService {
  constructor(private readonly supabase: SupabaseService) {}

  async create(body: unknown): Promise<CreatedExercise> {
    const parsed = exerciseDraftSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException({ message: 'Exercício incompleto.', issues: draftIssues(body) });
    const draft = parsed.data;
    const db = this.supabase.client;

    const learningModule = await db.from('learning_modules').select('id').eq('id', draft.moduleId).eq('status', 'published')
      .retry(false).abortSignal(timeout()).maybeSingle();
    if (learningModule.error) throw unavailable();
    if (!learningModule.data) throw new NotFoundException('Módulo indisponível.');

    const last = await db.from('exercises').select('sort_order').eq('module_id', draft.moduleId)
      .order('sort_order', { ascending: false }).limit(1).retry(false).abortSignal(timeout()).maybeSingle();
    if (last.error) throw unavailable();

    // Sem transação pela API REST: nasce como rascunho (invisível no app), recebe as
    // alternativas e só então é publicado. Se algo falhar, o rascunho é apagado.
    const created = await db.from('exercises').insert({
      module_id: draft.moduleId,
      title: draft.title,
      scenario: composeScenario(draft),
      question: draft.question,
      sort_order: (last.data?.sort_order ?? -1) + 1,
      status: 'draft',
      category: draft.channel === 'call' ? 'social-engineering' : 'phishing',
    }).select('id').abortSignal(timeout()).single();
    if (created.error) throw unavailable();
    const id = created.data.id;

    const options = await db.from('exercise_options').insert(draft.options.map((option, index) => ({
      exercise_id: id,
      option_text: option.text,
      is_correct: option.level === 'ideal',
      explanation: option.explanation,
      sort_order: index,
    }))).abortSignal(timeout());
    if (options.error) return this.discard(id);

    const published = await db.from('exercises').update({ status: 'published' }).eq('id', id).eq('status', 'draft')
      .select('id').abortSignal(timeout());
    if (published.error || published.data.length !== 1) return this.discard(id);
    return { id, moduleId: draft.moduleId, title: draft.title };
  }

  /** Tira o exercício do app. Respostas já registradas continuam nos relatórios. */
  async archive(id: string): Promise<{ id: string; status: 'archived' }> {
    if (!UUID_PATTERN.test(id)) throw new BadRequestException('Exercício inválido.');
    const { data, error } = await this.supabase.client.from('exercises').update({ status: 'archived' })
      .eq('id', id).eq('status', 'published').select('id').abortSignal(timeout());
    if (error) throw unavailable();
    if (data.length !== 1) throw new NotFoundException('Exercício não encontrado ou já arquivado.');
    return { id, status: 'archived' };
  }

  private async discard(id: string): Promise<never> {
    // As alternativas saem junto (on delete cascade).
    await this.supabase.client.from('exercises').delete().eq('id', id).eq('status', 'draft').abortSignal(timeout());
    throw unavailable();
  }
}
