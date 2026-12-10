import { createdExerciseSchema } from '@aex/validation';
import type { CreatedExercise, ExerciseDraft } from '@aex/types';

type Request = (path: string, init?: RequestInit) => Promise<Response>;
export type Issue = { path: string; message: string };
export type CreateOutcome =
  | { kind: 'created'; exercise: CreatedExercise }
  | { kind: 'invalid'; issues: Issue[] }
  | { kind: 'module' }
  | { kind: 'error' };
export type ArchiveOutcome = 'archived' | 'missing' | 'error';

function issuesFrom(body: unknown): Issue[] {
  if (!body || typeof body !== 'object' || !('issues' in body) || !Array.isArray(body.issues)) return [];
  return body.issues.filter((issue): issue is Issue =>
    !!issue && typeof issue === 'object' && typeof (issue as Issue).path === 'string' && typeof (issue as Issue).message === 'string');
}

/** The caller supplies an authenticated, no-store request made only on Next's server. */
export function createExerciseAuthoringClient(request: Request, organizationId: string) {
  const base = `/organizations/${encodeURIComponent(organizationId)}/admin/exercises`;
  return {
    async create(draft: ExerciseDraft): Promise<CreateOutcome> {
      const response = await request(base, { method: 'POST', body: JSON.stringify(draft) });
      if (response.status === 400) return { kind: 'invalid', issues: issuesFrom(await response.json().catch(() => null)) };
      if (response.status === 404) return { kind: 'module' };
      if (!response.ok) return { kind: 'error' };
      const parsed = createdExerciseSchema.safeParse(await response.json().catch(() => null));
      return parsed.success ? { kind: 'created', exercise: parsed.data } : { kind: 'error' };
    },
    async archive(id: string): Promise<ArchiveOutcome> {
      const response = await request(`${base}/${encodeURIComponent(id)}/archive`, { method: 'POST' });
      if (response.status === 404 || response.status === 400) return 'missing';
      return response.ok ? 'archived' : 'error';
    },
  };
}

export const archiveMessages: Record<ArchiveOutcome, { text: string; success: boolean }> = {
  archived: { text: 'Exercício arquivado. Ele não aparece mais no aplicativo; as respostas já registradas continuam nos relatórios.', success: true },
  missing: { text: 'Este exercício não foi encontrado ou já estava arquivado.', success: false },
  error: { text: 'Não foi possível arquivar agora. Tente novamente em instantes.', success: false },
};
