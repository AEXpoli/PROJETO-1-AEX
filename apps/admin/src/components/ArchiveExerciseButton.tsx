'use client';

import { useState } from 'react';
import { archiveExercise } from '../app/(panel)/simulacoes/actions';
import { PendingButton } from './PendingButton';

/** Arquivar pede confirmação em dois cliques, sem diálogo: tira o exercício do app para todos. */
export function ArchiveExerciseButton({ id, title }: { id: string; title: string }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) return <button type="button" className="secondary-button archive-button" onClick={() => setConfirming(true)}
    aria-label={`Arquivar “${title}”`}>Arquivar</button>;
  return <form action={archiveExercise} className="archive-confirm" role="group" aria-label={`Confirmar arquivamento de “${title}”`}>
    <input type="hidden" name="exercise_id" value={id} />
    <p>Tirar do app para todos os participantes?</p>
    <div>
      <PendingButton className="danger-button" pendingLabel="Arquivando…">Sim, arquivar</PendingButton>
      <button type="button" className="secondary-button" onClick={() => setConfirming(false)} autoFocus>Cancelar</button>
    </div>
  </form>;
}
