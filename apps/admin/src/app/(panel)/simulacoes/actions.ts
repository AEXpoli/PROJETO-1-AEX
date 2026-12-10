'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { exerciseDraftSchema, draftIssues } from '@aex/validation';
import { requireAdmin } from '../../../auth/server';
import { authConfig } from '../../../auth/config';
import { AccessError, apiRequest, UUID } from '../../../auth/core';
import { reportMode } from '../../../services/apiAdminService';
import { createExerciseAuthoringClient, type ArchiveOutcome, type CreateOutcome, type Issue } from '../../../services/exerciseAuthoring';

export type CreateExerciseState = { message: string; issues: Issue[] };

async function authoringClient() {
  // The organization comes from the revalidated session, never from the form.
  const { token, organization } = await requireAdmin();
  return createExerciseAuthoringClient((path, init) => apiRequest(authConfig().api, token, path, init), organization.id);
}

function accessRedirect(error: unknown) {
  if (error instanceof AccessError && error.kind === 'session') redirect('/login?reason=session');
  if (error instanceof AccessError && error.kind === 'denied') redirect('/acesso-nao-autorizado');
}

export async function createExercise(_state: CreateExerciseState, data: FormData): Promise<CreateExerciseState> {
  if (reportMode(process.env.ADMIN_DATA_MODE) === 'demo')
    return { message: 'No ambiente de demonstração não é possível publicar exercícios.', issues: [] };
  const raw = data.get('draft');
  let value: unknown;
  try { value = JSON.parse(typeof raw === 'string' ? raw : ''); }
  catch { return { message: 'Não foi possível ler o exercício. Recarregue a página e tente novamente.', issues: [] }; }
  const draft = exerciseDraftSchema.safeParse(value);
  if (!draft.success) return { message: 'Revise os campos indicados antes de publicar.', issues: draftIssues(value) };

  let outcome: CreateOutcome;
  try { outcome = await (await authoringClient()).create(draft.data); }
  catch (error) { accessRedirect(error); outcome = { kind: 'error' }; }

  if (outcome.kind === 'invalid') return { message: 'Revise os campos indicados antes de publicar.', issues: outcome.issues };
  if (outcome.kind === 'module') return { message: 'O módulo escolhido não está mais disponível. Escolha outro.', issues: [{ path: 'moduleId', message: 'Escolha outro módulo.' }] };
  if (outcome.kind === 'error') return { message: 'Não foi possível publicar agora. Nada foi salvo; tente novamente em instantes.', issues: [] };
  revalidatePath('/simulacoes');
  revalidatePath('/');
  redirect(`/simulacoes?criado=${outcome.exercise.id}`);
}

export async function archiveExercise(data: FormData) {
  const id = data.get('exercise_id');
  let outcome: ArchiveOutcome = 'missing';
  if (typeof id === 'string' && UUID.test(id) && reportMode(process.env.ADMIN_DATA_MODE) !== 'demo') {
    try { outcome = await (await authoringClient()).archive(id); }
    catch (error) { accessRedirect(error); outcome = 'error'; }
  }
  revalidatePath('/simulacoes');
  revalidatePath('/');
  redirect(`/simulacoes?arquivado=${outcome}`);
}
