import type { ExerciseDraft, ScenarioChannel } from '@aex/types';

/**
 * Formato do cenário (texto livre do banco) e como ele aparece no aplicativo.
 * O app lê com describeScenario; o painel monta com composeScenario. Ficam juntos
 * para que a prévia do painel seja exatamente o que o app mostra.
 * Só aparência: a avaliação das respostas nunca depende disto.
 *
 * Padrões: "Mensagem fictícia no WhatsApp[, de X]: …" (conversa),
 * "Mensagem fictícia [de|da|do X]: …" (SMS),
 * "E-mail fictício [de X] com o assunto “Y”: …" e "Ligação fictícia [de X]: …".
 */
export interface ScenarioPresentation {
  channel: ScenarioChannel;
  sender: string;
  context?: string;
  subject?: string;
  /** Narração depois da mensagem, por exemplo o que aparece ao abrir um pagamento. */
  note?: string;
  /** Balões (conversa/SMS/e-mail) ou falas (ligação). Com context e note, reproduzem o texto inteiro. */
  parts: string[];
}

export const UNKNOWN_NUMBER = 'Número desconhecido';
export const UNKNOWN_SENDER = 'Remetente desconhecido';
const URL_PATTERN = /https?:\/\/[^\s]+/g;

/** URLs do texto, sem a pontuação final da frase. */
export function findAddresses(text: string): string[] {
  return [...text.matchAll(URL_PATTERN)].map(([url]) => url.replace(/[.,;:!?)”"]+$/, ''));
}

/** Divide o texto em trechos comuns e endereços, para destacar (nunca abrir) os endereços. */
export function splitAddresses(text: string): { text: string; address: boolean }[] {
  const pieces: { text: string; address: boolean }[] = [];
  let cursor = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    const url = match[0].replace(/[.,;:!?)”"]+$/, '');
    const start = match.index;
    if (start > cursor) pieces.push({ text: text.slice(cursor, start), address: false });
    pieces.push({ text: url, address: true });
    cursor = start + url.length;
  }
  if (cursor < text.length) pieces.push({ text: text.slice(cursor), address: false });
  return pieces;
}

/** O app mostra a tela de ligação quando o cenário é uma ligação. */
export function scenarioIsCall(title: string, scenario: string): boolean {
  const text = scenario.trim();
  if (/^Liga[cç][aã]o fict[ií]cia/i.test(text)) return true;
  // Mensagens e e-mails podem citar uma ligação no texto sem serem uma.
  if (/^(Mensagem fict[ií]cia|E-mail fict[ií]cio)/i.test(text)) return false;
  return /liga[cç][aã]o|central banc[aá]ria/.test(`${title} ${text}`.toLocaleLowerCase('pt-BR'));
}

export function describeScenario(scenario: string, isCall: boolean): ScenarioPresentation {
  const text = scenario.trim().replace(/\s+/g, ' ');
  if (isCall) return describeCall(text);
  const email = /^E-mail fict[ií]cio(?: de ([^:“”"]+?))? com o assunto [“"]([^”"]+)[”"]:\s*/i.exec(text);
  if (email) {
    const [body, note] = splitTrailingNarration(text.slice(email[0].length));
    return { channel: 'email', sender: email[1]?.trim() || UNKNOWN_SENDER, subject: email[2] ?? '', parts: [body], ...(note ? { note } : {}) };
  }
  const chat = /^Mensagem fict[ií]cia no WhatsApp(?:,? de ([^:]+))?:\s*/i.exec(text);
  if (chat) {
    const who = chat[1]?.trim();
    return { channel: 'chat', sender: who ? chatSender(who) : UNKNOWN_NUMBER, ...(who ? { context: sentence(who) } : {}), parts: chunk(text.slice(chat[0].length), 90) };
  }
  const sms = /^Mensagem fict[ií]cia(?: d[eoa] ([^:]+))?:\s*/i.exec(text);
  if (sms) {
    // "Ao abrir o pagamento, …" descreve o que a pessoa vê depois; não faz parte do SMS.
    const [body, note] = splitTrailingNarration(text.slice(sms[0].length));
    return { channel: 'sms', sender: sms[1]?.trim() || UNKNOWN_NUMBER, parts: [body], ...(note ? { note } : {}) };
  }
  return describeNarrated(text);
}

/** "A Loja Jardim é fictícia… Uma mensagem de promoção diz: …" → contexto + mensagem. */
function describeNarrated(text: string): ScenarioPresentation {
  const quote = /\s*([^.!?]*\bdiz):\s*/.exec(text);
  if (!quote) return { channel: 'sms', sender: UNKNOWN_NUMBER, parts: [text] };
  const context = text.slice(0, quote.index).trim();
  const named = /\b(?:A|O)\s+((?:[A-ZÀ-Ú][\wÀ-ú]*\s?)+?)\s+é fict[ií]ci[ao]/.exec(context);
  return { channel: 'sms', sender: named?.[1]?.trim() || UNKNOWN_NUMBER, ...(context ? { context } : {}), parts: [text.slice(quote.index + quote[0].length)] };
}

function describeCall(text: string): ScenarioPresentation {
  const intro = /^Liga[cç][aã]o fict[ií]cia(?: de ([^:]+))?:\s*/i.exec(text);
  if (!intro) return { channel: 'call', sender: UNKNOWN_NUMBER, parts: chunk(text, 110) };
  const who = intro[1]?.trim();
  const organization = who ? /((?:[A-ZÀ-Ú][\wÀ-ú]*\s?)+)$/.exec(who)?.[1]?.trim() : undefined;
  return {
    channel: 'call', sender: organization || UNKNOWN_NUMBER,
    ...(who ? { context: `Quem liga é ${who}.` } : {}),
    parts: chunk(text.slice(intro[0].length), 110),
  };
}

/** "um contato que diz ser sua filha" → "Filha"; número desconhecido continua desconhecido. */
function chatSender(who: string): string {
  if (/n[uú]mero desconhecido/i.test(who)) return UNKNOWN_NUMBER;
  const relation = /diz ser (?:sua|seu|o|a) ([\wÀ-ú]+)/i.exec(who)?.[1];
  if (relation) return relation.charAt(0).toLocaleUpperCase('pt-BR') + relation.slice(1);
  // "Lucas, seu neto, no número de sempre" → contato salvo como "Lucas"; "Ana Paula, …" → "Ana Paula".
  return /^([A-ZÀ-Ú][\wÀ-ú]+(?:\s+[A-ZÀ-Ú][\wÀ-ú]+)*)(?=,|\s|$)/.exec(who)?.[1] ?? 'Contato';
}

function splitTrailingNarration(body: string): [string, string | undefined] {
  const match = /\s+(Ao (?:abrir|tocar|clicar|acessar)\b[^]*)$/.exec(body);
  return match ? [body.slice(0, match.index), match[1]] : [body, undefined];
}

function sentence(value: string): string {
  const text = value.charAt(0).toLocaleUpperCase('pt-BR') + value.slice(1);
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

/** Junta frases em blocos de até `max` caracteres; uma frase longa vira um bloco sozinha. */
export function chunk(body: string, max: number): string[] {
  // Quebra só após pontuação seguida de espaço e maiúscula: preserva "R$ 1.800" e URLs.
  const sentences = body.replace(/([.!?…])\s+(?=[A-ZÀ-Ú“"])/g, '$1\u0000').split('\u0000').map(s => s.trim()).filter(Boolean);
  const blocks: string[] = [];
  for (const piece of sentences) {
    const last = blocks.length - 1;
    if (last >= 0 && `${blocks[last]} ${piece}`.length <= max) blocks[last] = `${blocks[last]} ${piece}`;
    else blocks.push(piece);
  }
  return blocks.length ? blocks : [body];
}

/** Espaços simples, sem quebras: é assim que o app lê o cenário. */
export function singleLine(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function capitalized(value: string): string {
  return value.charAt(0).toLocaleUpperCase('pt-BR') + value.slice(1);
}

/** Monta o texto do cenário no formato que o app reconhece (canal, remetente e assunto). */
export function composeScenario(draft: Pick<ExerciseDraft, 'channel' | 'senderMode' | 'sender' | 'subject' | 'message'>): string {
  const message = singleLine(draft.message);
  const sender = singleLine(draft.sender);
  const known = draft.senderMode !== 'unknown' && sender !== '';
  switch (draft.channel) {
    case 'chat':
      if (!known) return `Mensagem fictícia no WhatsApp: ${message}`;
      return draft.senderMode === 'claims'
        ? `Mensagem fictícia no WhatsApp, de um contato que diz ser ${sender}: ${message}`
        : `Mensagem fictícia no WhatsApp, de ${capitalized(sender)}, contato salvo no celular: ${message}`;
    case 'sms':
      return known ? `Mensagem fictícia de ${sender}: ${message}` : `Mensagem fictícia: ${message}`;
    case 'email': {
      const subject = `com o assunto “${singleLine(draft.subject)}”`;
      return known ? `E-mail fictício de ${sender} ${subject}: ${message}` : `E-mail fictício ${subject}: ${message}`;
    }
    case 'call':
      return known ? `Ligação fictícia de uma pessoa que diz ser ${sender}: ${message}` : `Ligação fictícia: ${message}`;
  }
}
