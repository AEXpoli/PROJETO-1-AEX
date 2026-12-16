'use client';

import Link from 'next/link';
import { useActionState, useEffect, useRef, useState, type ReactNode } from 'react';
import type { ExerciseOptionLevel, ScenarioChannel, ScenarioSenderMode } from '@aex/types';
import { composeScenario, describeScenario, draftIssues, DRAFT_LIMITS, scenarioIsCall, SENDER_MODES } from '@aex/validation';
import { createExercise, type CreateExerciseState } from '../app/(panel)/simulacoes/actions';
import { PendingButton } from './PendingButton';
import { ScenarioPreview } from './ScenarioPreview';

type Level = ExerciseOptionLevel | '';
interface OptionState { key: number; text: string; level: Level; explanation: string }
interface WizardState {
  channel: ScenarioChannel | '';
  senderMode: ScenarioSenderMode;
  sender: string;
  subject: string;
  message: string;
  question: string;
  options: OptionState[];
  moduleId: string;
  title: string;
}
export interface WizardModule { id: string; title: string }

import { DRAFT_STORAGE_KEY } from './exerciseDraftKey';

const STEPS = [
  { title: 'Tipo de situação', short: 'Tipo', intro: 'Como a situação chega até a pessoa? O app mostra uma tela diferente para cada tipo.' },
  { title: 'A situação', short: 'Situação', intro: 'Quem envia e o que diz. A prévia ao lado mostra como fica no aplicativo.' },
  { title: 'Pergunta e alternativas', short: 'Alternativas', intro: 'O que a pessoa deve decidir e as opções de resposta, de 2 a 4.' },
  { title: 'Classificar as alternativas', short: 'Classificação', intro: 'Diga qual é a ideal, quais são menos indicadas e quais são erradas, e explique cada uma.' },
  { title: 'Revisar e publicar', short: 'Publicar', intro: 'Dê um nome, escolha o módulo e confira tudo antes de publicar.' },
] as const;
const LAST = STEPS.length - 1;

const CHANNELS: { value: ScenarioChannel; title: string; description: string; icon: ReactNode }[] = [
  { value: 'chat', title: 'Conversa por aplicativo', description: 'Mensagem em aplicativo de conversa (como o WhatsApp), de contato ou número novo.',
    icon: <path d="M4 5h16v10H9l-5 4z" /> },
  { value: 'sms', title: 'SMS', description: 'Mensagem de texto de um número ou de uma empresa.',
    icon: <><rect x="7" y="3" width="10" height="18" rx="2" /><path d="M10 7h4M10 10h4" /></> },
  { value: 'email', title: 'E-mail', description: 'Mensagem com remetente e assunto.',
    icon: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></> },
  { value: 'call', title: 'Ligação', description: 'Alguém liga. O app mostra a chamada e as falas como legenda.',
    icon: <path d="M6 3h3l2 5-2 1a11 11 0 0 0 6 6l1-2 5 2v3a2 2 0 0 1-2 2A17 17 0 0 1 4 5a2 2 0 0 1 2-2z" /> },
];

const SENDER_COPY: Record<ScenarioChannel, Partial<Record<ScenarioSenderMode, { label: string; hint: string; field?: string; placeholder?: string }>>> = {
  chat: {
    unknown: { label: 'Número desconhecido', hint: 'O topo da conversa mostra “Número desconhecido”.' },
    named: { label: 'Contato salvo no celular', hint: 'Alguém da agenda, com nome.', field: 'Nome do contato', placeholder: 'Ana Paula' },
    claims: { label: 'Alguém que diz ser parente ou conhecido', hint: 'O app mostra o parentesco no lugar do nome.', field: 'Diz ser…', placeholder: 'sua filha' },
  },
  sms: {
    unknown: { label: 'Número desconhecido', hint: 'O topo mostra “Número desconhecido”.' },
    named: { label: 'Empresa ou remetente identificado', hint: 'O nome aparece no topo da mensagem.', field: 'Nome do remetente', placeholder: 'Banco Azul' },
  },
  email: {
    unknown: { label: 'Remetente desconhecido', hint: 'Aparece “De: Remetente desconhecido”.' },
    named: { label: 'Remetente identificado', hint: 'O nome aparece em “De:”.', field: 'Nome do remetente', placeholder: 'Loja Online' },
  },
  call: {
    unknown: { label: 'Número desconhecido', hint: 'A chamada aparece sem identificação.' },
    claims: { label: 'Alguém que diz ser de uma empresa ou da família', hint: 'Complete a frase “Uma pessoa que diz ser…”. Palavras com inicial maiúscula no fim viram o nome na chamada.', field: 'Diz ser…', placeholder: 'da Central do Banco Azul' },
  },
};

const MESSAGE_COPY: Record<ScenarioChannel, { label: string; hint: string; placeholder: string }> = {
  chat: { label: 'Mensagem recebida', hint: 'Frases curtas viram balões separados.', placeholder: 'Oi, mãe! Troquei de número. Pode me mandar um Pix agora? Depois te explico.' },
  sms: { label: 'Texto do SMS', hint: 'Uma frase começando com “Ao abrir…” no fim aparece como narração, fora do SMS.', placeholder: 'Compra de R$ 1.890,00 aprovada. Se não reconhece, cancele em https://cancelar-compra.invalid/' },
  email: { label: 'Texto do e-mail', hint: 'Uma frase começando com “Ao abrir…” no fim aparece como narração, fora do e-mail.', placeholder: 'Detectamos um acesso incomum. Confirme seus dados em até 24 horas: https://conta-segura.invalid/' },
  call: { label: 'O que a pessoa diz na ligação', hint: 'Escreva em primeira pessoa, como fala. O app mostra as falas em blocos, como legendas.', placeholder: 'Boa tarde, aqui é da central de segurança. Identificamos uma compra suspeita. Para cancelar, me diga o código que vai chegar por SMS.' },
};

const DEFAULT_QUESTIONS: Record<ScenarioChannel, string> = {
  chat: 'O que você deve fazer?', sms: 'O que você deve fazer?', email: 'O que você deve fazer?', call: 'O que você deve fazer durante a ligação?',
};

const LEVELS: { value: ExerciseOptionLevel; label: string; description: string; placeholder: string }[] = [
  { value: 'ideal', label: 'Ideal', description: 'A atitude mais segura. Conta como acerto.',
    placeholder: 'Ex.: Isso mesmo! Ligar para o número que você já conhece confirma quem está falando.' },
  { value: 'partial', label: 'Menos indicada', description: 'Ajuda um pouco, mas não é a melhor.',
    placeholder: 'Ex.: Ajuda, mas não basta: a pessoa pode saber dados seus. O mais seguro é confirmar pelo número antigo.' },
  { value: 'wrong', label: 'Errada', description: 'Coloca a pessoa em risco.',
    placeholder: 'Ex.: Cuidado: golpistas usam a pressa para que você não confirme. Antes de qualquer Pix, fale com a família.' },
];
const levelLabel = (level: Level) => LEVELS.find(item => item.value === level)?.label ?? 'Sem classificação';

let nextKey = 0;
const newOption = (): OptionState => ({ key: nextKey++, text: '', level: '', explanation: '' });
const initialState = (moduleId: string): WizardState => ({
  channel: '', senderMode: 'unknown', sender: '', subject: '', message: '', question: '',
  options: [newOption(), newOption(), newOption()], moduleId, title: '',
});

function toDraft(state: WizardState) {
  return {
    moduleId: state.moduleId, title: state.title, channel: state.channel, senderMode: state.senderMode,
    sender: state.sender, subject: state.subject, message: state.message, question: state.question,
    options: state.options.map(({ text, level, explanation }) => ({ text, level, explanation })),
  };
}

/** Em que passo o campo é preenchido (para mostrar o erro no lugar certo). */
function stepOf(path: string): number {
  if (path === 'channel') return 0;
  if (['senderMode', 'sender', 'subject', 'message'].includes(path)) return 1;
  if (path === 'question' || /^options\.\d+\.text$/.test(path)) return 2;
  if (path === 'options' || /^options\.\d+\.(level|explanation)$/.test(path)) return 3;
  return LAST;
}
const fieldId = (path: string) => `campo-${path.replace(/\./g, '-')}`;

function restore(raw: string | null, modules: readonly WizardModule[]): WizardState | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<WizardState>;
    if (!value || typeof value !== 'object' || !Array.isArray(value.options) || value.options.length < 2 || value.options.length > 4) return null;
    const text = (field: unknown) => (typeof field === 'string' ? field : '');
    const levels: Level[] = ['', 'ideal', 'partial', 'wrong'];
    const channel = (['chat', 'sms', 'email', 'call'] as const).find(item => item === value.channel) ?? '';
    const modes: ScenarioSenderMode[] = ['unknown', 'named', 'claims'];
    return {
      channel,
      senderMode: modes.find(mode => mode === value.senderMode) ?? 'unknown',
      sender: text(value.sender), subject: text(value.subject), message: text(value.message), question: text(value.question),
      options: value.options.map(option => ({ key: nextKey++, text: text(option?.text), explanation: text(option?.explanation),
        level: levels.find(level => level === option?.level) ?? '' })),
      moduleId: modules.some(item => item.id === value.moduleId) ? text(value.moduleId) : '',
      title: text(value.title),
    };
  } catch { return null; }
}

function FieldError({ path, issues }: { path: string; issues: Map<string, string> }) {
  const message = issues.get(path);
  return message ? <p className="field-error" id={`${fieldId(path)}-erro`}><span aria-hidden="true">! </span>{message}</p> : null;
}

function describedBy(path: string, issues: Map<string, string>, hint?: string) {
  return [hint, issues.has(path) ? `${fieldId(path)}-erro` : ''].filter(Boolean).join(' ') || undefined;
}

function Counter({ value, max }: { value: string; max: number }) {
  const length = value.replace(/\s+/g, ' ').trim().length;
  return <span className={length > max ? 'counter over' : 'counter'}>{length}/{max}</span>;
}

export function ExerciseWizard({ modules, demo }: { modules: readonly WizardModule[]; demo: boolean }) {
  const defaultModule = modules.length === 1 ? modules[0]?.id ?? '' : '';
  const [state, setState] = useState<WizardState>(() => initialState(defaultModule));
  const [step, setStep] = useState(0);
  const [visited, setVisited] = useState(0);
  const [checked, setChecked] = useState<Set<number>>(() => new Set());
  const [restored, setRestored] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [result, submit, pending] = useActionState<CreateExerciseState, FormData>(createExercise, { message: '', issues: [] });
  const heading = useRef<HTMLHeadingElement>(null);
  const loaded = useRef(false);
  const moved = useRef(false);

  // Rascunho guardado só neste navegador, para não perder o trabalho ao recarregar.
  useEffect(() => {
    const saved = restore(window.localStorage.getItem(DRAFT_STORAGE_KEY), modules);
    if (saved && (saved.channel || saved.message || saved.options.some(option => option.text))) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage só existe no navegador, depois da hidratação.
      setState(saved);
      setRestored(true);
    }
    loaded.current = true;
  }, [modules]);
  useEffect(() => {
    if (loaded.current) window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const dirty = state.channel !== '' || state.message !== '' || state.options.some(option => option.text !== '');
  const pendingRef = useRef(pending);
  useEffect(() => { pendingRef.current = pending; }, [pending]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { if (!pendingRef.current) event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  // Erros vindos do servidor: volta ao primeiro passo com problema.
  useEffect(() => {
    if (result.issues.length === 0) return;
    const first = Math.min(...result.issues.map(issue => stepOf(issue.path)));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- responde ao resultado da publicação.
    setChecked(previous => new Set([...previous, ...result.issues.map(issue => stepOf(issue.path))]));
    moved.current = true;
    setStep(first);
  }, [result]);

  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = false;
  }, [step]);

  const draft = toDraft(state);
  const allIssues = draftIssues(draft);
  const stepIssues = (index: number) => allIssues.filter(issue => stepOf(issue.path) === index);
  const visible = new Map<string, string>();
  for (const issue of allIssues) if (checked.has(stepOf(issue.path)) && !visible.has(issue.path)) visible.set(issue.path, issue.message);

  const scenario = state.channel ? composeScenario({ ...draft, channel: state.channel }) : '';
  const shown = state.channel ? describeScenario(scenario, scenarioIsCall(state.title, scenario)) : null;

  const update = (patch: Partial<WizardState>) => setState(previous => ({ ...previous, ...patch }));
  const updateOption = (key: number, patch: Partial<OptionState>) =>
    setState(previous => ({ ...previous, options: previous.options.map(option => option.key === key ? { ...option, ...patch } : option) }));
  const moveOption = (index: number, offset: number) => setState(previous => {
    const options = [...previous.options];
    const target = index + offset;
    if (target < 0 || target >= options.length) return previous;
    [options[index], options[target]] = [options[target] as OptionState, options[index] as OptionState];
    return { ...previous, options };
  });
  const shuffle = () => setState(previous => {
    const options = [...previous.options];
    for (let index = options.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [options[index], options[other]] = [options[other] as OptionState, options[index] as OptionState];
    }
    return { ...previous, options };
  });
  const chooseChannel = (channel: ScenarioChannel) => setState(previous => ({
    ...previous, channel,
    senderMode: SENDER_MODES[channel].includes(previous.senderMode) ? previous.senderMode : 'unknown',
    question: previous.question === '' || Object.values(DEFAULT_QUESTIONS).includes(previous.question) ? DEFAULT_QUESTIONS[channel] : previous.question,
  }));
  const chooseLevel = (key: number, level: ExerciseOptionLevel) => {
    // Só uma ideal: a anterior volta a ficar sem classificação, e o leitor de tela é avisado.
    const demoted = level === 'ideal' ? state.options.find(option => option.key !== key && option.level === 'ideal') : undefined;
    setAnnouncement(demoted ? `“${demoted.text}” deixou de ser a ideal. Classifique-a de novo.` : '');
    setState(previous => ({ ...previous, options: previous.options.map(option =>
      option.key === key ? { ...option, level } : option.key === demoted?.key ? { ...option, level: '' } : option) }));
  };

  const go = (target: number) => {
    moved.current = true;
    setAnnouncement('');
    setStep(target);
    setVisited(previous => Math.max(previous, target));
  };
  const next = () => {
    const issues = stepIssues(step);
    setChecked(previous => new Set(previous).add(step));
    if (issues.length > 0) {
      const first = issues[0]?.path ?? '';
      document.getElementById(fieldId(first))?.focus();
      return;
    }
    go(step + 1);
  };
  const discard = () => {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    setState(initialState(defaultModule));
    setChecked(new Set());
    setRestored(false);
    setVisited(0);
    go(0);
  };

  const errorsHere = [...visible.entries()].filter(([path]) => stepOf(path) === step);
  const ideal = state.options.filter(option => option.level === 'ideal').length;
  const copy = state.channel ? SENDER_COPY[state.channel] : null;
  const senderCopy = copy?.[state.senderMode];

  return <div className="wizard">
    <nav className="wizard-steps" aria-label="Etapas da criação">
      <ol>{STEPS.map((item, index) => {
        const status = index === step ? 'current' : index <= visited ? 'done' : 'upcoming';
        const content = <><span className="wizard-step-number" aria-hidden="true">{status === 'done' && index < step ? '✓' : index + 1}</span><span>{item.short}</span></>;
        return <li key={item.title} className={`wizard-step ${status}`}>
          {index <= visited && index !== step
            ? <button type="button" onClick={() => go(index)} aria-label={`Passo ${index + 1}: ${item.title}`}>{content}</button>
            : <span aria-current={index === step ? 'step' : undefined} aria-label={`Passo ${index + 1}: ${item.title}${index === step ? ' (atual)' : ''}`}>{content}</span>}
        </li>;
      })}</ol>
    </nav>

    {restored && <div className="wizard-restored" role="status">
      <span>Recuperamos o exercício que você começou neste navegador.</span>
      <button type="button" className="secondary-button" onClick={discard}>Começar do zero</button>
    </div>}
    {demo && <p className="auth-alert" role="note">Ambiente de demonstração: você pode montar o exercício e ver a prévia, mas a publicação fica desativada.</p>}

    <div className={shown && step > 0 ? 'wizard-body with-preview' : 'wizard-body'}>
      <section className="panel wizard-panel" aria-labelledby="wizard-titulo">
        <header className="wizard-head">
          <p className="eyebrow">Passo {step + 1} de {STEPS.length}</p>
          <h2 id="wizard-titulo" ref={heading} tabIndex={-1}>{STEPS[step]?.title}</h2>
          <p>{STEPS[step]?.intro}</p>
        </header>

        {errorsHere.length > 0 && <div className="wizard-errors" role="alert">
          <p><strong>Falta pouco.</strong> Corrija {errorsHere.length === 1 ? 'o item abaixo' : `os ${errorsHere.length} itens abaixo`} para continuar:</p>
          <ul>{errorsHere.map(([path, message]) => {
            // "options.1.level" → "Alternativa B: …", para saber de qual alternativa se trata.
            const option = /^options\.(\d+)\./.exec(path)?.[1];
            return <li key={path}><a href={`#${fieldId(path)}`}>{option === undefined ? message : `Alternativa ${String.fromCharCode(65 + Number(option))}: ${message}`}</a></li>;
          })}</ul>
        </div>}
        <p className="visually-hidden" role="status" aria-live="polite">{announcement}</p>

        {step === 0 && <fieldset className="channel-grid" id={fieldId('channel')} tabIndex={-1}>
          <legend className="visually-hidden">Tipo de situação</legend>
          {CHANNELS.map(channel => <label key={channel.value} className={state.channel === channel.value ? 'channel-card selected' : 'channel-card'}>
            <input type="radio" name="channel" value={channel.value} checked={state.channel === channel.value} onChange={() => chooseChannel(channel.value)} />
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{channel.icon}</svg>
            <strong>{channel.title}</strong>
            <span>{channel.description}</span>
          </label>)}
          <FieldError path="channel" issues={visible} />
        </fieldset>}

        {step === 1 && state.channel && <div className="wizard-fields">
          <fieldset className="choice-list" id={fieldId('senderMode')} tabIndex={-1}>
            <legend>{state.channel === 'call' ? 'Quem liga?' : 'Quem envia?'}</legend>
            {SENDER_MODES[state.channel].map(mode => {
              const item = copy?.[mode];
              return item ? <label key={mode} className={state.senderMode === mode ? 'choice selected' : 'choice'}>
                <input type="radio" name="senderMode" value={mode} checked={state.senderMode === mode} onChange={() => update({ senderMode: mode })} />
                <span><strong>{item.label}</strong><small>{item.hint}</small></span>
              </label> : null;
            })}
          </fieldset>
          {senderCopy?.field && <label className="field">
            <span>{senderCopy.field}</span>
            <input id={fieldId('sender')} value={state.sender} maxLength={DRAFT_LIMITS.sender[1] + 20} placeholder={senderCopy.placeholder}
              onChange={event => update({ sender: event.target.value })} aria-invalid={visible.has('sender')} aria-describedby={describedBy('sender', visible)} />
            <FieldError path="sender" issues={visible} />
          </label>}
          {state.channel === 'email' && <label className="field">
            <span>Assunto do e-mail</span>
            <input id={fieldId('subject')} value={state.subject} maxLength={DRAFT_LIMITS.subject[1] + 20} placeholder="Sua conta será bloqueada hoje"
              onChange={event => update({ subject: event.target.value })} aria-invalid={visible.has('subject')} aria-describedby={describedBy('subject', visible)} />
            <FieldError path="subject" issues={visible} />
          </label>}
          <label className="field">
            <span className="field-label-row">{MESSAGE_COPY[state.channel].label}<Counter value={state.message} max={DRAFT_LIMITS.message[1]} /></span>
            <textarea id={fieldId('message')} rows={7} value={state.message} placeholder={MESSAGE_COPY[state.channel].placeholder}
              onChange={event => update({ message: event.target.value })} aria-invalid={visible.has('message')} aria-describedby={describedBy('message', visible, 'dica-mensagem')} />
            <small id="dica-mensagem" className="hint">{MESSAGE_COPY[state.channel].hint} Use nomes, valores e endereços fictícios; endereços como https://exemplo.invalid/ aparecem destacados e nunca abrem.</small>
            <FieldError path="message" issues={visible} />
          </label>
        </div>}

        {step === 2 && <div className="wizard-fields">
          <label className="field">
            <span>Pergunta mostrada depois da situação</span>
            <input id={fieldId('question')} value={state.question} maxLength={DRAFT_LIMITS.question[1] + 20}
              onChange={event => update({ question: event.target.value })} aria-invalid={visible.has('question')} aria-describedby={describedBy('question', visible)} />
            <FieldError path="question" issues={visible} />
          </label>
          <fieldset className="option-list">
            <legend>Alternativas de resposta <small>({state.options.length} de {DRAFT_LIMITS.options[1]})</small></legend>
            <p className="hint">Escreva como ações curtas, na ordem em que vão aparecer. Você classifica cada uma no próximo passo.</p>
            {state.options.map((option, index) => <div key={option.key} className="option-row">
              <span className="option-letter" aria-hidden="true">{String.fromCharCode(65 + index)}</span>
              <label className="field">
                <span className="visually-hidden">Alternativa {String.fromCharCode(65 + index)}</span>
                <input id={fieldId(`options.${index}.text`)} value={option.text} maxLength={DRAFT_LIMITS.optionText[1] + 20}
                  placeholder={['Ligar para o número antigo e confirmar', 'Fazer o Pix na hora', 'Responder perguntando quem é', 'Ignorar e apagar a mensagem'][index]}
                  onChange={event => updateOption(option.key, { text: event.target.value })}
                  aria-invalid={visible.has(`options.${index}.text`)} aria-describedby={describedBy(`options.${index}.text`, visible)} />
                <FieldError path={`options.${index}.text`} issues={visible} />
              </label>
              <div className="option-tools">
                <button type="button" className="icon-button" onClick={() => moveOption(index, -1)} disabled={index === 0} aria-label={`Subir alternativa ${String.fromCharCode(65 + index)}`}>↑</button>
                <button type="button" className="icon-button" onClick={() => moveOption(index, 1)} disabled={index === state.options.length - 1} aria-label={`Descer alternativa ${String.fromCharCode(65 + index)}`}>↓</button>
                <button type="button" className="icon-button danger" disabled={state.options.length <= DRAFT_LIMITS.options[0]} aria-label={`Remover alternativa ${String.fromCharCode(65 + index)}`}
                  onClick={() => update({ options: state.options.filter(item => item.key !== option.key) })}>×</button>
              </div>
            </div>)}
            {state.options.length < DRAFT_LIMITS.options[1] && <button type="button" className="secondary-button add-option" onClick={() => update({ options: [...state.options, newOption()] })}>+ Adicionar alternativa</button>}
          </fieldset>
        </div>}

        {step === 3 && <div className="wizard-fields">
          <p className={ideal === 1 ? 'level-summary ok' : 'level-summary'} id={fieldId('options')} tabIndex={-1}>
            {ideal === 1 ? '✓ Uma alternativa ideal marcada.' : ideal === 0 ? 'Marque qual alternativa é a ideal.' : 'Só uma alternativa pode ser a ideal.'}
            {' '}No app, só a ideal conta como acerto. Quem escolher outra vê “Boa tentativa! Vamos aprender juntos.” e a explicação que você escrever.
          </p>
          {state.options.map((option, index) => {
            const level = LEVELS.find(item => item.value === option.level);
            const letter = String.fromCharCode(65 + index);
            return <fieldset key={option.key} className={`classify-card level-${option.level || 'none'}`}>
              <legend><span className="option-letter" aria-hidden="true">{letter}</span><span className="visually-hidden">Alternativa {letter}: </span>{option.text || <em>Alternativa sem texto</em>}</legend>
              <div className="level-options" role="radiogroup" aria-label={`Classificação da alternativa ${letter}`} id={fieldId(`options.${index}.level`)} tabIndex={-1}>
                {LEVELS.map(item => <label key={item.value} className={option.level === item.value ? `level-choice ${item.value} selected` : `level-choice ${item.value}`}>
                  <input type="radio" name={`level-${option.key}`} value={item.value} checked={option.level === item.value} onChange={() => chooseLevel(option.key, item.value)} />
                  <span><strong>{item.label}</strong><small>{item.description}</small></span>
                </label>)}
              </div>
              <FieldError path={`options.${index}.level`} issues={visible} />
              <label className="field">
                <span className="field-label-row">Explicação para quem escolher esta alternativa<Counter value={option.explanation} max={DRAFT_LIMITS.explanation[1]} /></span>
                <textarea id={fieldId(`options.${index}.explanation`)} rows={3} value={option.explanation}
                  placeholder={level?.placeholder ?? 'Classifique a alternativa para ver uma sugestão.'}
                  onChange={event => updateOption(option.key, { explanation: event.target.value })}
                  aria-invalid={visible.has(`options.${index}.explanation`)} aria-describedby={describedBy(`options.${index}.explanation`, visible)} />
                <FieldError path={`options.${index}.explanation`} issues={visible} />
              </label>
            </fieldset>;
          })}
        </div>}

        {step === LAST && <div className="wizard-fields">
          <label className="field">
            <span>Título do exercício</span>
            <input id={fieldId('title')} value={state.title} maxLength={DRAFT_LIMITS.title[1] + 20} placeholder="Ex.: Filha pede Pix de número novo"
              onChange={event => update({ title: event.target.value })} aria-invalid={visible.has('title')} aria-describedby={describedBy('title', visible, 'dica-titulo')} />
            <small id="dica-titulo" className="hint">Aparece na lista de atividades do app e nos relatórios.</small>
            <FieldError path="title" issues={visible} />
          </label>
          <label className="field">
            <span>Módulo</span>
            <select id={fieldId('moduleId')} value={state.moduleId} onChange={event => update({ moduleId: event.target.value })}
              aria-invalid={visible.has('moduleId')} aria-describedby={describedBy('moduleId', visible, 'dica-modulo')}>
              <option value="">Escolha o módulo</option>
              {modules.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
            <small id="dica-modulo" className="hint">O exercício entra no fim do módulo escolhido.</small>
            <FieldError path="moduleId" issues={visible} />
          </label>

          <section className="review-block" aria-labelledby="ordem-titulo">
            <div className="review-head"><h3 id="ordem-titulo">Ordem das alternativas no app</h3>
              <button type="button" className="secondary-button" onClick={shuffle}>Misturar a ordem</button></div>
            {state.options[0]?.level === 'ideal' && <p className="hint">A alternativa ideal está em primeiro lugar. Se quiser variar, misture a ordem.</p>}
            <ol className="review-options">{state.options.map((option, index) => <li key={option.key} className={`level-${option.level || 'none'}`}>
              <div><span className="level-tag">{levelLabel(option.level)}</span><strong>{option.text || 'Alternativa sem texto'}</strong>
                <p>{option.explanation || 'Sem explicação.'}</p></div>
              <div className="option-tools">
                <button type="button" className="icon-button" onClick={() => moveOption(index, -1)} disabled={index === 0} aria-label={`Subir “${option.text}”`}>↑</button>
                <button type="button" className="icon-button" onClick={() => moveOption(index, 1)} disabled={index === state.options.length - 1} aria-label={`Descer “${option.text}”`}>↓</button>
              </div>
            </li>)}</ol>
          </section>

          <div className="publish-note">
            <strong>Ao publicar</strong>, o exercício aparece na hora para todos os participantes do aplicativo, no módulo escolhido. Para tirá-lo depois, use “Arquivar” na lista de simulações.
          </div>
          {result.message && !pending && <p className="auth-alert" role="alert">{result.message}</p>}
        </div>}

        <footer className="wizard-actions">
          {step > 0 ? <button type="button" className="secondary-button" onClick={() => go(step - 1)}>← Voltar</button> : <Link href="/simulacoes" className="text-link">Cancelar</Link>}
          {step < LAST
            ? <button type="button" onClick={next}>Continuar →</button>
            : <form action={submit} onSubmit={event => {
                setChecked(new Set(STEPS.map((_item, index) => index)));
                const issues = draftIssues(draft);
                if (issues.length > 0) {
                  event.preventDefault();
                  const first = issues[0]?.path ?? '';
                  if (stepOf(first) !== step) go(stepOf(first)); else document.getElementById(fieldId(first))?.focus();
                }
              }}>
                <input type="hidden" name="draft" value={JSON.stringify(draft)} />
                {demo ? <button type="button" disabled>Publicação desativada na demonstração</button>
                  : <PendingButton pendingLabel="Publicando…">Publicar exercício</PendingButton>}
              </form>}
        </footer>
      </section>

      {shown && step > 0 && <aside className="wizard-preview" aria-label="Prévia">
        <ScenarioPreview shown={shown} question={step >= 2 ? state.question : undefined}
          options={step >= 2 ? state.options.map(option => option.text) : undefined} />
      </aside>}
    </div>
  </div>;
}
