import { z } from 'zod';
import type { CreatedExercise, ExerciseDraft, ScenarioChannel, ScenarioSenderMode } from '@aex/types';
import { contentIdSchema } from './content';
import { singleLine } from './scenario';

/** Quem pode aparecer como remetente em cada canal (o app não lê os outros formatos). */
export const SENDER_MODES: Record<ScenarioChannel, readonly ScenarioSenderMode[]> = {
  chat: ['unknown', 'named', 'claims'],
  sms: ['unknown', 'named'],
  email: ['unknown', 'named'],
  call: ['unknown', 'claims'],
};

export const DRAFT_LIMITS = {
  title: [3, 120],
  sender: [2, 60],
  subject: [3, 120],
  message: [10, 1000],
  question: [5, 200],
  optionText: [2, 200],
  explanation: [10, 600],
  options: [2, 4],
} as const;

const text = (limits: readonly [number, number], label: string) =>
  z
    .string()
    .transform(singleLine)
    .pipe(
      z
        .string()
        .min(limits[0], `${label}: escreva pelo menos ${limits[0]} caracteres.`)
        .max(limits[1], `${label}: use no máximo ${limits[1]} caracteres.`),
    );

const optionSchema = z
  .object({
    text: text(DRAFT_LIMITS.optionText, 'Alternativa'),
    level: z.enum(['ideal', 'partial', 'wrong'], 'Classifique a alternativa.'),
    explanation: text(DRAFT_LIMITS.explanation, 'Explicação'),
  })
  .strict();

const baseSchema = z
  .object({
    moduleId: z.uuid('Escolha o módulo.'),
    title: text(DRAFT_LIMITS.title, 'Título'),
    channel: z.enum(['chat', 'sms', 'email', 'call'], 'Escolha o tipo de situação.'),
    senderMode: z.enum(['unknown', 'named', 'claims'], 'Escolha quem envia.'),
    sender: z.string().transform(singleLine),
    subject: z.string().transform(singleLine),
    message: text(DRAFT_LIMITS.message, 'Mensagem'),
    question: text(DRAFT_LIMITS.question, 'Pergunta'),
    options: z
      .array(optionSchema)
      .min(DRAFT_LIMITS.options[0], 'Escreva pelo menos 2 alternativas.')
      .max(DRAFT_LIMITS.options[1], 'Use no máximo 4 alternativas.'),
  })
  .strict();

interface Issue {
  path: (string | number)[];
  message: string;
}

const str = (value: unknown) => (typeof value === 'string' ? singleLine(value) : '');

/**
 * Regras que cruzam campos. Rodam também sobre um rascunho incompleto, para o
 * passo a passo apontar todos os problemas de uma vez.
 */
function crossFieldIssues(value: unknown): Issue[] {
  if (!value || typeof value !== 'object') return [];
  const draft = value as Record<string, unknown>;
  const issues: Issue[] = [];
  const channel = draft.channel as ScenarioChannel;
  const mode = draft.senderMode as ScenarioSenderMode;
  if (channel in SENDER_MODES && !SENDER_MODES[channel].includes(mode))
    issues.push({ path: ['senderMode'], message: 'Escolha quem envia.' });
  const sender = str(draft.sender);
  if (mode === 'named' || mode === 'claims') {
    const [min, max] = DRAFT_LIMITS.sender;
    if (sender.length < min || sender.length > max)
      issues.push({ path: ['sender'], message: `Remetente: use de ${min} a ${max} caracteres.` });
    // ":" separa o remetente do texto no formato do cenário; aspas delimitam o assunto.
    else if (/[:“”"]/.test(sender))
      issues.push({ path: ['sender'], message: 'Remetente: não use dois-pontos nem aspas.' });
    else if (mode === 'claims' && channel === 'chat' && !/^(sua|seu|o|a) \S/i.test(sender))
      issues.push({ path: ['sender'], message: 'Comece com sua, seu, o ou a. Exemplo: sua filha.' });
  }
  if (channel === 'email') {
    const subject = str(draft.subject);
    const [min, max] = DRAFT_LIMITS.subject;
    if (subject.length < min || subject.length > max)
      issues.push({ path: ['subject'], message: `Assunto: use de ${min} a ${max} caracteres.` });
    else if (/[“”"]/.test(subject)) issues.push({ path: ['subject'], message: 'Assunto: não use aspas.' });
  }
  if (Array.isArray(draft.options)) {
    const options = draft.options as Record<string, unknown>[];
    const ideal = options.filter((option) => option?.level === 'ideal').length;
    if (options.length >= DRAFT_LIMITS.options[0] && ideal !== 1)
      issues.push({
        path: ['options'],
        message: ideal === 0 ? 'Marque qual alternativa é a ideal.' : 'Marque apenas uma alternativa como ideal.',
      });
    const seen = new Set<string>();
    options.forEach((option, index) => {
      const key = str(option?.text).toLocaleLowerCase('pt-BR');
      if (key && seen.has(key)) issues.push({ path: ['options', index, 'text'], message: 'Esta alternativa repete outra.' });
      seen.add(key);
    });
  }
  return issues;
}

export const exerciseDraftSchema = baseSchema
  .superRefine((draft, context) => {
    for (const issue of crossFieldIssues(draft)) context.addIssue({ code: 'custom', ...issue });
  })
  .transform((draft) => ({
    ...draft,
    sender: draft.senderMode === 'unknown' ? '' : draft.sender,
    subject: draft.channel === 'email' ? draft.subject : '',
  })) satisfies z.ZodType<ExerciseDraft, unknown>;

export const createdExerciseSchema = z
  .object({ id: contentIdSchema, moduleId: contentIdSchema, title: z.string().min(1) })
  .strict() satisfies z.ZodType<CreatedExercise>;

/** Todos os problemas do rascunho, com o caminho do campo ("options.1.text"). */
export function draftIssues(value: unknown): { path: string; message: string }[] {
  const base = baseSchema.safeParse(value);
  const issues: Issue[] = base.success ? [] : base.error.issues.map((issue) => ({ path: issue.path.map((key) => (typeof key === 'symbol' ? '' : key)), message: issue.message }));
  const seen = new Set(issues.map((issue) => issue.path.join('.')));
  for (const issue of crossFieldIssues(value)) if (!seen.has(issue.path.join('.'))) issues.push(issue);
  return issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
}
