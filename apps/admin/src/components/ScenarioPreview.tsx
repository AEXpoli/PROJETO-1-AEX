import { splitAddresses, type ScenarioPresentation } from '@aex/validation';

/** Os mesmos rótulos que o app mostra acima da situação. */
export const CHANNEL_LABELS = { chat: 'Conversa fictícia', sms: 'Mensagem de texto fictícia', email: 'E-mail fictício', call: 'Ligação fictícia' } as const;

function Text({ value }: { value: string }) {
  // Endereços aparecem destacados, como no app, e nunca viram link.
  return <>{splitAddresses(value).map((piece, index) => piece.address
    ? <span key={index} className="preview-address">{piece.text}</span>
    : <span key={index}>{piece.text}</span>)}</>;
}

function Avatar({ name }: { name: string }) {
  return <span className="preview-avatar" aria-hidden="true">{name.trim().charAt(0).toLocaleUpperCase('pt-BR') || '?'}</span>;
}

/**
 * Prévia da situação como o participante verá no aplicativo. Recebe o resultado de
 * describeScenario, a mesma função que o app usa para ler o texto salvo.
 */
export function ScenarioPreview({ shown, question, options }: {
  shown: ScenarioPresentation; question?: string | undefined; options?: readonly string[] | undefined;
}) {
  const empty = shown.parts.every(part => part.trim() === '');
  return <figure className="phone-preview" aria-label="Prévia no aplicativo">
    <div className="phone-screen">
      <div className="preview-top"><span className="preview-badge">Simulação fictícia</span><span>{CHANNEL_LABELS[shown.channel]}</span></div>

      {shown.channel === 'call' ? <div className="preview-call">
        <p className="preview-call-state">Ligação recebida</p>
        <Avatar name={shown.sender} />
        <strong>{shown.sender}</strong>
        {shown.context && <p className="preview-context">{shown.context}</p>}
        <div className="preview-captions" aria-label="Falas da ligação">
          {empty ? <p className="preview-placeholder">As falas de quem liga aparecem aqui, como legendas.</p>
            : shown.parts.map((part, index) => <p key={index}><Text value={part} /></p>)}
        </div>
      </div> : <div className={`preview-thread preview-${shown.channel}`}>
        <div className="preview-header"><Avatar name={shown.sender} /><div><strong>{shown.channel === 'email' ? `De: ${shown.sender}` : shown.sender}</strong>
          {shown.channel === 'email' && <span>Assunto: {shown.subject || '—'}</span>}</div></div>
        {shown.context && <p className="preview-context">{shown.context}</p>}
        {empty ? <p className="preview-placeholder">A mensagem aparece aqui enquanto você escreve.</p>
          : shown.parts.map((part, index) => <p key={index} className="preview-bubble"><Text value={part} />{shown.channel !== 'email' && <small>10:42</small>}</p>)}
        {shown.note && <p className="preview-context">{shown.note}</p>}
        {shown.channel !== 'email' && <p className="preview-reply" aria-hidden="true">Responder (desativado na simulação)</p>}
      </div>}

      {question !== undefined && <div className="preview-question">
        <p>{question || 'A pergunta aparece aqui.'}</p>
        {options?.map((option, index) => <span key={index} className="preview-option">{option || `Alternativa ${index + 1}`}</span>)}
      </div>}
    </div>
    <figcaption>Prévia aproximada da tela do aplicativo.</figcaption>
  </figure>;
}
