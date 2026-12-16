import { composeScenario, describeScenario, draftIssues, exerciseDraftSchema, scenarioIsCall } from '../src';

const draft = {
  moduleId: 'a5400000-0000-4000-8000-000000000004',
  title: 'Filha pede Pix',
  channel: 'chat',
  senderMode: 'claims',
  sender: 'sua filha',
  subject: '',
  message: 'Mãe, troquei de número.\n\nPode me mandar um Pix agora?',
  question: 'O que você deve fazer?',
  options: [
    { text: 'Fazer o Pix', level: 'wrong', explanation: 'Golpistas usam a pressa para evitar a confirmação.' },
    { text: 'Ligar para o número antigo', level: 'ideal', explanation: 'Confirmar pelo contato conhecido é o mais seguro.' },
  ],
};
const paths = (value: unknown) => draftIssues(value).map((issue) => issue.path);

describe('Exercise drafts written in the admin panel', () => {
  it('accepts a complete draft and normalizes spaces', () => {
    const parsed = exerciseDraftSchema.parse(draft);
    expect(parsed.message).toBe('Mãe, troquei de número. Pode me mandar um Pix agora?');
    expect(draftIssues(draft)).toEqual([]);
  });

  it('requires exactly one ideal option', () => {
    const none = { ...draft, options: draft.options.map((option) => ({ ...option, level: 'partial' })) };
    const two = { ...draft, options: draft.options.map((option) => ({ ...option, level: 'ideal' })) };
    expect(draftIssues(none)).toContainEqual({ path: 'options', message: 'Marque qual alternativa é a ideal.' });
    expect(draftIssues(two)).toContainEqual({ path: 'options', message: 'Marque apenas uma alternativa como ideal.' });
  });

  it('reports every problem at once, with the field path', () => {
    const value = { ...draft, title: '', message: 'curto', options: [{ text: '', level: '', explanation: '' }, draft.options[1]] };
    expect(paths(value)).toEqual(expect.arrayContaining(['title', 'message', 'options.0.text', 'options.0.level', 'options.0.explanation']));
  });

  it('rejects repeated options, extra fields and senders the app cannot read', () => {
    expect(paths({ ...draft, options: [draft.options[1], { ...draft.options[0], text: ' ligar para o NÚMERO antigo ' }] })).toContain('options.1.text');
    expect(exerciseDraftSchema.safeParse({ ...draft, correctOptionId: 'x' }).success).toBe(false);
    expect(paths({ ...draft, channel: 'sms', senderMode: 'claims' })).toContain('senderMode');
    expect(paths({ ...draft, sender: 'Banco: Azul' })).toContain('sender');
    expect(paths({ ...draft, sender: 'filha' })).toContain('sender');
    expect(paths({ ...draft, channel: 'email', senderMode: 'unknown', subject: 'Assunto "x"' })).toContain('subject');
  });

  it('drops sender and subject that the chosen channel does not use', () => {
    const parsed = exerciseDraftSchema.parse({ ...draft, senderMode: 'unknown', subject: 'Sobra' });
    expect(parsed.sender).toBe('');
    expect(parsed.subject).toBe('');
  });

  it('composes text that the app reads back with the same sender and channel', () => {
    const email = { channel: 'email', senderMode: 'named', sender: 'Loja Online', subject: 'Pedido confirmado', message: 'Seu pedido saiu. Ao abrir o link, a página pede sua senha.' } as const;
    const text = composeScenario(email);
    expect(text).toBe('E-mail fictício de Loja Online com o assunto “Pedido confirmado”: Seu pedido saiu. Ao abrir o link, a página pede sua senha.');
    expect(describeScenario(text, scenarioIsCall('', text))).toEqual({
      channel: 'email', sender: 'Loja Online', subject: 'Pedido confirmado', parts: ['Seu pedido saiu.'], note: 'Ao abrir o link, a página pede sua senha.',
    });
    expect(scenarioIsCall('Ligação', composeScenario({ ...email, channel: 'sms' }))).toBe(false);
    expect(scenarioIsCall('', composeScenario({ ...email, channel: 'call', senderMode: 'unknown' }))).toBe(true);
  });
});
